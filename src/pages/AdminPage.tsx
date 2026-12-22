import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import type { DecisionTriageData } from '../db/schema.ts';
import { apiUrl } from '../lib/api.ts';
import { LIFECYCLE_TEMPLATE_LIST } from '../lib/email/templates.ts';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';

const AMPLIFY_YML_CONTENT = `version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
customRules:
  - source: '</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|jpeg|json|png|svg|txt|webp|woff|woff2|xml)$)([^.]+$)/>'
    target: /index.html
    status: '200'
`;

interface AdminInfo {
  adminEmail: string;
  authMode: 'env' | 'database';
  secretKeyConfigured: boolean;
  emailTransport: string;
  geminiConfigured: boolean;
  databaseConfigured: boolean;
  corsOriginsConfigured: boolean;
  amplifySpecPresent: boolean;
}

interface EmailLogItem {
  id: string;
  templateNumber: number;
  templateName: string;
  recipientEmail: string;
  subject: string;
  sentAt: string;
  deliveryStatus: string;
}

interface AdminLead {
  id: string;
  saleId: string;
  createdAt: string;
  clientName: string;
  businessName: string;
  phoneWhatsapp: string;
  email: string;
  addressArea: string;
  preferredChannel: string;
  businessType: string;
  servicesSelected: string[];
  preferredPackage: string;
  assignedFounder: string;
  projectStatus:
    | 'NOT_STARTED'
    | 'IN_PROGRESS'
    | 'AWAITING_CLIENT'
    | 'COMPLETED'
    | 'ON_HOLD'
    | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'ADVANCE_PAID' | 'PARTIAL' | 'PAID';
  formPayload: Record<string, unknown>;
  fileUrls: string[];
  notes: string | null;
  decisionTriage: DecisionTriageData | null;
  emailLogs?: EmailLogItem[];
}

const PROJECT_STATUS_LABELS: Record<AdminLead['projectStatus'], string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  AWAITING_CLIENT: 'Awaiting Client',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
  CANCELLED: 'Cancelled',
};

const PAYMENT_STATUS_LABELS: Record<AdminLead['paymentStatus'], string> = {
  UNPAID: 'Unpaid',
  ADVANCE_PAID: 'Advance Paid',
  PARTIAL: 'Partial',
  PAID: 'Paid',
};

