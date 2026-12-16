import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, User, Users } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import { AppLink } from '../lib/router.tsx';

interface WorkflowStage {
  stage: number;
  title: string;
  summary: string;
  triesolverRole: string;
  clientRole: string;
  documentUsed: string;
  registerStatus: 'Not Started' | 'In Progress' | 'Awaiting Client' | 'Completed' | 'On Hold' | 'Cancelled';
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    stage: 1,
    title: 'Enquiry',
    summary: 'You submit your business basics, goals, and optional materials through our 6-step onboarding form.',
    triesolverRole: 'Logs reference ID (TS-XXXX), routes to the right founder, and sends Email #1 confirmation.',
    clientRole: 'Shares accurate business contacts and problem summary without any passwords or OTPs.',
    documentUsed: 'Client Onboarding Form (/start)',
    registerStatus: 'Not Started',
  },
  {
    stage: 2,
    title: 'Discover',
    summary: 'Short call or WhatsApp review during business hours to check your existing Google Map pin, social pages, or print needs.',
    triesolverRole: 'Audits your current digital & offline footprint and clarifies missing scope details.',
    clientRole: 'Confirms shop timings, service priorities, and target areas in Silchar.',
    documentUsed: 'Discovery Notes',
    registerStatus: 'In Progress',
  },
  {
    stage: 3,
    title: 'Plan & Proposal',
    summary: 'Written scope listing exact deliverables, exclusions, third-party actuals, and milestone dates.',
    triesolverRole: 'Prepares your tailored Service Proposal with fixed fee breakdown and validity window.',
    clientRole: 'Reviews deliverables and requests any scope adjustment before signing.',
    documentUsed: 'Client Service Proposal (Email #3)',
    registerStatus: 'Awaiting Client',
  },
  {
    stage: 4,
    title: 'Agreement & Payment',
    summary: 'Work begins only once terms are accepted, advance payment is settled, and written confirmation is received.',
    triesolverRole: 'Issues Terms link, records acceptance timestamp, and confirms advance receipt (Email #4 & #5).',
    clientRole: 'Accepts Service Terms (/terms) and transfers agreed advance milestone.',
    documentUsed: 'Service Agreement & Advance Receipt',
    registerStatus: 'Awaiting Client',
  },
  {
    stage: 5,
    title: 'Kick-off & Materials',
    summary: 'Collecting logos, price lists, store photos, and setting up manager access safely.',
    triesolverRole: 'Sends Kick-off Checklist (Email #6) and guides secure manager invitations.',
    clientRole: 'Uploads logos, menus, real photos, and accepts Google/domain manager invites.',
    documentUsed: 'Kick-Off Materials Checklist',
    registerStatus: 'In Progress',
  },
  {
    stage: 6,
    title: 'Create & Review',
    summary: 'Building your website, Google Business Profile, or print artwork and sharing drafts for one consolidated review.',
    triesolverRole: 'Builds drafts, shares preview links/proofs (Email #7), and applies consolidated revisions.',
    clientRole: 'Reviews all copy, prices, phone numbers, and replies in one consolidated message by the review date.',
    documentUsed: 'Draft Preview & Consolidated Feedback',
    registerStatus: 'In Progress',
  },
  {
    stage: 7,
    title: 'Handover',
    summary: 'Final milestone settlement followed by full delivery of live links, source/print files, and account ownership.',
    triesolverRole: 'Completes final checks, delivers print-ready PDFs & credentials checklist, and starts support (Email #9).',
    clientRole: 'Settles final milestone (if split) and verifies ownership of all business accounts.',
    documentUsed: 'Handover Note & Support Window Start',
    registerStatus: 'Completed',
  },
  {
    stage: 8,
    title: 'Support & Improve',
    summary: 'Business-hours WhatsApp/email help, scheduled presence check-ins, and minor text/timing corrections.',
    triesolverRole: 'Runs scheduled check-ins (Email #10), processes covered minor corrections, and notifies 14 days prior to end (Email #11).',
    clientRole: 'Shares updated seasonal hours/offers and encourages genuine customer reviews.',
    documentUsed: 'Check-In Log & Renewal Option',
    registerStatus: 'Completed',
  },
];

