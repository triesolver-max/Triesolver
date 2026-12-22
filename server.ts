import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { SITE_CONFIG } from './src/config/site.ts';
import {
  claimInitialAdminCredential,
  createAgreementAcceptance,
  createLeadRecord,
  getAdminCredential,
  getLeadById,
  getNextSaleId,
  listEmailLogsForLead,
  listLeads,
  updateAdminCredential,
  updateLeadFields,
} from './src/db/queries.ts';
import {
  createAdminSessionToken,
  getEnvAdminConfig,
  hashPassword,
  timingSafeStringMatch,
  verifyEnvAdminCredentials,
  verifyPassword,
} from './src/lib/admin-auth.ts';
import { runLeadDecisionTriage } from './src/lib/decisions.ts';
import { sendAndLogTemplateEmail } from './src/lib/email/mailer.ts';
import { renderEmailTemplate } from './src/lib/email/templates.ts';
import { requireAdminAuth, type AuthRequest } from './src/middleware/auth.ts';

const PORT = 3000;
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.pdf']);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max per file
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Only PNG, JPG, WebP, SVG, and PDF files up to 10MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

// Basic in-memory sliding window IP rate limiter for enquiry submission
const authRateMap = new Map<string, number[]>();
function isAuthRateLimited(ip: string, maxRequests = 12, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const timestamps = (authRateMap.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    authRateMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  authRateMap.set(ip, timestamps);
  return false;
}

const enquiryRateMap = new Map<string, number[]>();
function isRateLimited(ip: string, maxRequests = 15, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const timestamps = (enquiryRateMap.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    enquiryRateMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  enquiryRateMap.set(ip, timestamps);
  return false;
}

const ALLOWED_PACKAGE_PRICES = new Set([
  '999',
  '1499',
  '1999',
  '3999',
  '4999',
  '14999',
  '2025',
  '2026',
  '2027',
  '788001',
  '788002',
  '788003',
  '788004',
  '788005',
  '788006',
  '788007',
  '788010',
  '788015',
]);

export function hasSuspiciousCredentialOrOtp(text: string): boolean {
  if (!text) return false;
  if (/\b(password|passcode|pin|cvv|otp)\s*[:=\-]?\s*\S+/i.test(text)) {
    return true;
  }
  // Detect standalone 4-8 digit OTP-like numbers not preceded by currency or known prices/pincodes
  const matches = text.match(/(?<![₹\d.])\b\d{4,8}\b(?![\d.])/g);
  if (!matches) return false;
  return matches.some((token) => !ALLOWED_PACKAGE_PRICES.has(token));
}

export function determineAssignedFounder(
  servicesSelected: string[],
  preferredPackage: string,
): 'Sharuk' | 'Debodeep' | 'Fahim' | 'Team' {
  const debodeepKeywords = ['google business', 'gbp', 'website', 'hosting', 'local seo', 'seo'];
  const fahimKeywords = [
    'social media',
    'graphic',
    'branding',
    'photography',
    'videography',
    'flex',
    'banner',
    'poster',
    'flyer',
    'brochure',
    'business card',
    'signboard',
    'hoarding',
    'menu',
    'printing',
    'offline',
  ];
  const sharukKeywords = ['strategy', 'digital marketing', 'lead gen', 'custom', 'pricing'];

  const joined = `${servicesSelected.join(' ')} ${preferredPackage}`.toLowerCase();
  const hasDebodeep = debodeepKeywords.some((k) => joined.includes(k));
  const hasFahim = fahimKeywords.some((k) => joined.includes(k));
  const hasSharuk = sharukKeywords.some((k) => joined.includes(k));

  const hits = [hasDebodeep, hasFahim, hasSharuk].filter(Boolean).length;
  if (hits > 1) return 'Team';
  if (hasDebodeep) return 'Debodeep';
  if (hasFahim) return 'Fahim';
  if (hasSharuk) return 'Sharuk';

  if (preferredPackage.includes('Basic') || preferredPackage.includes('Standard')) {
    return 'Debodeep';
  }
  if (preferredPackage.includes('Offline')) {
    return 'Fahim';
  }
  return 'Team';
}

const enquirySchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  businessName: z.string().trim().min(2).max(150),
  phoneWhatsapp: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(150),
  addressArea: z.string().trim().min(2).max(200),
  preferredChannel: z.enum(['WhatsApp', 'Phone Call', 'Email']),
  bestTimeToReach: z.string().trim().max(80).optional().default('Business hours'),
  businessType: z.string().trim().min(2).max(80),
  productsServices: z.string().trim().max(1000).optional().default(''),
  targetCustomers: z.string().trim().max(500).optional().default(''),
  existingLinks: z.string().trim().max(500).optional().default(''),
  operatingHours: z.string().trim().max(160).optional().default(''),
  servicesSelected: z.array(z.string().trim().max(120)).min(1).max(20),
  preferredPackage: z.string().trim().min(2).max(120),
  mainGoal: z.string().trim().min(2).max(500),
  problemFirst: z.string().trim().min(2).max(1000),
  preferredStartDate: z.string().trim().max(60).optional().default('Flexible'),
  budget: z.string().trim().max(80).optional().default(''),
  competitors: z.string().trim().max(500).optional().default(''),
  materialsChecklist: z.array(z.string().trim().max(120)).optional().default([]),
  fileUrls: z.array(z.string().trim().max(400)).max(10).optional().default([]),
  consentAccuracy: z.literal(true),
  consentTerms: z.literal(true),
  typedSignature: z.string().trim().min(2).max(120),
  signatureDate: z.string().trim().min(4).max(40),
  website_hp: z.string().optional().default(''),
  turnstileToken: z.string().optional().default(''),
});