export function AdminPage() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // All auth tokens/secrets stay in React state memory only (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState('');
  const [adminSessionEmail, setAdminSessionEmail] = useState('');
  const [adminSecretInput, setAdminSecretInput] = useState('');
  const [activeAdminSecret, setActiveAdminSecret] = useState('');

  // Server auth status & login/setup form
  const [setupRequired, setSetupRequired] = useState<boolean>(false);
  const [envOverrideActive, setEnvOverrideActive] = useState<boolean>(false);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [loginEmail, setLoginEmail] = useState<string>(SITE_CONFIG.email);
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showAdvancedKey, setShowAdvancedKey] = useState(false);

  // Authenticated tab & settings info
  const [activeTab, setActiveTab] = useState<'leads' | 'amplify'>('leads');
  const [adminInfo, setAdminInfo] = useState<AdminInfo | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [amplifyCopied, setAmplifyCopied] = useState(false);

  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [founderFilter, setFounderFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [selectedLead, setSelectedLead] = useState<AdminLead | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  // Email lifecycle drawer state
  const [templateNumber, setTemplateNumber] = useState<number>(3);
  const [mergeFields, setMergeFields] = useState({
    amount: '₹999',
    balance: '₹999',
    due_date: 'Before final handover',
    valid_until: '7 days from today',
    review_date: 'Within 3 working days',
    support_end: '6 months from handover',
    check_ins: '2 scheduled check-ins',
    corrections: 'Up to 4 minor updates',
  });
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  const authOpts = useMemo(
    () => ({ adminSecret: activeAdminSecret, adminToken }),
    [activeAdminSecret, adminToken],
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const loadAuthStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const resp = await fetch(apiUrl('/api/admin/auth/status'));
      if (!resp.ok) throw new Error('status error');
      const json = (await resp.json()) as {
        setupRequired?: boolean;
        envOverrideActive?: boolean;
        configuredEmail?: string;
      };
      setSetupRequired(Boolean(json.setupRequired));
      setEnvOverrideActive(Boolean(json.envOverrideActive));
      if (json.configuredEmail) {
        setLoginEmail(json.configuredEmail);
      }
    } catch {
      // Keep default login form visible on transient error
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const isAuthenticated =
    Boolean(firebaseUser) || adminToken.length > 0 || activeAdminSecret.length > 0;

  const fetchLeads = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await authFetch('/api/admin/leads', {}, authOpts);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to load leads.');
      setLeads(json.leads || []);
      if (selectedLead) {
        const refreshed = (json.leads as AdminLead[]).find((l) => l.id === selectedLead.id);
        if (refreshed) {
          setSelectedLead(refreshed);
          setNotesDraft(refreshed.notes ?? '');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch leads.');
    } finally {
      setLoading(false);
    }
  }, [authOpts, isAuthenticated, selectedLead]);

  const fetchAdminInfo = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const resp = await authFetch('/api/admin/info', {}, authOpts);
      if (resp.ok) {
        const json = (await resp.json()) as AdminInfo;
        setAdminInfo(json);
      }
    } catch {
      // non-fatal
    }
  }, [authOpts, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchLeads();
      void fetchAdminInfo();
    }
  }, [isAuthenticated, fetchLeads, fetchAdminInfo]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (founderFilter !== 'All' && lead.assignedFounder !== founderFilter) return false;
      if (statusFilter !== 'All' && lead.projectStatus !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${lead.saleId} ${lead.clientName} ${lead.businessName} ${lead.email} ${lead.phoneWhatsapp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [founderFilter, leads, searchQuery, statusFilter]);

  async function handlePatchLead(
    id: string,
    patch: Partial<{
      projectStatus: AdminLead['projectStatus'];
      paymentStatus: AdminLead['paymentStatus'];
      assignedFounder: string;
      notes: string | null;
    }>,
  ) {
    setSavingId(id);
    setError(null);
    try {
      const resp = await authFetch(
        `/api/admin/leads/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(patch),
        },
        authOpts,
      );
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Update failed.');
      setLeads((prev) =>
        prev.map((l) => (l.id === id ? { ...l, ...json.lead } : l)),
      );
      if (selectedLead?.id === id) {
        setSelectedLead((prev) => (prev ? { ...prev, ...json.lead } : null));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update lead.');
    } finally {
      setSavingId(null);
    }
  }

  async function handleScoreLead(id: string) {
    setTriageLoading(true);
    setTriageError(null);
    try {
      const resp = await authFetch(
        `/api/admin/leads/${id}/triage`,
        { method: 'POST' },
        authOpts,
      );
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gemini Decision 1 scoring failed.');
      setLeads((prev) =>
        prev.map((l) => (l.id === id ? { ...l, decisionTriage: json.decisionTriage } : l)),
      );
      setSelectedLead((prev) =>
        prev && prev.id === id ? { ...prev, decisionTriage: json.decisionTriage } : prev,
      );
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Scoring failed.');
    } finally {
      setTriageLoading(false);
    }
  }

  async function handleLifecycleEmail(previewOnly: boolean) {
    if (!selectedLead) return;
    setSendingEmail(true);
    setEmailFeedback(null);
    try {
      const resp = await authFetch(
        `/api/admin/leads/${selectedLead.id}/email`,
        {
          method: 'POST',
          body: JSON.stringify({
            templateNumber,
            previewOnly,
            mergeFields,
          }),
        },
        authOpts,
      );
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Email action failed.');

      if (previewOnly) {
        setPreviewHtml(json.preview.html);
      } else {
        setPreviewHtml(json.result.previewHtml);
        setEmailFeedback(
          `Email #${templateNumber} (${json.result.templateName}) processed: ${json.result.deliveryStatus}`,
        );
        setSelectedLead((prev) =>
          prev ? { ...prev, emailLogs: json.emailLogs } : null,
        );
      }
    } catch (err) {
      setEmailFeedback(err instanceof Error ? err.message : 'Failed to send email.');
    } finally {
      setSendingEmail(false);
    }
  }

  async function handleEmailPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Please enter your admin email and password.');
      return;
    }
    if (setupRequired) {
      if (loginPassword.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = setupRequired ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const resp = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const json = (await resp.json()) as {
        token?: string;
        email?: string;
        error?: string;
        setupRequired?: boolean;
      };
      if (!resp.ok) {
        if (json.setupRequired) setSetupRequired(true);
        throw new Error(json.error || 'Authentication failed.');
      }
      if (!json.token) throw new Error('Server did not return a session token.');
      setAdminToken(json.token);
      setAdminSessionEmail(json.email ?? loginEmail.trim());
      setLoginPassword('');
      setConfirmPassword('');
      setSetupRequired(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleSecretSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (adminSecretInput.trim()) {
      setActiveAdminSecret(adminSecretInput.trim());
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordFeedback(null);
    if (newPassword.length < 8) {
      setPasswordFeedback({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setPasswordFeedback({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    setPasswordSaving(true);
    try {
      const resp = await authFetch(
        '/api/admin/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ newPassword }),
        },
        authOpts,
      );
      const json = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(json.error || 'Could not update password.');
      setNewPassword('');
      setNewPasswordConfirm('');
      setPasswordFeedback({ type: 'ok', text: 'Admin password updated and securely hashed.' });
    } catch (err) {
      setPasswordFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Password update failed.',
      });
    } finally {
      setPasswordSaving(false);
    }
  }

  function handleCopyAmplifyYml() {
    try {
      void navigator.clipboard?.writeText(AMPLIFY_YML_CONTENT);
      setAmplifyCopied(true);
      window.setTimeout(() => setAmplifyCopied(false), 3000);
    } catch {
      // ignore clipboard errors
    }
  }

  function handleDownloadAmplifyYml() {
    const blob = new Blob([AMPLIFY_YML_CONTENT], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'amplify.yml';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!authReady || statusLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Checking admin session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-16">
        <div className="max-w-md mx-auto px-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                {setupRequired ? 'First-Run Admin Setup' : 'Admin Access Only'}
              </p>
              <h1 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                TrieSolver Admin Panel
              </h1>
              <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                {setupRequired
                  ? 'Set your initial admin password once below. It is hashed securely on the server and locked after setup.'
                  : 'Sign in with your admin email and password to manage leads, emails, and AWS Amplify deployment settings.'}
              </p>
            </div>

            {authError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {authError}
              </div>
            )}

            <form onSubmit={handleEmailPasswordSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="text-xs font-semibold">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="triesolver@gmail.com"
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{setupRequired ? 'Create Admin Password' : 'Password'}</span>
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete={setupRequired ? 'new-password' : 'current-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                />
              </div>

              {setupRequired && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-password-confirm" className="text-xs font-semibold">
                    Confirm Admin Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {authSubmitting
                  ? setupRequired
                    ? 'Saving & signing in…'
                    : 'Signing in…'
                  : setupRequired
                    ? 'Save Admin Password & Sign In'
                    : 'Sign in to Admin Panel'}
              </button>
            </form>

            {envOverrideActive && (
              <p className="text-[11px] text-slate-500 dark:text-[#7480a8]">
                Managed via server environment variable (ADMIN_LOGIN_PASSWORD).
              </p>
            )}

            <div className="relative py-1 flex items-center justify-center">
              <span className="h-px flex-1 bg-slate-200 dark:bg-[#22346a]" />
              <span className="px-3 text-[11px] text-slate-500">or</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-[#22346a]" />
            </div>

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[44px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm font-semibold cursor-pointer hover:border-[#0d7f7c]"
            >
              Sign in with Google
            </button>

            <div className="pt-1 border-t border-slate-100 dark:border-[#22346a]">
              <button
                type="button"
                onClick={() => setShowAdvancedKey((prev) => !prev)}
                className="text-xs font-medium text-slate-500 dark:text-[#7480a8] hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{showAdvancedKey ? 'Hide secret key option' : 'Use Admin Secret Key instead'}</span>
              </button>
              {showAdvancedKey && (
                <form onSubmit={handleSecretSubmit} className="mt-3 space-y-2.5">
                  <input
                    type="password"
                    value={adminSecretInput}
                    onChange={(e) => setAdminSecretInput(e.target.value)}
                    placeholder="Enter server ADMIN_SECRET_KEY"
                    className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-semibold cursor-pointer hover:border-[#0d7f7c]"
                  >
                    Unlock with Secret Key
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-8 min-h-[75vh]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#22346a]">
          <div>
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              TrieSolver Admin Panel · Live PostgreSQL
            </p>
            <h1 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
              {activeTab === 'leads' ? 'Sales Register & Lead Desk' : 'Security & AWS Amplify'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-600 dark:text-[#9aa5c0]">
              Signed in:{' '}
              <strong>
                {firebaseUser?.email ?? adminSessionEmail ?? 'Admin Key Session'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                void fetchLeads();
                void fetchAdminInfo();
              }}
              className="min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveAdminSecret('');
                setAdminSecretInput('');
                setAdminToken('');
                setAdminSessionEmail('');
                setAdminInfo(null);
                setLeads([]);
                setSelectedLead(null);
                if (firebaseUser) void logOut();
                void loadAuthStatus();
              }}
              className="min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Underline Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#22346a]">
          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'leads'
                ? 'border-[#0d7f7c] dark:border-[#2dd4bf] text-[#0f1b3d] dark:text-[#e6edf7]'
                : 'border-transparent text-slate-500 dark:text-[#7480a8] hover:text-[#0f1b3d] dark:hover:text-[#e6edf7]'
            }`}
          >
            Leads & Sales Register ({leads.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('amplify')}
            className={`pb-3 text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'amplify'
                ? 'border-[#0d7f7c] dark:border-[#2dd4bf] text-[#0f1b3d] dark:text-[#e6edf7]'
                : 'border-transparent text-slate-500 dark:text-[#7480a8] hover:text-[#0f1b3d] dark:hover:text-[#e6edf7]'
            }`}
          >
            <Cloud className="w-4 h-4" />
            <span>Security & AWS Amplify</span>
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {activeTab === 'amplify' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* AWS Amplify Connection Card */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] inline-flex items-center gap-1.5">
                    <Cloud className="w-4 h-4" />
                    <span>AWS Amplify Hosting</span>
                  </p>
                  <h2 className="text-xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Connect TrieSolver to AWS Amplify
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0] max-w-xl">
                    This repository includes a ready-to-use <code className="font-mono-tabular">amplify.yml</code> build configuration for hosting the Vite frontend on AWS Amplify with custom domain <code className="font-mono-tabular">triesolver.com</code>.
                  </p>
                </div>
                <a
                  href="https://console.aws.amazon.com/amplify/home"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Open AWS Amplify Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <ol className="space-y-2.5 text-xs text-slate-700 dark:text-[#c7d2e8] list-decimal list-inside">
                <li>Push this project to your GitHub repository.</li>
                <li>In AWS Amplify Console, click <strong>Create new app</strong> and connect your repository and branch.</li>
                <li>Amplify automatically reads <code className="font-mono-tabular">amplify.yml</code> (<code className="font-mono-tabular">npm ci</code> → <code className="font-mono-tabular">npm run build</code> → publishes <code className="font-mono-tabular">dist/</code>).</li>
                <li>Because leads, emails, and admin auth run on the Express + PostgreSQL server, deploy the backend separately (AWS App Runner, Elastic Beanstalk, EC2, or Cloud Run).</li>
                <li>Set <code className="font-mono-tabular">VITE_API_BASE_URL</code> in Amplify to your backend URL, and add your Amplify &amp; <code className="font-mono-tabular">triesolver.com</code> domains to <code className="font-mono-tabular">ALLOWED_CORS_ORIGINS</code> on the backend.</li>
                <li>Map <code className="font-mono-tabular">triesolver.com</code> under <strong>Amplify → Hosting → Custom domains</strong> (and add it to Firebase Authorized Domains if using Google Sign-In).</li>
              </ol>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    amplify.yml Build Specification
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyAmplifyYml}
                      className="min-h-[34px] px-3 rounded-md border border-slate-200 dark:border-[#22346a] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0d7f7c]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{amplifyCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAmplifyYml}
                      className="min-h-[34px] px-3 rounded-md border border-slate-200 dark:border-[#22346a] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0d7f7c]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
                <pre className="rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430] p-4 text-[11px] font-mono-tabular overflow-x-auto leading-relaxed">
                  {AMPLIFY_YML_CONTENT}
                </pre>
              </div>
            </div>

            {/* Right Column: Security & Environment Readiness */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <ShieldCheck className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                  <span>Admin Password &amp; Security</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                  Account:{' '}
                  <strong className="text-[#0f1b3d] dark:text-[#e6edf7]">
                    {adminInfo?.adminEmail ?? adminSessionEmail ?? SITE_CONFIG.email}
                  </strong>
                  {' · '}
                  Source:{' '}
                  <strong className="text-[#0f1b3d] dark:text-[#e6edf7]">
                    {adminInfo?.authMode === 'env'
                      ? 'Server Environment Variable'
                      : 'Encrypted PostgreSQL Hash (scrypt)'}
                  </strong>
                </p>

                {adminInfo?.authMode === 'env' ? (
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0] rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-3">
                    Your password is controlled by <code className="font-mono-tabular">ADMIN_LOGIN_PASSWORD</code> in your hosting Secrets panel. Update it there to rotate your password.
                  </p>
                ) : (
                  <form onSubmit={handleChangePassword} className="space-y-3">
                    <div className="space-y-1">
                      <label htmlFor="new-admin-pw" className="text-xs font-semibold">
                        Update Admin Password
                      </label>
                      <input
                        id="new-admin-pw"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                      />
                    </div>
                    <input
                      type="password"
                      value={newPasswordConfirm}
                      onChange={(e) => setNewPasswordConfirm(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="min-h-[40px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {passwordSaving ? 'Updating…' : 'Save New Password'}
                    </button>
                    {passwordFeedback && (
                      <p
                        className={`text-xs ${
                          passwordFeedback.type === 'ok'
                            ? 'text-[#0d7f7c] dark:text-[#2dd4bf]'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {passwordFeedback.text}
                      </p>
                    )}
                  </form>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-3">
                <h3 className="text-sm font-bold">Server Readiness Summary</h3>
                <dl className="divide-y divide-slate-200 dark:divide-[#22346a] text-xs">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600 dark:text-[#9aa5c0]">amplify.yml present</dt>
                    <dd className="font-semibold">{adminInfo?.amplifySpecPresent ? 'Yes' : 'Checking'}</dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600 dark:text-[#9aa5c0]">PostgreSQL database</dt>
                    <dd className="font-semibold">{adminInfo?.databaseConfigured ? 'Configured' : 'Not set'}</dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600 dark:text-[#9aa5c0]">Email transport</dt>
                    <dd className="font-semibold">{adminInfo?.emailTransport ?? '—'}</dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600 dark:text-[#9aa5c0]">Cross-origin allowlist (CORS)</dt>
                    <dd className="font-semibold">
                      {adminInfo?.corsOriginsConfigured ? 'Configured' : 'Same-origin only'}
                    </dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600 dark:text-[#9aa5c0]">Backup ADMIN_SECRET_KEY</dt>
                    <dd className="font-semibold">{adminInfo?.secretKeyConfigured ? 'Set' : 'Not set'}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        ) : (
          <>

        {/* Filter & Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Sale ID (TS-0001), client, business, phone, or email..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={founderFilter}
              onChange={(e) => setFounderFilter(e.target.value)}
              aria-label="Filter by assigned founder"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-sm"
            >
              <option value="All">All Founders</option>
              <option value="Sharuk">Sharuk</option>
              <option value="Debodeep">Debodeep</option>
              <option value="Fahim">Fahim</option>
              <option value="Team">Team</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by project status"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-sm"
            >
              <option value="All">All Project Statuses</option>
              {SITE_CONFIG.salesRegisterStatuses.map((st) => (
                <option key={st} value={st}>
                  {PROJECT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sales Register Table */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1120px]">
            <thead>
              <tr className="bg-[#f5f8fb] dark:bg-[#162550] border-b border-slate-200 dark:border-[#22346a]">
                <th className="py-3 px-3 font-semibold">Sale ID</th>
                <th className="py-3 px-3 font-semibold">Date</th>
                <th className="py-3 px-3 font-semibold">Client Name</th>
                <th className="py-3 px-3 font-semibold">Business Name</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold">Phone / WhatsApp</th>
                <th className="py-3 px-3 font-semibold">Package</th>
                <th className="py-3 px-3 font-semibold">Assigned</th>
                <th className="py-3 px-3 font-semibold">Project Status</th>
                <th className="py-3 px-3 font-semibold">Payment Status</th>
                <th className="py-3 px-3 font-semibold">Fit Score</th>
                <th className="py-3 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#22346a]">
              {loading && leads.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500">
                    Loading Sales Register…
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500">
                    No leads match your current filter. Enquiries submitted on /start appear here
                    immediately.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#162550]/60 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono-tabular font-bold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      {lead.saleId}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-slate-500 dark:text-[#9aa5c0]">
                      {new Date(lead.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{lead.clientName}</td>
                    <td className="py-2.5 px-3">{lead.businessName}</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-[#9aa5c0]">
                      {lead.businessType}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">{lead.phoneWhatsapp}</td>
                    <td className="py-2.5 px-3 max-w-[160px] truncate" title={lead.preferredPackage}>
                      {lead.preferredPackage}
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={lead.assignedFounder}
                        disabled={savingId === lead.id}
                        onChange={(e) =>
                          void handlePatchLead(lead.id, { assignedFounder: e.target.value })
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                      >
                        <option value="Sharuk">Sharuk</option>
                        <option value="Debodeep">Debodeep</option>
                        <option value="Fahim">Fahim</option>
                        <option value="Team">Team</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={lead.projectStatus}
                        disabled={savingId === lead.id}
                        onChange={(e) =>
                          void handlePatchLead(lead.id, {
                            projectStatus: e.target.value as AdminLead['projectStatus'],
                          })
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                      >
                        {SITE_CONFIG.salesRegisterStatuses.map((st) => (
                          <option key={st} value={st}>
                            {PROJECT_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={lead.paymentStatus}
                        disabled={savingId === lead.id}
                        onChange={(e) =>
                          void handlePatchLead(lead.id, {
                            paymentStatus: e.target.value as AdminLead['paymentStatus'],
                          })
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                      >
                        {SITE_CONFIG.paymentStatuses.map((ps) => (
                          <option key={ps} value={ps}>
                            {PAYMENT_STATUS_LABELS[ps]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {lead.decisionTriage
                        ? `${lead.decisionTriage.briefReadiness.score}/3`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLead(lead);
                          setNotesDraft(lead.notes ?? '');
                          setPreviewHtml(null);
                          setEmailFeedback(null);
                          setTriageError(null);
                        }}
                        className="min-h-[34px] px-3 rounded-md bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Manage & Email
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
          </>
        )}
      </div>

      {/* Lead Detail, Gemini Decision 1 Triage & Email #3-#11 Drawer */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Lead"
        >
          <div
            onClick={() => setSelectedLead(null)}
            className="fixed inset-0 bg-[#0b1430]/75 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#0f1b3d] border-l border-slate-200 dark:border-[#22346a] h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#22346a]">
              <div>
                <p className="font-mono-tabular text-xs font-bold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  {selectedLead.saleId} · {selectedLead.businessType}
                </p>
                <h2 className="text-xl font-bold mt-0.5">
                  {selectedLead.businessName} — {selectedLead.clientName}
                </h2>
                <p className="text-xs text-slate-600 dark:text-[#9aa5c0] mt-1">
                  {selectedLead.phoneWhatsapp} · {selectedLead.email} · {selectedLead.addressArea}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="Close drawer"
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#22346a] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scope & Files */}
            <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-4 space-y-2 text-xs">
              <p>
                <strong>Package:</strong> {selectedLead.preferredPackage}
              </p>
              <p>
                <strong>Services:</strong> {selectedLead.servicesSelected.join(', ')}
              </p>
              <p>
                <strong>Problem to solve first:</strong>{' '}
                {String((selectedLead.formPayload as Record<string, unknown>)?.problemFirst ?? '—')}
              </p>
              {selectedLead.fileUrls.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-2">
                  {selectedLead.fileUrls.map((url, idx) => (
                    <a
                      key={url + idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0d7f7c] dark:text-[#2dd4bf] underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Attachment {idx + 1}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Gemini Decision 1 Calibrated Triage */}
            <div className="rounded-xl border border-slate-200 dark:border-[#22346a] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Sparkles className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                  <span>Gemini Decision 1 Lead Triage</span>
                </div>
                <button
                  type="button"
                  disabled={triageLoading}
                  onClick={() => void handleScoreLead(selectedLead.id)}
                  className="min-h-[36px] px-3 rounded-lg border border-[#0d7f7c] dark:border-[#2dd4bf] text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] cursor-pointer disabled:opacity-60"
                >
                  {triageLoading
                    ? 'Scoring…'
                    : selectedLead.decisionTriage
                      ? 'Re-score Lead'
                      : 'Score Lead'}
                </button>
              </div>
              {triageError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{triageError}</p>
              )}
              {selectedLead.decisionTriage ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-[#f5f8fb] dark:bg-[#162550] p-3 space-y-1">
                    <p className="text-slate-500 dark:text-[#7480a8]">Brief Readiness Score</p>
                    <p className="font-mono-tabular font-bold text-sm">
                      {selectedLead.decisionTriage.briefReadiness.score} / 3.0
                    </p>
                    <p className="text-slate-600 dark:text-[#9aa5c0]">
                      {selectedLead.decisionTriage.briefReadiness.levelLabel}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#f5f8fb] dark:bg-[#162550] p-3 space-y-1">
                    <p className="text-slate-500 dark:text-[#7480a8]">Routing & Track Fit</p>
                    <p className="font-semibold capitalize">
                      Advisor: {selectedLead.decisionTriage.founderRouting.founder} (
                      {Math.round(selectedLead.decisionTriage.founderRouting.confidence * 100)}%)
                    </p>
                    <p className="text-slate-600 dark:text-[#9aa5c0]">
                      Track: {selectedLead.decisionTriage.recommendedTrack.trackId}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-[#7480a8]">
                  Not scored yet. Click Score Lead to evaluate readiness, founder routing, and
                  credential safety via gemini-decision-1.
                </p>
              )}
            </div>

            {/* Founder Notes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold">Internal Founder Notes</label>
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Discovery call notes, custom scope details, print dimensions..."
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
              />
              <button
                type="button"
                disabled={savingId === selectedLead.id}
                onClick={() => void handlePatchLead(selectedLead.id, { notes: notesDraft })}
                className="min-h-[38px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-semibold cursor-pointer hover:border-[#0d7f7c]"
              >
                Save Notes
              </button>
            </div>

            {/* Lifecycle Email Engine (#3 - #11) */}
            <div className="rounded-xl border border-slate-200 dark:border-[#22346a] p-4 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Mail className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                <span>Send Lifecycle Email (#3 to #11)</span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold">Select Template</label>
                <select
                  value={templateNumber}
                  onChange={(e) => {
                    setTemplateNumber(Number(e.target.value));
                    setPreviewHtml(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                >
                  {LIFECYCLE_TEMPLATE_LIST.map((tpl) => (
                    <option key={tpl.templateNumber} value={tpl.templateNumber}>
                      #{tpl.templateNumber} — {tpl.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Amount ({"{{amount}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.amount}
                    onChange={(e) => setMergeFields((m) => ({ ...m, amount: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Balance ({"{{balance}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.balance}
                    onChange={(e) => setMergeFields((m) => ({ ...m, balance: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Due Date ({"{{due_date}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.due_date}
                    onChange={(e) => setMergeFields((m) => ({ ...m, due_date: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Valid Until ({"{{valid_until}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.valid_until}
                    onChange={(e) => setMergeFields((m) => ({ ...m, valid_until: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Review Date ({"{{review_date}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.review_date}
                    onChange={(e) => setMergeFields((m) => ({ ...m, review_date: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Support End ({"{{support_end}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.support_end}
                    onChange={(e) => setMergeFields((m) => ({ ...m, support_end: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Check-Ins ({"{{check_ins}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.check_ins}
                    onChange={(e) => setMergeFields((m) => ({ ...m, check_ins: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium">Corrections ({"{{corrections}}"})</label>
                  <input
                    type="text"
                    value={mergeFields.corrections}
                    onChange={(e) => setMergeFields((m) => ({ ...m, corrections: e.target.value }))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={() => void handleLifecycleEmail(true)}
                  className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-semibold cursor-pointer"
                >
                  Preview HTML
                </button>
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={() => void handleLifecycleEmail(false)}
                  className="min-h-[40px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingEmail ? 'Sending…' : `Send Email #${templateNumber}`}</span>
                </button>
              </div>

              {emailFeedback && (
                <div className="rounded-lg border border-[#0d7f7c]/40 bg-[#0d7f7c]/10 px-3 py-2 text-xs flex items-center gap-2 text-[#0d7f7c] dark:text-[#2dd4bf]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{emailFeedback}</span>
                </div>
              )}

              {previewHtml && (
                <div className="rounded-lg border border-slate-200 dark:border-[#22346a] overflow-hidden">
                  <iframe
                    title="Email HTML Preview"
                    srcDoc={previewHtml}
                    sandbox=""
                    className="w-full h-80 bg-white"
                  />
                </div>
              )}

              {/* Sent Email Audit Log */}
              {selectedLead.emailLogs && selectedLead.emailLogs.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-[#22346a] space-y-2">
                  <p className="text-xs font-semibold">Email History</p>
                  <ul className="space-y-1.5 text-[11px]">
                    {selectedLead.emailLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-2 text-slate-600 dark:text-[#9aa5c0]"
                      >
                        <span className="truncate">
                          #{log.templateNumber} · {log.subject}
                        </span>
                        <span className="font-mono-tabular shrink-0">{log.deliveryStatus}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