const MILESTONE_ROWS = [
  {
    milestone: '01. Proposal Review & Scope Lock',
    deliverable: 'Written scope & fee breakdown delivered',
    paymentDue: '₹0 (Review stage)',
    targetDate: 'Confirmed after advance payment',
  },
  {
    milestone: '02. Kick-Off & Materials Collection',
    deliverable: 'Agreement accepted + materials checklist active',
    paymentDue: 'Advance per plan (100% / 50% / 40%)',
    targetDate: 'Confirmed after advance payment',
  },
  {
    milestone: '03. First Draft & Consolidated Review',
    deliverable: 'Live staging link / print proof shared',
    paymentDue: '30% draft milestone (Pro only)',
    targetDate: 'Confirmed after advance payment',
  },
  {
    milestone: '04. Final Revisions & Handover',
    deliverable: 'Final files, live site/profile & ownership check',
    paymentDue: 'Remaining balance before handover',
    targetDate: 'Confirmed after advance payment',
  },
  {
    milestone: '05. Post-Handover Support Window',
    deliverable: 'Scheduled check-ins + minor corrections (3–12 mo)',
    paymentDue: 'Included in package',
    targetDate: 'Confirmed after advance payment',
  },
];

export function HowWeWorkPage() {
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const current = WORKFLOW_STAGES.find((s) => s.stage === selectedStage) ?? WORKFLOW_STAGES[0];

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430]">
      <section className="border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
            8-Stage Delivery Path · {SITE_CONFIG.location}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7] max-w-3xl">
            How every TrieSolver project moves from enquiry to handover
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-[#9aa5c0] max-w-2xl">
            Click any stage along the path below to inspect who does what, which document is used,
            and how your project status appears in our Sales Register.
          </p>
        </div>
      </section>

      {/* Interactive 8-Stage Vertical Teal Path */}
      <section className="py-14 border-b border-slate-200 dark:border-[#22346a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Vertical Node List */}
          <div className="lg:col-span-5 relative space-y-2">
            <div
              className="absolute left-[23px] top-6 bottom-6 w-0.5 bg-[#0d7f7c]/30 dark:bg-[#2dd4bf]/30"
              aria-hidden="true"
            />
            {WORKFLOW_STAGES.map((stage) => {
              const isSelected = stage.stage === selectedStage;
              return (
                <button
                  key={stage.stage}
                  type="button"
                  onClick={() => setSelectedStage(stage.stage)}
                  className={`relative z-10 w-full text-left p-3 rounded-xl border flex items-center gap-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d]'
                      : 'border-transparent hover:bg-white/70 dark:hover:bg-[#0f1b3d]/60'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                        : 'bg-slate-200 dark:bg-[#162550] text-slate-700 dark:text-[#9aa5c0]'
                    }`}
                  >
                    {stage.stage}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#0f1b3d] dark:text-[#e6edf7] truncate">
                      {stage.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#7480a8] truncate">
                      Register status: {stage.registerStatus}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Stage Detail Card */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-[#22346a]">
              <div>
                <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Stage {current.stage} of 8
                </p>
                <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7] mt-0.5">
                  {current.title}
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-[#9aa5c0]">
                Sales Register: <strong className="text-[#0f1b3d] dark:text-[#e6edf7]">{current.registerStatus}</strong>
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
              {current.summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  <Users className="w-4 h-4" />
                  <span>TrieSolver’s Role</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-[#e6edf7]">
                  {current.triesolverRole}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                  <User className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                  <span>Client’s Role</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-[#e6edf7]">
                  {current.clientRole}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-[#22346a]">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-[#9aa5c0]">
                <FileText className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                <span>
                  Document used: <strong className="text-[#0f1b3d] dark:text-[#e6edf7]">{current.documentUsed}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedStage <= 1}
                  onClick={() => setSelectedStage((s) => Math.max(1, s - 1))}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={selectedStage >= 8}
                  onClick={() => setSelectedStage((s) => Math.min(8, s + 1))}
                  className="min-h-[40px] px-3 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next stage
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Row Milestone Table */}
      <section className="py-14 bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                Standard Project Milestone Schedule
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                Calendar dates are locked in writing once your agreement and advance payment are
                confirmed.
              </p>
            </div>
            <AppLink
              href="/start"
              className="min-h-[44px] px-5 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap self-start"
            >
              <span>Begin Stage 1 (Enquiry)</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[640px]">
              <thead>
                <tr className="bg-[#f5f8fb] dark:bg-[#162550] border-b border-slate-200 dark:border-[#22346a]">
                  <th className="py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Milestone
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Key Deliverable
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Payment Trigger
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Target Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#22346a]">
                {MILESTONE_ROWS.map((row) => (
                  <tr key={row.milestone}>
                    <td className="py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                      {row.milestone}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-[#9aa5c0]">
                      {row.deliverable}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-slate-700 dark:text-[#e6edf7]">
                      {row.paymentDue}
                    </td>
                    <td className="py-3.5 px-4 text-[#0d7f7c] dark:text-[#2dd4bf] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{row.targetDate}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
