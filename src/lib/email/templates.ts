import { SITE_CONFIG } from '../../config/site.ts';
import { escapeHtml, wrapEmailHtml } from './wrapper.ts';

export interface EmailMergeFields {
  name: string;
  business: string;
  package: string;
  ref: string;
  amount?: string;
  balance?: string;
  due_date?: string;
  valid_until?: string;
  review_date?: string;
  support_end?: string;
  check_ins?: string;
  corrections?: string;
  phone?: string;
  email?: string;
  services?: string;
  assignedFounder?: string;
  area?: string;
}

export interface RenderedEmailTemplate {
  templateNumber: number;
  templateName: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailTemplateMeta {
  templateNumber: number;
  key: string;
  name: string;
  description: string;
  requiredFields: Array<keyof EmailMergeFields>;
}

export const LIFECYCLE_TEMPLATE_LIST: EmailTemplateMeta[] = [
  {
    templateNumber: 3,
    key: 'proposal_sent',
    name: 'Proposal Sent',
    description: 'Shares proposal validity date and notes third-party costs are separate.',
    requiredFields: ['valid_until'],
  },
  {
    templateNumber: 4,
    key: 'agreement_payment_request',
    name: 'Agreement & Payment Request',
    description: 'States work starts after agreement, advance amount, and written confirmation.',
    requiredFields: ['amount'],
  },
  {
    templateNumber: 5,
    key: 'payment_received',
    name: 'Payment Received',
    description: 'Confirms advance received, states balance & due date, includes kick-off checklist.',
    requiredFields: ['amount', 'balance', 'due_date'],
  },
  {
    templateNumber: 6,
    key: 'kickoff_materials_checklist',
    name: 'Kick-Off Materials Checklist',
    description: 'Lists materials needed and confirms client retains 100% account ownership.',
    requiredFields: [],
  },
  {
    templateNumber: 7,
    key: 'draft_ready_review',
    name: 'Draft Ready for Review',
    description: 'Asks for one consolidated feedback message by review date.',
    requiredFields: ['review_date'],
  },
  {
    templateNumber: 8,
    key: 'friendly_payment_reminder',
    name: 'Friendly Payment Reminder',
    description: 'Polite reminder for pending milestone balance.',
    requiredFields: ['amount', 'due_date'],
  },
  {
    templateNumber: 9,
    key: 'handover_support_start',
    name: 'Handover & Support Start',
    description: 'Confirms support end date, business hours, check-ins, and corrections count.',
    requiredFields: ['support_end', 'check_ins', 'corrections'],
  },
  {
    templateNumber: 10,
    key: 'scheduled_checkin',
    name: 'Scheduled Check-In',
    description: 'Quarterly presence check and genuine customer review guidance only.',
    requiredFields: [],
  },
  {
    templateNumber: 11,
    key: 'support_ending',
    name: 'Support Period Ending (14 Days Prior)',
    description: 'Alerts client 14 days prior with optional renewal at current rate.',
    requiredFields: ['support_end'],
  },
];

function f(val: string | undefined, fallback: string): string {
  const trimmed = (val ?? '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function renderEmailTemplate(
  templateNumber: number,
  rawFields: EmailMergeFields,
): RenderedEmailTemplate {
  const name = f(rawFields.name, 'there');
  const business = f(rawFields.business, 'your business');
  const pkg = f(rawFields.package, 'Selected Package');
  const ref = f(rawFields.ref, 'TS-0001');
  const amount = f(rawFields.amount, '₹999');
  const balance = f(rawFields.balance, '₹0');
  const dueDate = f(rawFields.due_date, 'before final handover');
  const validUntil = f(rawFields.valid_until, '7 days from today');
  const reviewDate = f(rawFields.review_date, 'within 3 working days');
  const supportEnd = f(rawFields.support_end, 'as per package window');
  const checkIns = f(rawFields.check_ins, 'scheduled check-ins');
  const corrections = f(rawFields.corrections, 'minor text/timing updates');
  const phone = f(rawFields.phone, '');
  const clientEmail = f(rawFields.email, '');
  const services = f(rawFields.services, 'As selected');
  const assignedFounder = f(rawFields.assignedFounder, 'Team');
  const area = f(rawFields.area, 'Silchar, Assam');
  const appUrl = process.env['APP_URL'] || SITE_CONFIG.domain;

  switch (templateNumber) {
    case 1: {
      const subject = `We received your enquiry for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `Thank you for contacting TrieSolver for ${business} (${pkg}). Your reference ID is ${ref}.`,
        'Our team will review your details and reply during business hours (Mon–Sat, 10 AM–7 PM IST) with clear next steps.',
        '',
        'Important security note: Please never reply with passwords, PINs, or one-time codes (OTPs). We will only ask for secure manager access if needed.',
        '',
        'Warm regards,',
        'Team TrieSolver, Silchar',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Reference ${ref} received for ${business}.`,
        heading: `Enquiry received — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            Thank you for reaching out to TrieSolver for <strong>${escapeHtml(business)}</strong> (<strong>${escapeHtml(pkg)}</strong>).
            Your reference ID is <strong style="font-family:monospace;">${escapeHtml(ref)}</strong>.
          </p>
          <p style="margin:0 0 12px 0;">
            We will review your goals and get back to you during business hours (${escapeHtml(SITE_CONFIG.businessHours)}) with practical next steps.
          </p>
          <p style="margin:0;padding:12px 14px;background-color:#f5f8fb;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;">
            <strong>Security reminder:</strong> Never share passwords, banking PINs, or one-time codes (OTPs) by form, email, or chat.
          </p>
        `,
        ctaLabel: 'Review How We Work',
        ctaHref: `${appUrl}/how-we-work`,
      });
      return { templateNumber: 1, templateName: 'Enquiry Received (Client)', subject, html, text };
    }

    case 2: {
      const waDigits = phone.replace(/[^0-9]/g, '');
      const waHref = waDigits
        ? `https://wa.me/${waDigits.startsWith('91') ? waDigits : `91${waDigits}`}`
        : SITE_CONFIG.whatsappUrl;
      const subject = `New Lead ${ref}: ${business} → ${assignedFounder}`;
      const text = [
        `New Lead: ${ref}`,
        `Client: ${name}`,
        `Business: ${business} (${area})`,
        `Package: ${pkg}`,
        `Services: ${services}`,
        `Assigned Founder: ${assignedFounder}`,
        `Phone/WhatsApp: ${phone}`,
        `Email: ${clientEmail}`,
        '',
        `WhatsApp: ${waHref}`,
        `Admin Dashboard: ${appUrl}/admin`,
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `${ref} assigned to ${assignedFounder} (${business})`,
        heading: `New Lead ${ref} — ${business}`,
        bodyHtml: `
          <table role="presentation" width="100%" cellpadding="6" cellspacing="0" border="0" style="border-collapse:collapse;font-size:13px;border:1px solid #d9e2ec;">
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;width:36%;">Client</td><td style="border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(name)}</td></tr>
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;">Business & Area</td><td style="border-bottom:1px solid #e2e8f0;">${escapeHtml(business)} (${escapeHtml(area)})</td></tr>
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;">Package</td><td style="border-bottom:1px solid #e2e8f0;">${escapeHtml(pkg)}</td></tr>
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;">Services</td><td style="border-bottom:1px solid #e2e8f0;">${escapeHtml(services)}</td></tr>
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;">Assigned</td><td style="border-bottom:1px solid #e2e8f0;font-weight:600;color:#0d7f7c;">${escapeHtml(assignedFounder)}</td></tr>
            <tr><td style="border-bottom:1px solid #e2e8f0;color:#475569;">WhatsApp</td><td style="border-bottom:1px solid #e2e8f0;"><a href="${escapeHtml(waHref)}" style="color:#0d7f7c;">${escapeHtml(phone)}</a></td></tr>
            <tr><td style="color:#475569;">Email</td><td><a href="mailto:${escapeHtml(clientEmail)}" style="color:#0d7f7c;">${escapeHtml(clientEmail)}</a></td></tr>
          </table>
        `,
        ctaLabel: 'Open Lead Register',
        ctaHref: `${appUrl}/admin`,
      });
      return { templateNumber: 2, templateName: 'New Lead Alert (Team)', subject, html, text };
    }

