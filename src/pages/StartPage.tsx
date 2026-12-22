import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Printer,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import { apiUrl } from '../lib/api.ts';
import servicesData from '../data/services.json';
import { AppLink, useRouter } from '../lib/router.tsx';
import { TrieSolverMark } from '../components/TrieSolverMark.tsx';

const STORAGE_KEY = 'triesolver-start-onboarding-v1';

const PACKAGE_OPTIONS = [
  'Basic (₹999)',
  'Standard (₹1,999)',
  'Pro (₹3,999)',
  'Basic Local Presence (₹1,999 + optional ₹999/mo)',
  'Growth (₹1,499 setup + ₹3,999/mo)',
  'Premium (₹14,999 5-page site + ₹4,999/mo)',
  'Offline Branding (From ₹499/design)',
  'Custom Quote',
];

const MATERIAL_ITEMS = [
  'Business Logo (PNG/SVG/PDF)',
  'Shopfront / Interior Photos',
  'Menu / Product / Service Rate List',
  'Existing Visiting Card or Brochure',
  'GST / Registration Certificate (if applicable)',
];

const ALLOWED_PRICES = new Set([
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

function containsStandaloneOtpOrPassword(text: string): boolean {
  if (!text) return false;
  if (/\b(password|passcode|pin|cvv|otp)\s*[:=\-]?\s*\S+/i.test(text)) return true;
  const tokens = text.match(/(?<![₹\d.])\b\d{4,8}\b(?![\d.])/g);
  if (!tokens) return false;
  return tokens.some((t) => !ALLOWED_PRICES.has(t));
}

interface OnboardingState {
  // Step A: Contact
  clientName: string;
  businessName: string;
  phoneWhatsapp: string;
  email: string;
  addressArea: string;
  preferredChannel: 'WhatsApp' | 'Phone Call' | 'Email';
  bestTimeToReach: string;
  // Step B: Business
  businessType: string;
  productsServices: string;
  targetCustomers: string;
  existingLinks: string;
  operatingHours: string;
  // Step C: Services Needed
  servicesSelected: string[];
  // Step D: Package & Goals
  preferredPackage: string;
  mainGoal: string;
  problemFirst: string;
  preferredStartDate: string;
  budget: string;
  competitors: string;
  // Step E: Materials
  materialsChecklist: string[];
  uploadedFiles: Array<{ name: string; url: string; size: number }>;
  // Step F: Consent
  consentAccuracy: boolean;
  consentTerms: boolean;
  typedSignature: string;
  signatureDate: string;
  // Honeypot
  website_hp: string;
}

const DEFAULT_STATE: OnboardingState = {
  clientName: '',
  businessName: '',
  phoneWhatsapp: '',
  email: '',
  addressArea: 'Silchar, Assam',
  preferredChannel: 'WhatsApp',
  bestTimeToReach: '11:00 AM – 6:00 PM IST',
  businessType: 'Restaurant',
  productsServices: '',
  targetCustomers: 'Local families, students & working professionals in Silchar',
  existingLinks: '',
  operatingHours: '10:00 AM – 9:00 PM',
  servicesSelected: ['Google Business Profile'],
  preferredPackage: 'Standard (₹1,999)',
  mainGoal: 'Get more local calls and walk-ins from Silchar customers',
  problemFirst: '',
  preferredStartDate: 'This week',
  budget: '',
  competitors: '',
  materialsChecklist: [],
  uploadedFiles: [],
  consentAccuracy: false,
  consentTerms: false,
  typedSignature: '',
  signatureDate: new Date().toISOString().split('T')[0],
  website_hp: '',
};

const STEP_LABELS = [
  { id: 'A', title: 'Contact' },
  { id: 'B', title: 'Business' },
  { id: 'C', title: 'Services' },
  { id: 'D', title: 'Package & Goals' },
  { id: 'E', title: 'Materials' },
  { id: 'F', title: 'Consent' },
];

export function StartPage() {
  const { search } = useRouter();
  const [step, setStep] = useState<number>(0);
  const [form, setForm] = useState<OnboardingState>(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_STATE;
  });

  const [stepError, setStepError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    refId: string;
    assignedFounder: string;
    createdAt: string;
  } | null>(null);

  const allServicesList = useMemo(
    () => [...servicesData.digital, ...servicesData.offline],
    [],
  );

  // Apply URL query pre-fill params
  useEffect(() => {
    const params = new URLSearchParams(search);
    const qBusiness = params.get('businessType');
    const qPackage = params.get('package');
    const qService = params.get('service');
    const qEstimate = params.get('estimateTotal');
    const qAdvance = params.get('advanceDue');
    const qGoal = params.get('goal');

    if (qBusiness || qPackage || qService || qEstimate || qGoal) {
      setForm((prev) => {
        const nextServices = qService
          ? Array.from(new Set([...prev.servicesSelected, qService]))
          : prev.servicesSelected;
        const matchedPackage = qPackage
          ? (PACKAGE_OPTIONS.find((p) =>
              p.toLowerCase().includes(qPackage.toLowerCase().split('(')[0].trim()),
            ) ?? qPackage)
          : prev.preferredPackage;

        return {
          ...prev,
          businessType: qBusiness || prev.businessType,
          preferredPackage: matchedPackage,
          servicesSelected: nextServices,
          budget: qEstimate
            ? `${qEstimate} estimated (${qAdvance ? `advance ${qAdvance}` : 'per plan'})`
            : prev.budget,
          mainGoal: qGoal
            ? `Goal focus: ${qGoal.replace('_', ' ')}`
            : prev.mainGoal,
        };
      });
    }
  }, [search]);

  // Autosave to sessionStorage
  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore
    }
  }, [form]);

  function updateField<K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStepError(null);
  }

  function toggleArrayItem(key: 'servicesSelected' | 'materialsChecklist', item: string) {
    setForm((prev) => {
      const list = prev[key];
      const exists = list.includes(item);
      return {
        ...prev,
        [key]: exists ? list.filter((i) => i !== item) : [...list, item],
      };
    });
    setStepError(null);
  }

  function validateStep(idx: number): string | null {
    if (idx === 0) {
      if (form.clientName.trim().length < 2) return 'Please enter your full name.';
      if (form.businessName.trim().length < 2) return 'Please enter your business name.';
      if (form.phoneWhatsapp.trim().length < 7) return 'Please enter a valid mobile or WhatsApp number.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
        return 'Please enter a valid email address.';
      if (form.addressArea.trim().length < 2) return 'Please enter your address or Silchar area.';
    }
    if (idx === 1) {
      if (!form.businessType) return 'Please choose your business type.';
      if (containsStandaloneOtpOrPassword(form.productsServices + ' ' + form.targetCustomers)) {
        return 'Security check: Do not enter passwords, PINs, or 4-to-8 digit OTP numbers here.';
      }
    }
    if (idx === 2) {
      if (form.servicesSelected.length === 0) return 'Select at least one service you need.';
    }
    if (idx === 3) {
      if (!form.preferredPackage) return 'Select a preferred package or Custom Quote.';
      if (form.mainGoal.trim().length < 2) return 'Please enter your main goal.';
      if (form.problemFirst.trim().length < 2)
        return 'Please tell us which problem you want solved first.';
      if (
        containsStandaloneOtpOrPassword(
          `${form.mainGoal} ${form.problemFirst} ${form.competitors}`,
        )
      ) {
        return 'Security check: Remove any passwords, PINs, or standalone 4-to-8 digit OTP-like numbers.';
      }
    }
    if (idx === 5) {
      if (!form.consentAccuracy || !form.consentTerms) {
        return 'Please confirm both consent checkboxes before submitting.';
      }
      if (form.typedSignature.trim().length < 2) {
        return 'Please type your full name as electronic confirmation.';
      }
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStep((s) => Math.min(STEP_LABELS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const resp = await fetch(apiUrl('/api/upload'), { method: 'POST', body: fd });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Upload failed.');
      updateField('uploadedFiles', [...form.uploadedFiles, ...json.files]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validateStep(5);
    if (err) {
      setStepError(err);
      return;
    }

    setSubmitting(true);
    setStepError(null);
    try {
      const resp = await fetch(apiUrl('/api/enquiry'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          fileUrls: form.uploadedFiles.map((f) => f.url),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || 'Could not submit enquiry.');
      }
      setSubmitResult({
        refId: json.refId,
        assignedFounder: json.assignedFounder,
        createdAt: json.leadData?.createdAt ?? new Date().toISOString(),
      });
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  // POST-SUBMIT VIEW + PRINTABLE PROPOSAL PREVIEW
  if (submitResult) {
    return (
      <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          {/* Confirmation Header */}
          <div className="no-print rounded-xl border border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <TrieSolverMark className="w-12 h-12 shrink-0" animated />
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Enquiry Logged · Confirmation Sent
                </p>
                <h1 className="text-2xl font-extrabold text-[#0f1b3d] dark:text-[#e6edf7]">
                  Reference ID: <span className="font-mono-tabular">{submitResult.refId}</span>
                </h1>
                <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                  Routed to <strong>{submitResult.assignedFounder}</strong>. A confirmation email
                  has been queued to <strong>{form.email}</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF Proposal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmitResult(null);
                  setForm(DEFAULT_STATE);
                  setStep(0);
                }}
                className="min-h-[44px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-medium text-[#0f1b3d] dark:text-[#e6edf7] cursor-pointer"
              >
                New enquiry
              </button>
            </div>
          </div>

          {/* On-Page Client Service Proposal Preview (Printable) */}
          <article className="print-proposal-sheet rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] overflow-hidden shadow-sm">
            <div className="print-proposal-header bg-[#0f1b3d] text-[#e6edf7] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#2dd4bf]">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#2dd4bf]">
                  Client Service Proposal Preview
                </p>
                <h2 className="text-2xl font-bold">
                  Trie<span className="text-[#2dd4bf]">Solver</span> × {form.businessName}
                </h2>
                <p className="text-xs text-[#9aa5c0]">
                  {SITE_CONFIG.location} · {SITE_CONFIG.email}
                </p>
              </div>
              <div className="text-left sm:text-right font-mono-tabular text-xs space-y-1">
                <p className="text-sm font-bold text-[#2dd4bf]">Ref: {submitResult.refId}</p>
                <p>Date: {new Date(submitResult.createdAt).toLocaleDateString('en-IN')}</p>
                <p>Assigned Lead: {submitResult.assignedFounder}</p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6 text-sm text-[#0f1b3d] dark:text-[#e6edf7]">
              {/* Client Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200 dark:border-[#22346a]">
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#7480a8]">Prepared For</p>
                  <p className="font-bold">{form.clientName}</p>
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                    {form.businessName} ({form.businessType})
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">{form.addressArea}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#7480a8]">Contact Details</p>
                  <p className="font-mono-tabular text-xs">{form.phoneWhatsapp}</p>
                  <p className="text-xs">{form.email}</p>
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                    Preferred: {form.preferredChannel} ({form.bestTimeToReach})
                  </p>
                </div>
              </div>

              {/* Scope */}
              <div className="space-y-2 pb-5 border-b border-slate-200 dark:border-[#22346a]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0d7f7c] dark:text-[#2dd4bf] print-accent-teal">
                  1. Requested Scope & Focus
                </h3>
                <p>
                  <strong>Selected Package:</strong> {form.preferredPackage}
                </p>
                <p>
                  <strong>Services Selected:</strong> {form.servicesSelected.join(' · ')}
                </p>
                <p>
                  <strong>Primary Goal:</strong> {form.mainGoal}
                </p>
                <p>
                  <strong>First Priority:</strong> {form.problemFirst}
                </p>
              </div>

              {/* Investment & Payment Terms */}
              <div className="space-y-2 pb-5 border-b border-slate-200 dark:border-[#22346a]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0d7f7c] dark:text-[#2dd4bf] print-accent-teal">
                  2. Investment & Payment Terms
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                  {form.budget
                    ? `Estimator / Budget Note: ${form.budget}.`
                    : 'Exact fee and milestone schedule confirmed in final written proposal.'}
                </p>
                <ul className="list-disc pl-5 text-xs space-y-1 text-slate-600 dark:text-[#9aa5c0]">
                  <li>
                    Track A milestones: Basic (100% advance), Standard (50% advance / 50%
                    pre-handover), Pro (40% advance / 30% draft / 30% handover).
                  </li>
                  <li>
                    Third-party costs (domain registration, hosting, ad budgets, and physical
                    printing) are billed separately at actuals.
                  </li>
                  <li>
                    Client retains 100% ownership of Google Business Profile, domains, and final
                    source/print files.
                  </li>
                </ul>
              </div>

              {/* Leadership & Acceptance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="space-y-1.5 text-xs">
                  <p className="font-bold">TrieSolver Leadership Team</p>
                  {SITE_CONFIG.leadership.map((f) => (
                    <p key={f.id} className="text-slate-600 dark:text-[#9aa5c0]">
                      {f.name} — {f.role}
                    </p>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-[#22346a] p-4 text-xs space-y-1">
                  <p className="font-bold">Client Onboarding Confirmation</p>
                  <p>Signed by: {form.typedSignature}</p>
                  <p>Date: {form.signatureDate}</p>
                  <p className="text-slate-500 dark:text-[#7480a8]">
                    Formal project start begins after written proposal approval & advance receipt.
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
            6-Step Client Onboarding · Autosaved Locally
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
            Tell us about your business
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
            Complete these six short steps to get a clear reference ID and an instant printable
            proposal preview.
          </p>
        </div>

        {/* Security Banner */}
        <div
          role="note"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#0f1b3d] dark:text-[#e6edf7]"
        >
          <ShieldAlert className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <p>
            <strong>Security notice:</strong> Do not write passwords or one-time codes here. We
            will ask you to share access securely only when needed.
          </p>
        </div>

        {/* Top Progress Path */}
        <nav aria-label="Onboarding steps" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {STEP_LABELS.map((item, idx) => {
            const isCurrent = idx === step;
            const isDone = idx < step;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (idx <= step) setStep(idx);
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d]'
                    : isDone
                      ? 'border-[#0d7f7c]/40 dark:border-[#2dd4bf]/40 bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/10'
                      : 'border-slate-200 dark:border-[#22346a] bg-white/60 dark:bg-[#0f1b3d]/50 opacity-70'
                }`}
              >
                <span className="block font-mono-tabular text-[11px] font-bold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Step {item.id}
                </span>
                <span className="block text-xs font-semibold truncate text-[#0f1b3d] dark:text-[#e6edf7]">
                  {item.title}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8 space-y-6"
        >
          {/* Honeypot field hidden from screen readers and human users */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={form.website_hp}
            onChange={(e) => updateField('website_hp', e.target.value)}
            className="hidden"
          />

          {stepError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{stepError}</span>
            </div>
          )}

          {/* STEP A: Contact */}
          {step === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <h2 className="text-lg font-bold">Step A: Contact Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.clientName}
                    onChange={(e) => updateField('clientName', e.target.value)}
                    placeholder="e.g. Rahul Das"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Business Name *</label>
                  <input
                    required
                    type="text"
                    value={form.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    placeholder="e.g. Barak Brew Cafe"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Mobile / WhatsApp Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.phoneWhatsapp}
                    onChange={(e) => updateField('phoneWhatsapp', e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm font-mono-tabular"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="owner@business.com"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">Address / Service Area *</label>
                  <input
                    required
                    type="text"
                    value={form.addressArea}
                    onChange={(e) => updateField('addressArea', e.target.value)}
                    placeholder="e.g. Club Road, Silchar, Assam"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Preferred Channel</label>
                  <select
                    value={form.preferredChannel}
                    onChange={(e) =>
                      updateField(
                        'preferredChannel',
                        e.target.value as OnboardingState['preferredChannel'],
                      )
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Phone Call">Phone Call</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Best Time to Reach</label>
                  <input
                    type="text"
                    value={form.bestTimeToReach}
                    onChange={(e) => updateField('bestTimeToReach', e.target.value)}
                    placeholder="e.g. 2 PM – 5 PM"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP B: Business */}
          {step === 1 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <h2 className="text-lg font-bold">Step B: Business Snapshot</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Business Type *</label>
                  <select
                    value={form.businessType}
                    onChange={(e) => updateField('businessType', e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  >
                    {SITE_CONFIG.businessSegments.map((seg) => (
                      <option key={seg} value={seg}>
                        {seg}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Operating Hours</label>
                  <input
                    type="text"
                    value={form.operatingHours}
                    onChange={(e) => updateField('operatingHours', e.target.value)}
                    placeholder="e.g. Mon–Sun 9 AM – 9 PM"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">Main Products or Services</label>
                  <textarea
                    rows={2}
                    value={form.productsServices}
                    onChange={(e) => updateField('productsServices', e.target.value)}
                    placeholder="Briefly list what you sell or offer..."
                    className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">Target Customers</label>
                  <input
                    type="text"
                    value={form.targetCustomers}
                    onChange={(e) => updateField('targetCustomers', e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">
                    Existing Website, Instagram, Facebook or Google Maps Links
                  </label>
                  <input
                    type="text"
                    value={form.existingLinks}
                    onChange={(e) => updateField('existingLinks', e.target.value)}
                    placeholder="Paste URLs if you already have any (optional)"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP C: Services Needed */}
          {step === 2 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <h2 className="text-lg font-bold">Step C: Services Needed *</h2>
              <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">
                Select all digital and offline services you want us to include in your proposal.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {allServicesList.map((svc) => {
                  const checked = form.servicesSelected.includes(svc.name);
                  return (
                    <label
                      key={svc.id}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-lg border flex items-center gap-3 text-xs font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/15'
                          : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleArrayItem('servicesSelected', svc.name)}
                        className="w-4 h-4 accent-[#0d7f7c] dark:accent-[#2dd4bf]"
                      />
                      <span className="flex-1">{svc.name}</span>
                      <span className="text-[11px] text-slate-500 dark:text-[#7480a8] capitalize">
                        {svc.category}
                      </span>
                    </label>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP D: Package & Goals */}
          {step === 3 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <h2 className="text-lg font-bold">Step D: Package & Goals</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">Preferred Package *</label>
                  <select
                    value={form.preferredPackage}
                    onChange={(e) => updateField('preferredPackage', e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  >
                    {PACKAGE_OPTIONS.map((pkg) => (
                      <option key={pkg} value={pkg}>
                        {pkg}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">Main Goal *</label>
                  <input
                    required
                    type="text"
                    value={form.mainGoal}
                    onChange={(e) => updateField('mainGoal', e.target.value)}
                    placeholder="e.g. Rank accurately on Google Maps and launch a menu site"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">
                    Which problem should we solve first? *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.problemFirst}
                    onChange={(e) => updateField('problemFirst', e.target.value)}
                    placeholder="Describe the immediate bottleneck (e.g. customers cannot find our correct location or menu prices)..."
                    className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Preferred Start Date</label>
                  <input
                    type="text"
                    value={form.preferredStartDate}
                    onChange={(e) => updateField('preferredStartDate', e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Optional Budget Note</label>
                  <input
                    type="text"
                    value={form.budget}
                    onChange={(e) => updateField('budget', e.target.value)}
                    placeholder="e.g. Around ₹2,000 – ₹4,000"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold">
                    Local Competitors or Reference Brands (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.competitors}
                    onChange={(e) => updateField('competitors', e.target.value)}
                    placeholder="Any Silchar or regional brands whose style you appreciate"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP E: Materials & File Upload */}
          {step === 4 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              <h2 className="text-lg font-bold">Step E: Existing Materials & Uploads</h2>
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-[#9aa5c0]">
                  Tick what you already have ready (optional):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MATERIAL_ITEMS.map((item) => {
                    const checked = form.materialsChecklist.includes(item);
                    return (
                      <label
                        key={item}
                        className="min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] flex items-center gap-2.5 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem('materialsChecklist', item)}
                          className="w-4 h-4 accent-[#0d7f7c]"
                        />
                        <span>{item}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Upload Logos, Menu PDFs, or Shop Photos (PNG, JPG, WebP, SVG, PDF · max 10MB each)
                </label>
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-6 text-center cursor-pointer hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf] transition-colors">
                  <Upload className="w-6 h-6 text-[#0d7f7c] dark:text-[#2dd4bf] mb-2" />
                  <span className="text-sm font-semibold">
                    {uploading ? 'Uploading files…' : 'Click to choose files'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-[#7480a8] mt-1">
                    Up to 6 files, 10MB max per file
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.webp,.svg,.pdf"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                {uploadError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{uploadError}</p>
                )}

                {form.uploadedFiles.length > 0 && (
                  <ul className="space-y-2 pt-2">
                    {form.uploadedFiles.map((file, idx) => (
                      <li
                        key={file.url + idx}
                        className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <FileText className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf] shrink-0" />
                          <span className="truncate font-medium">{file.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'uploadedFiles',
                              form.uploadedFiles.filter((_, i) => i !== idx),
                            )
                          }
                          aria-label={`Remove ${file.name}`}
                          className="p-1 text-slate-500 hover:text-rose-500 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP F: Consent */}
          {step === 5 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              <h2 className="text-lg font-bold">Step F: Review & Consent</h2>

              <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-4 text-xs space-y-1.5">
                <p>
                  <strong>Client:</strong> {form.clientName} · {form.businessName} (
                  {form.businessType})
                </p>
                <p>
                  <strong>Package:</strong> {form.preferredPackage}
                </p>
                <p>
                  <strong>Services:</strong> {form.servicesSelected.join(', ')}
                </p>
              </div>

              <div className="space-y-3">
                <label className="flex items-start gap-3 text-xs sm:text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentAccuracy}
                    onChange={(e) => updateField('consentAccuracy', e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#0d7f7c]"
                  />
                  <span>
                    I confirm the business details shared above are accurate and authorize
                    TrieSolver to contact me via {form.preferredChannel} or email with a written
                    proposal.
                  </span>
                </label>

                <label className="flex items-start gap-3 text-xs sm:text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentTerms}
                    onChange={(e) => updateField('consentTerms', e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#0d7f7c]"
                  />
                  <span>
                    I understand third-party costs (domain, hosting, ads, printing) are separate at
                    actuals, and I have reviewed the{' '}
                    <AppLink
                      href="/terms"
                      className="text-[#0d7f7c] dark:text-[#2dd4bf] underline font-semibold"
                    >
                      Service Agreement summary
                    </AppLink>
                    .
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Typed Full Name (Signature) *</label>
                  <input
                    required
                    type="text"
                    value={form.typedSignature}
                    onChange={(e) => updateField('typedSignature', e.target.value)}
                    placeholder={form.clientName || 'Your full name'}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Date</label>
                  <input
                    type="date"
                    value={form.signatureDate}
                    onChange={(e) => updateField('signatureDate', e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm font-mono-tabular"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Step Navigation Controls */}
          <div className="pt-5 border-t border-slate-200 dark:border-[#22346a] flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                setStepError(null);
                setStep((s) => Math.max(0, s - 1));
              }}
              className="min-h-[44px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {step < STEP_LABELS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Next step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{submitting ? 'Submitting Enquiry…' : 'Submit & Generate Proposal'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