const agreementSchema = z.object({
  leadId: z.string().trim().max(120).optional().nullable(),
  typedName: z.string().trim().min(2).max(120),
  businessName: z.string().trim().min(2).max(150),
  accepted: z.literal(true),
});

const adminPatchSchema = z.object({
  projectStatus: z
    .enum(['NOT_STARTED', 'IN_PROGRESS', 'AWAITING_CLIENT', 'COMPLETED', 'ON_HOLD', 'CANCELLED'])
    .optional(),
  paymentStatus: z.enum(['UNPAID', 'ADVANCE_PAID', 'PARTIAL', 'PAID']).optional(),
  assignedFounder: z.enum(['Sharuk', 'Debodeep', 'Fahim', 'Team']).optional(),
  notes: z.string().max(3000).nullable().optional(),
});

const adminEmailSchema = z.object({
  templateNumber: z.number().int().min(3).max(11),
  previewOnly: z.boolean().optional().default(false),
  mergeFields: z.object({
    amount: z.string().max(60).optional(),
    balance: z.string().max(60).optional(),
    due_date: z.string().max(80).optional(),
    valid_until: z.string().max(80).optional(),
    review_date: z.string().max(80).optional(),
    support_end: z.string().max(80).optional(),
    check_ins: z.string().max(120).optional(),
    corrections: z.string().max(120).optional(),
  }),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Allow explicitly configured cross-origin frontend hosts (e.g., AWS Amplify domain)
  const allowedOrigins = new Set(
    (process.env['ALLOWED_CORS_ORIGINS'] ?? '')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
  if (allowedOrigins.size > 0) {
    app.use('/api', (req: Request, res: Response, next) => {
      const origin = req.headers.origin?.replace(/\/$/, '');
      if (origin && allowedOrigins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Secret');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  // Safe static delivery for uploaded client assets
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOAD_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const ext = path.extname(rawName).toLowerCase();
    if (ext === '.svg' || ext === '.pdf') {
      res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    }
    res.sendFile(resolved);
  });

  // 1. File Upload Endpoint
  app.post('/api/upload', (req: Request, res: Response) => {
    upload.array('files', 6)(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'File upload failed.';
        res.status(400).json({ error: message });
        return;
      }
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      if (files.length === 0) {
        res.status(400).json({ error: 'No valid files received.' });
        return;
      }

      const uploadedUrls: Array<{ name: string; url: string; size: number }> = [];
      for (const file of files) {
        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          res.status(400).json({ error: 'Unsupported file extension.' });
          return;
        }
        const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
        const destPath = path.resolve(UPLOAD_DIR, safeName);
        if (!destPath.startsWith(UPLOAD_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid upload path.' });
          return;
        }
        fs.writeFileSync(destPath, file.buffer);
        const publicBase = process.env['STORAGE_BUCKET_URL']?.trim();
        const url = publicBase ? `${publicBase.replace(/\/$/, '')}/${safeName}` : `/uploads/${safeName}`;
        uploadedUrls.push({
          name: file.originalname,
          url,
          size: file.size,
        });
      }

      res.json({ success: true, files: uploadedUrls });
    });
  });

  // 2. Gemini Decision 1 Brief Triage Endpoint (public Path Finder / Start pre-check)
  app.post('/api/triage-brief', async (req: Request, res: Response) => {
    try {
      const bodySchema = z.object({
        businessType: z.string().trim().max(80).optional(),
        servicesSelected: z.array(z.string().trim().max(120)).max(20).optional(),
        preferredPackage: z.string().trim().max(120).optional(),
        mainGoal: z.string().trim().max(500).optional(),
        problemFirst: z.string().trim().max(1000).optional(),
        budget: z.string().trim().max(80).optional(),
        addressArea: z.string().trim().max(200).optional(),
        freeTextSummary: z.string().trim().max(1200).optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid triage payload.' });
        return;
      }
      const hasAnyContent =
        Boolean(parsed.data.businessType) ||
        Boolean(parsed.data.mainGoal) ||
        Boolean(parsed.data.problemFirst) ||
        Boolean(parsed.data.freeTextSummary) ||
        (parsed.data.servicesSelected?.length ?? 0) > 0;

      if (!hasAnyContent) {
        res.status(400).json({ error: 'Please share your business type or goal to run the fit check.' });
        return;
      }

      const decision = await runLeadDecisionTriage(parsed.data);
      res.json({ success: true, decision });
    } catch (error: unknown) {
      console.error('Gemini Decision 1 brief triage failed:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to evaluate brief with Gemini Decision 1.';
      res.status(502).json({ error: message });
    }
  });

  // 3. Lead Enquiry Submission Endpoint
  app.post('/api/enquiry', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({
          error: 'Too many submissions from this network. Please wait a few minutes and try again.',
        });
        return;
      }

      const parsed = enquirySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please check all required fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const data = parsed.data;

      // Honeypot bot guard
      if (data.website_hp && data.website_hp.trim().length > 0) {
        res.status(400).json({ error: 'Submission rejected.' });
        return;
      }

      // Optional Cloudflare Turnstile verification
      const turnstileSecret = process.env['TURNSTILE_SECRET_KEY']?.trim();
      if (turnstileSecret && data.turnstileToken) {
        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            secret: turnstileSecret,
            response: data.turnstileToken,
            remoteip: clientIp,
          }),
        });
        const verifyJson = (await verifyRes.json()) as { success?: boolean };
        if (!verifyJson.success) {
          res.status(400).json({ error: 'Bot verification failed. Please retry.' });
          return;
        }
      }

      // Guard against accidental passwords or standalone 4-8 digit OTPs
      const freeTextFields = [
        data.productsServices,
        data.targetCustomers,
        data.mainGoal,
        data.problemFirst,
        data.competitors,
      ];
      if (freeTextFields.some((txt) => hasSuspiciousCredentialOrOtp(txt))) {
        res.status(400).json({
          error:
            'Security check: It looks like a password, PIN, or 4-to-8 digit OTP number was entered. Please remove it before submitting.',
        });
        return;
      }

      // Run Gemini Decision 1 calibrated classification & safety check if API key is available
      let decisionTriage = null;
      if (process.env['GEMINI_API_KEY'] && process.env['GEMINI_API_KEY'] !== 'MY_GEMINI_API_KEY') {
        try {
          decisionTriage = await runLeadDecisionTriage({
            businessType: data.businessType,
            servicesSelected: data.servicesSelected,
            preferredPackage: data.preferredPackage,
            mainGoal: data.mainGoal,
            problemFirst: data.problemFirst,
            budget: data.budget,
            addressArea: data.addressArea,
          });
          if (decisionTriage.containsSensitiveCredentials.flagged && decisionTriage.containsSensitiveCredentials.probability >= 0.85) {
            res.status(400).json({
              error:
                'Security check: Your message appears to contain a password or private verification code. Please remove it before submitting.',
            });
            return;
          }
        } catch (err) {
          console.warn('Gemini Decision 1 triage skipped during enquiry save:', err);
        }
      }

      const saleId = await getNextSaleId();
      const assignedFounder = determineAssignedFounder(data.servicesSelected, data.preferredPackage);

      const lead = await createLeadRecord({
        saleId,
        clientName: data.clientName,
        businessName: data.businessName,
        phoneWhatsapp: data.phoneWhatsapp,
        email: data.email,
        addressArea: data.addressArea,
        preferredChannel: data.preferredChannel,
        businessType: data.businessType,
        servicesSelected: data.servicesSelected,
        preferredPackage: data.preferredPackage,
        assignedFounder,
        projectStatus: 'NOT_STARTED',
        paymentStatus: 'UNPAID',
        formPayload: data,
        fileUrls: data.fileUrls,
        notes: null,
        decisionTriage,
      });

      // Trigger Email #1 (Client Confirmation) and Email #2 (Team New Lead Alert)
      await Promise.allSettled([
        sendAndLogTemplateEmail({
          leadId: lead.id,
          to: data.email,
          templateNumber: 1,
          fields: {
            name: data.clientName,
            business: data.businessName,
            package: data.preferredPackage,
            ref: saleId,
          },
        }),
        sendAndLogTemplateEmail({
          leadId: lead.id,
          to: SITE_CONFIG.email,
          templateNumber: 2,
          fields: {
            name: data.clientName,
            business: data.businessName,
            package: data.preferredPackage,
            ref: saleId,
            phone: data.phoneWhatsapp,
            email: data.email,
            services: data.servicesSelected.join(', '),
            assignedFounder,
            area: data.addressArea,
          },
        }),
      ]);

      res.status(201).json({
        success: true,
        refId: saleId,
        assignedFounder,
        leadData: {
          id: lead.id,
          saleId: lead.saleId,
          createdAt: lead.createdAt,
          clientName: lead.clientName,
          businessName: lead.businessName,
          preferredPackage: lead.preferredPackage,
          servicesSelected: lead.servicesSelected,
          assignedFounder: lead.assignedFounder,
          decisionTriage: lead.decisionTriage,
        },
      });
    } catch (error: unknown) {
      console.error('Enquiry creation error:', error);
      res.status(500).json({ error: 'Unable to save your enquiry right now. Please try again.' });
    }
  });

  // 4. Terms Agreement Acceptance Endpoint
  app.post('/api/agreement/accept', async (req: Request, res: Response) => {
    try {
      const parsed = agreementSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide your full name, business name, and accept the terms.' });
        return;
      }

      const record = await createAgreementAcceptance({
        leadId: parsed.data.leadId ?? null,
        typedName: parsed.data.typedName,
        businessName: parsed.data.businessName,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      });

      res.status(201).json({
        success: true,
        acceptance: {
          id: record.id,
          typedName: record.typedName,
          businessName: record.businessName,
          acceptedAt: record.acceptedAt,
        },
      });
    } catch (error: unknown) {
      console.error('Agreement acceptance error:', error);
      res.status(500).json({ error: 'Failed to record agreement acceptance.' });
    }
  });

  // 5. Admin Authentication Routes (Email/Password via env override or one-time DB setup)
  const adminSetupSchema = z.object({
    email: z.string().trim().email().max(150),
    password: z.string().min(8).max(128),
  });

  const adminLoginSchema = z.object({
    email: z.string().trim().email().max(150),
    password: z.string().min(1).max(128),
  });

  const adminChangePasswordSchema = z.object({
    newPassword: z.string().min(8).max(128),
  });

  app.get('/api/admin/auth/status', async (_req: Request, res: Response) => {
    try {
      const envCfg = getEnvAdminConfig();
      const hasSecretKey = Boolean(process.env['ADMIN_SECRET_KEY']?.trim());
      if (envCfg.active) {
        res.json({
          setupRequired: false,
          envOverrideActive: true,
          configuredEmail: envCfg.email,
          hasSecretKey,
        });
        return;
      }
      const existing = await getAdminCredential();
      res.json({
        setupRequired: !existing,
        envOverrideActive: false,
        configuredEmail: existing?.email ?? SITE_CONFIG.email,
        hasSecretKey,
      });
    } catch (error) {
      console.error('Admin auth status check failed:', error);
      res.status(500).json({ error: 'Unable to check admin account status.' });
    }
  });

  app.post('/api/admin/auth/setup', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isAuthRateLimited(clientIp, 10)) {
        res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
        return;
      }

      const envCfg = getEnvAdminConfig();
      if (envCfg.active) {
        res.status(409).json({
          error: 'Admin credentials are already managed via server environment variables.',
        });
        return;
      }

      const parsed = adminSetupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please enter a valid email and a password of at least 8 characters.',
        });
        return;
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const created = await claimInitialAdminCredential(parsed.data.email, passwordHash);
      if (!created) {
        res.status(409).json({
          error: 'Admin account has already been initialized. Please sign in with your password.',
        });
        return;
      }

      const token = createAdminSessionToken(created.email);
      res.status(201).json({
        success: true,
        token,
        email: created.email,
      });
    } catch (error) {
      console.error('Admin setup failed:', error);
      res.status(500).json({ error: 'Failed to initialize admin credentials.' });
    }
  });

  app.post('/api/admin/auth/login', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isAuthRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
        return;
      }

      const parsed = adminLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please enter both your admin email and password.' });
        return;
      }

      const { email, password } = parsed.data;
      const envCfg = getEnvAdminConfig();

      if (envCfg.active) {
        const ok = await verifyEnvAdminCredentials(email, password);
        if (!ok) {
          res.status(401).json({ error: 'Invalid admin email or password.' });
          return;
        }
        const token = createAdminSessionToken(envCfg.email);
        res.json({ success: true, token, email: envCfg.email, envOverrideActive: true });
        return;
      }

      const existing = await getAdminCredential();
      if (!existing) {
        res.status(409).json({
          error: 'Admin password has not been set up yet. Use the initial setup form first.',
          setupRequired: true,
        });
        return;
      }

      const emailOk = timingSafeStringMatch(email.toLowerCase(), existing.email.toLowerCase());
      const passwordOk = emailOk ? await verifyPassword(password, existing.passwordHash) : false;
      if (!emailOk || !passwordOk) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }

      const token = createAdminSessionToken(existing.email);
      res.json({ success: true, token, email: existing.email, envOverrideActive: false });
    } catch (error) {
      console.error('Admin login failed:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/admin/auth/change-password', requireAdminAuth, async (req: AuthRequest, res: Response) => {
    try {
      const envCfg = getEnvAdminConfig();
      if (envCfg.active) {
        res.status(409).json({
          error:
            'Password is controlled by the ADMIN_LOGIN_PASSWORD environment variable. Update it in your hosting Secrets panel.',
        });
        return;
      }

      const parsed = adminChangePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'New password must be at least 8 characters.' });
        return;
      }

      const targetEmail =
        req.adminEmail && req.adminEmail.includes('@') ? req.adminEmail : SITE_CONFIG.email;
      const passwordHash = await hashPassword(parsed.data.newPassword);
      const updated = await updateAdminCredential(targetEmail, passwordHash);
      res.json({
        success: true,
        email: updated?.email ?? targetEmail,
      });
    } catch (error) {
      console.error('Admin password update failed:', error);
      res.status(500).json({ error: 'Could not update admin password.' });
    }
  });

  app.get('/api/admin/info', requireAdminAuth, async (req: AuthRequest, res: Response) => {
    const envCfg = getEnvAdminConfig();
    const emailMode = process.env['RESEND_API_KEY']
      ? 'Resend API'
      : process.env['SMTP_HOST']
        ? 'SMTP'
        : 'Database Log Preview';
    res.json({
      success: true,
      adminEmail: req.adminEmail ?? SITE_CONFIG.email,
      authMode: envCfg.active ? 'env' : 'database',
      secretKeyConfigured: Boolean(process.env['ADMIN_SECRET_KEY']?.trim()),
      emailTransport: emailMode,
      geminiConfigured: Boolean(
        process.env['GEMINI_API_KEY'] && process.env['GEMINI_API_KEY'] !== 'MY_GEMINI_API_KEY',
      ),
      databaseConfigured: Boolean(process.env['SQL_HOST'] && process.env['SQL_DB_NAME']),
      corsOriginsConfigured: Boolean(process.env['ALLOWED_CORS_ORIGINS']?.trim()),
      amplifySpecPresent: fs.existsSync(path.resolve(process.cwd(), 'amplify.yml')),
    });
  });

  // 6. Admin Lead Routes (Protected by Session Token, Firebase Allowlist, or ADMIN_SECRET_KEY)
  app.get('/api/admin/leads', requireAdminAuth, async (_req: Request, res: Response) => {
    try {
      const allLeads = await listLeads();
      const leadsWithLogs = await Promise.all(
        allLeads.map(async (lead) => {
          const logs = await listEmailLogsForLead(lead.id);
          return { ...lead, emailLogs: logs };
        }),
      );
      res.json({ success: true, leads: leadsWithLogs });
    } catch (error: unknown) {
      console.error('Admin leads fetch error:', error);
      res.status(500).json({ error: 'Failed to load leads from database.' });
    }
  });

  app.patch('/api/admin/leads/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      if (!z.string().uuid().safeParse(id).success) {
        res.status(400).json({ error: 'Invalid lead ID format.' });
        return;
      }
      const parsed = adminPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid update payload.' });
        return;
      }
      const updated = await updateLeadFields(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Lead not found.' });
        return;
      }
      res.json({ success: true, lead: updated });
    } catch (error: unknown) {
      console.error('Admin lead update error:', error);
      res.status(500).json({ error: 'Failed to update lead.' });
    }
  });

  app.post('/api/admin/leads/:id/triage', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      if (!z.string().uuid().safeParse(id).success) {
        res.status(400).json({ error: 'Invalid lead ID format.' });
        return;
      }
      const lead = await getLeadById(id);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found.' });
        return;
      }
      const payload = (lead.formPayload ?? {}) as Record<string, string>;
      const triage = await runLeadDecisionTriage({
        businessType: lead.businessType,
        servicesSelected: lead.servicesSelected,
        preferredPackage: lead.preferredPackage,
        mainGoal: payload.mainGoal ?? '',
        problemFirst: payload.problemFirst ?? '',
        budget: payload.budget ?? '',
        addressArea: lead.addressArea,
        freeTextSummary: lead.notes ?? '',
      });
      const updated = await updateLeadFields(id, { decisionTriage: triage });
      res.json({ success: true, lead: updated, decisionTriage: triage });
    } catch (error: unknown) {
      console.error('Admin lead triage error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to score lead with Gemini Decision 1.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/admin/leads/:id/email', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      if (!z.string().uuid().safeParse(id).success) {
        res.status(400).json({ error: 'Invalid lead ID format.' });
        return;
      }
      const parsed = adminEmailSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid email template request.' });
        return;
      }
      const lead = await getLeadById(id);
      if (!lead) {
        res.status(404).json({ error: 'Lead not found.' });
        return;
      }

      const fields = {
        name: lead.clientName,
        business: lead.businessName,
        package: lead.preferredPackage,
        ref: lead.saleId,
        ...parsed.data.mergeFields,
      };

      if (parsed.data.previewOnly) {
        const rendered = renderEmailTemplate(parsed.data.templateNumber, fields);
        res.json({ success: true, preview: rendered });
        return;
      }

      const result = await sendAndLogTemplateEmail({
        leadId: lead.id,
        to: lead.email,
        templateNumber: parsed.data.templateNumber,
        fields,
      });

      const logs = await listEmailLogsForLead(lead.id);
      res.json({ success: true, result, emailLogs: logs });
    } catch (error: unknown) {
      console.error('Admin email trigger error:', error);
      res.status(500).json({ error: 'Failed to process lifecycle email.' });
    }
  });

  // 6. Technical SEO Routes: sitemap.xml and robots.txt
  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const baseUrl = (process.env['APP_URL'] || SITE_CONFIG.domain).replace(/\/$/, '');
    const routes = ['/', '/pricing', '/how-we-work', '/start', '/terms', '/about', '/contact'];
    const lastMod = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) => `  <url>
    <loc>${baseUrl}${route}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${route === '/' || route === '/pricing' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${route === '/' ? '1.0' : route === '/pricing' || route === '/start' ? '0.9' : '0.7'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;
    res.setHeader('Content-Type', 'application/xml');
    res.send(xml);
  });

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const baseUrl = (process.env['APP_URL'] || SITE_CONFIG.domain).replace(/\/$/, '');
    res.setHeader('Content-Type', 'text/plain');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Vite middleware in development, static dist in production
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrieSolver server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