    case 3: {
      const subject = `Your TrieSolver proposal for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `We have prepared the scope and pricing proposal for ${business} under ${pkg} (Ref: ${ref}).`,
        `This proposal stays valid until ${validUntil}.`,
        '',
        'Please note: third-party expenses such as domain registration, hosting renewals, paid ad budgets, and physical printing are billed separately at actuals directly to your account.',
        '',
        'Reply to confirm if you would like to move to the agreement step.',
        '',
        'Best regards,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Proposal for ${business} (${ref}) valid until ${validUntil}.`,
        heading: `Proposal ready — ${business}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            We have put together your project proposal for <strong>${escapeHtml(business)}</strong> under <strong>${escapeHtml(pkg)}</strong> (Ref: <strong>${escapeHtml(ref)}</strong>).
          </p>
          <p style="margin:0 0 12px 0;">
            This proposal is valid until <strong>${escapeHtml(validUntil)}</strong>.
          </p>
          <p style="margin:0;font-size:13px;color:#475569;">
            Note: Third-party costs (domain, web hosting, paid ad spend, and physical printing) are separate and paid at actuals.
          </p>
        `,
        ctaLabel: 'View Package Details',
        ctaHref: `${appUrl}/pricing`,
      });
      return { templateNumber: 3, templateName: 'Proposal Sent', subject, html, text };
    }

    case 4: {
      const subject = `Agreement & advance request for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `To start work on ${pkg} for ${business} (Ref: ${ref}), please complete the short service terms acceptance and the advance payment of ${amount}.`,
        'Project work begins once we receive the confirmed agreement, the advance amount, and your written go-ahead.',
        '',
        'Let us know once completed so we can schedule kick-off right away.',
        '',
        'Best regards,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Next step to start ${ref}: agreement and ${amount} advance.`,
        heading: `Agreement & advance request — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            We are ready to begin <strong>${escapeHtml(pkg)}</strong> for <strong>${escapeHtml(business)}</strong> (Ref: <strong>${escapeHtml(ref)}</strong>).
          </p>
          <p style="margin:0 0 12px 0;">
            Work starts once three items are complete: accepted service terms, advance payment of <strong>${escapeHtml(amount)}</strong>, and your brief written confirmation by reply or WhatsApp.
          </p>
        `,
        ctaLabel: 'Review & Accept Terms',
        ctaHref: `${appUrl}/terms`,
      });
      return { templateNumber: 4, templateName: 'Agreement & Payment Request', subject, html, text };
    }

    case 5: {
      const subject = `Payment confirmed (${amount}) for ${business} — ${ref}`;
      const text = [
        `Hi ${name},`,
        '',
        `Thank you—we received your payment of ${amount} for ${business} (${pkg}, Ref: ${ref}).`,
        `Remaining balance: ${balance}, due ${dueDate}.`,
        '',
        'Quick kick-off checklist:',
        '1. Confirm your shop hours, phone number, and exact map location.',
        '2. Share existing logo files, menu/rate list, or recent photos.',
        '3. Remember: never share passwords or OTPs.',
        '',
        'Warm regards,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Received ${amount} for ${ref}. Remaining balance: ${balance}.`,
        heading: `Payment received — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            Thank you. We have recorded your payment of <strong>${escapeHtml(amount)}</strong> for <strong>${escapeHtml(business)}</strong> (${escapeHtml(pkg)}).
          </p>
          <p style="margin:0 0 12px 0;">
            Remaining balance: <strong>${escapeHtml(balance)}</strong> &middot; Due: <strong>${escapeHtml(dueDate)}</strong>.
          </p>
          <p style="margin:0 0 6px 0;font-weight:600;">Kick-off checklist:</p>
          <ul style="margin:0;padding-left:18px;font-size:14px;">
            <li>Confirm final business timings, phone number, and Silchar address.</li>
            <li>Send your logo, price/menu list, and any clean store photos.</li>
            <li>Never send passwords or OTP codes.</li>
          </ul>
        `,
      });
      return { templateNumber: 5, templateName: 'Payment Received', subject, html, text };
    }

    case 6: {
      const subject = `Kick-off materials needed for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `To begin building ${pkg} for ${business} (${ref}), please share your logo, exact service/menu list, contact details, and recent clear photos.`,
        'If we need access to an existing Google Business Profile or domain, we will guide you to add us as a manager—you always keep 100% ownership of every account.',
        '',
        'Please do not send passwords or OTPs.',
        '',
        'Best regards,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Materials checklist to kick off ${ref}.`,
        heading: `Kick-off materials checklist — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            We are kicking off <strong>${escapeHtml(pkg)}</strong> for <strong>${escapeHtml(business)}</strong>. Please reply with your logo, latest menu/service pricing, operating hours, and real store photos.
          </p>
          <p style="margin:0;">
            <strong>Your ownership stays 100% yours:</strong> Where profile or domain access is needed, we use manager invitations—never your personal password or OTPs.
          </p>
        `,
      });
      return { templateNumber: 6, templateName: 'Kick-Off Materials Checklist', subject, html, text };
    }

    case 7: {
      const subject = `Draft ready for your review — ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `Your draft for ${business} (${pkg}, Ref: ${ref}) is ready for review.`,
        `To keep delivery on schedule, please review everything carefully and send your feedback in one consolidated message by ${reviewDate}.`,
        '',
        'Once we apply your updates, we will prepare the final handover.',
        '',
        'Warm regards,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Please share one consolidated feedback message by ${reviewDate}.`,
        heading: `Draft ready for review — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            Your draft for <strong>${escapeHtml(business)}</strong> (<strong>${escapeHtml(pkg)}</strong>, Ref: <strong>${escapeHtml(ref)}</strong>) is ready.
          </p>
          <p style="margin:0;">
            Please check all text, prices, phone numbers, and visuals, and send all requested changes together in <strong>one consolidated message by ${escapeHtml(reviewDate)}</strong>.
          </p>
        `,
      });
      return { templateNumber: 7, templateName: 'Draft Ready for Review', subject, html, text };
    }

    case 8: {
      const subject = `Friendly payment reminder for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `This is a gentle reminder regarding the pending amount of ${amount} for ${business} (${pkg}, Ref: ${ref}), due ${dueDate}.`,
        'If you have already completed the transfer, please share a confirmation screenshot so we can update our records.',
        '',
        'Thank you,',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Gentle reminder for ${amount} (${ref}).`,
        heading: `Friendly payment reminder — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            Just a polite note regarding the pending milestone of <strong>${escapeHtml(amount)}</strong> for <strong>${escapeHtml(business)}</strong> (${escapeHtml(pkg)}), due <strong>${escapeHtml(dueDate)}</strong>.
          </p>
          <p style="margin:0;">
            If you have already paid, please reply with the transaction reference so we can mark it settled.
          </p>
        `,
      });
      return { templateNumber: 8, templateName: 'Friendly Payment Reminder', subject, html, text };
    }

    case 9: {
      const subject = `Handover complete & support active — ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `Your project for ${business} (${pkg}, Ref: ${ref}) is now handed over.`,
        `Your support window is active until ${supportEnd} during business hours (${SITE_CONFIG.businessHours}).`,
        `Included in your window: ${checkIns} and ${corrections}.`,
        '',
        'Thank you for working with TrieSolver.',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Handover complete for ${ref}. Support active until ${supportEnd}.`,
        heading: `Handover complete & support active — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            Your <strong>${escapeHtml(pkg)}</strong> deliverables for <strong>${escapeHtml(business)}</strong> are finalized and handed over.
          </p>
          <p style="margin:0 0 8px 0;">
            <strong>Support active until:</strong> ${escapeHtml(supportEnd)} (${escapeHtml(SITE_CONFIG.businessHours)})
          </p>
          <p style="margin:0;">
            <strong>Included:</strong> ${escapeHtml(checkIns)} &middot; ${escapeHtml(corrections)}.
          </p>
        `,
      });
      return { templateNumber: 9, templateName: 'Handover & Support Start', subject, html, text };
    }

    case 10: {
      const subject = `Scheduled presence check-in for ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `It is time for your scheduled presence check-in for ${business} (${pkg}, Ref: ${ref}).`,
        'We review your listing hours, phone links, and recent customer updates.',
        'Reminder: Encourage real customers to leave honest, genuine reviews using your QR card—never use third-party paid reviews.',
        '',
        'Reply if any timings, prices, or photos need updating.',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `Scheduled presence check-in for ${business} (${ref}).`,
        heading: `Scheduled presence check-in — ${business}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            We are checking in on <strong>${escapeHtml(business)}</strong> (${escapeHtml(pkg)}, Ref: <strong>${escapeHtml(ref)}</strong>) to ensure your timings, contact links, and photos stay current.
          </p>
          <p style="margin:0;">
            Tip: Keep asking happy walk-in customers for <strong>genuine, honest Google reviews</strong>—authentic feedback builds lasting local trust safely.
          </p>
        `,
      });
      return { templateNumber: 10, templateName: 'Scheduled Check-In', subject, html, text };
    }

    case 11:
    default: {
      const subject = `Support window ending on ${supportEnd} — ${business} (${ref})`;
      const text = [
        `Hi ${name},`,
        '',
        `Your support window for ${business} (${pkg}, Ref: ${ref}) ends in 14 days on ${supportEnd}.`,
        'If you would like to continue ongoing updates or check-ins, you can renew at our current published package rate with no lock-in.',
        '',
        'Reply anytime if you would like to extend or discuss your next step.',
        'Team TrieSolver',
      ].join('\n');

      const html = wrapEmailHtml({
        preheader: `14-day notice: support for ${business} ends on ${supportEnd}.`,
        heading: `Support period ending soon — ${ref}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)},</p>
          <p style="margin:0 0 12px 0;">
            This is a 14-day heads-up that your support window for <strong>${escapeHtml(business)}</strong> (Ref: <strong>${escapeHtml(ref)}</strong>) concludes on <strong>${escapeHtml(supportEnd)}</strong>.
          </p>
          <p style="margin:0;">
            If you want continued updates or quarterly check-ins, you can renew at our current rate whenever it fits your plans—no automatic charges.
          </p>
        `,
        ctaLabel: 'View Current Plans',
        ctaHref: `${appUrl}/pricing`,
      });
      return { templateNumber: 11, templateName: 'Support Period Ending (14 Days Prior)', subject, html, text };
    }
  }
}
