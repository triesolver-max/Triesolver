import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import { apiUrl } from '../lib/api.ts';

const CLAUSES = [
  {
    id: 'c1',
    title: '1. Scope of Services & Written Proposals',
    body: 'All digital or offline design work is governed by the specific written proposal shared after discovery. Any feature, extra page, or additional design asset outside the agreed package requires a separate written add-on quote.',
  },
  {
    id: 'c2',
    title: '2. Commencement of Work',
    body: 'Project execution begins only once three items are complete: (a) acceptance of these service terms, (b) receipt of the agreed advance payment, and (c) written confirmation to proceed.',
  },
  {
    id: 'c3',
    title: '3. Payment Milestones & Non-Refundable Effort',
    body: 'Track A payments follow package splits (Basic: 100% advance; Standard: 50% advance / 50% pre-handover; Pro: 40% advance / 30% draft review / 30% pre-handover). Advance payments cover discovery and initial design time and are non-refundable once draft work begins.',
  },
  {
    id: 'c4',
    title: '4. Third-Party Expenses (Domain, Hosting, Ads & Printing)',
    body: 'Domain registrations, web hosting renewals, paid Meta/Google ad spend, SMS/WhatsApp API fees, and physical flex/paper printing are third-party expenses paid separately by the client at actuals. TrieSolver does not guarantee uninterrupted third-party platform uptime.',
  },
  {
    id: 'c5',
    title: '5. Consolidated Revisions & Client Delays',
    body: 'Each package includes 1 to 3 consolidated revision rounds on drafts. Clients are asked to send feedback together in one clear message by the scheduled review date. Delays in client materials or approvals shift delivery dates accordingly.',
  },
  {
    id: 'c6',
    title: '6. Client Account Ownership & Handover',
    body: 'The client retains 100% ownership of their Google Business Profile, domain name, hosting account, social handles, and final delivered files upon full payment settlement. TrieSolver requests manager/collaborator access only when needed.',
  },
  {
    id: 'c7',
    title: '7. Support Window & Covered Corrections',
    body: 'Post-handover support runs for 3, 6, or 12 months (Track A) during business hours (Monday to Saturday, 10:00 AM – 7:00 PM IST). Support includes scheduled check-ins and agreed minor text/timing/photo corrections, excluding major redesigns.',
  },
  {
    id: 'c8',
    title: '8. Ethical Review & Platform Compliance',
    body: 'TrieSolver strictly prohibits buying, fabricating, or incentivizing fake Google or social media reviews. We provide QR templates and polite scripts solely to help real customers share genuine experiences.',
  },
  {
    id: 'c9',
    title: '9. No Guarantees on Rankings, Algorithms, or Sales',
    body: 'Search rankings, ad click costs, and social reach depend on external platforms and market demand. TrieSolver commits to disciplined execution and clear reporting, without guaranteeing specific rankings, lead counts, or revenue.',
  },
  {
    id: 'c10',
    title: '10. Confidentiality, Termination & Governing Law',
    body: 'Client pricing lists, customer details, and drafts are treated as confidential. Either party may pause or terminate ongoing monthly retainers with 14 days written notice. Governing jurisdiction: Silchar, Cachar District, Assam, India (subject to local legal counsel confirmation).',
  },
];

export function TermsPage() {
  const [openClause, setOpenClause] = useState<string | null>('c1');
  const [typedName, setTypedName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [leadId, setLeadId] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    id: string;
    typedName: string;
    businessName: string;
    acceptedAt: string;
  } | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!accepted || typedName.trim().length < 2 || businessName.trim().length < 2) {
      setError('Please enter your full name, business name, and tick the acceptance box.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch(apiUrl('/api/agreement/accept'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          typedName: typedName.trim(),
          businessName: businessName.trim(),
          leadId: leadId.trim() || null,
          accepted: true,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not record acceptance.');
      setReceipt(json.acceptance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div
          role="note"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#0f1b3d] dark:text-[#e6edf7]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <p>
            <strong>Notice:</strong> Template only, not legal advice. To be reviewed by a qualified
            local lawyer before use.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
            Client Service Agreement · {SITE_CONFIG.location}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
            Plain-language Service Terms & Conditions
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
            Ten concise clauses protecting your account ownership, payment milestones, and project
            clarity.
          </p>
        </div>

        {/* 10-Clause Accordion */}
        <div className="divide-y divide-slate-200 dark:divide-[#22346a] rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]">
          {CLAUSES.map((clause) => {
            const isOpen = openClause === clause.id;
            return (
              <div key={clause.id} className="px-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenClause(isOpen ? null : clause.id)}
                  className="w-full min-h-[52px] py-3.5 flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7] cursor-pointer"
                >
                  <span>{clause.title}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-[#0d7f7c] dark:text-[#2dd4bf]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pb-4 text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                    {clause.body}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Timestamped Acceptance Form */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
            Record Written Agreement Acceptance
          </h2>

          {receipt ? (
            <div className="rounded-xl border border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#f5f8fb] dark:bg-[#162550] p-5 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-bold text-[#0d7f7c] dark:text-[#2dd4bf]">
                <CheckCircle2 className="w-5 h-5" />
                <span>Agreement Acceptance Recorded</span>
              </div>
              <p>
                <strong>Accepted by:</strong> {receipt.typedName} ({receipt.businessName})
              </p>
              <p className="font-mono-tabular text-xs text-slate-600 dark:text-[#9aa5c0]">
                Record ID: {receipt.id} · Timestamp: {new Date(receipt.acceptedAt).toLocaleString('en-IN')}
              </p>
            </div>
          ) : (
            <form onSubmit={handleAccept} className="space-y-4">
              {error && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Business Name *</label>
                  <input
                    required
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Your shop or company"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Reference ID (Optional)</label>
                  <input
                    type="text"
                    value={leadId}
                    onChange={(e) => setLeadId(e.target.value)}
                    placeholder="e.g. TS-0001"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 text-xs sm:text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#0d7f7c]"
                />
                <span>
                  I have read the 10 service clauses above and confirm acceptance on behalf of my
                  business so TrieSolver can proceed upon advance confirmation.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Recording Acceptance…' : 'Confirm & Record Timestamp'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
