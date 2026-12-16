import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Check, ChevronDown, LayoutGrid, Table2 } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import faqData from '../data/faq.json';
import pricingData from '../data/pricing.json';
import { AppLink } from '../lib/router.tsx';

type EstimatorPlanId =
  | 'track_a_basic'
  | 'track_a_standard'
  | 'track_a_pro'
  | 'track_b_local_once'
  | 'track_b_local_monthly'
  | 'track_b_growth'
  | 'track_b_premium'
  | 'offline_only';

const ESTIMATOR_PLANS: Array<{
  id: EstimatorPlanId;
  label: string;
  setup: number;
  monthly: number;
  supportsMonths: boolean;
  defaultMonths: number;
  advanceRuleText: string;
  calcAdvance: (setup: number, monthly: number, offlineTotal: number) => number;
}> = [
  {
    id: 'track_a_basic',
    label: 'Track A: Basic (₹999 · 3 mo support)',
    setup: 999,
    monthly: 0,
    supportsMonths: false,
    defaultMonths: 0,
    advanceRuleText: '100% advance before kick-off',
    calcAdvance: (s, _m, o) => s + o,
  },
  {
    id: 'track_a_standard',
    label: 'Track A: Standard (₹1,999 · 6 mo support)',
    setup: 1999,
    monthly: 0,
    supportsMonths: false,
    defaultMonths: 0,
    advanceRuleText: '50% advance, 50% before handover',
    calcAdvance: (s, _m, o) => Math.round(s * 0.5) + o,
  },
  {
    id: 'track_a_pro',
    label: 'Track A: Pro (₹3,999 · 1 yr support)',
    setup: 3999,
    monthly: 0,
    supportsMonths: false,
    defaultMonths: 0,
    advanceRuleText: '40% advance, 30% draft, 30% handover',
    calcAdvance: (s, _m, o) => Math.round(s * 0.4) + o,
  },
  {
    id: 'track_b_local_once',
    label: 'Track B: Basic Local Presence (₹1,999 one-time)',
    setup: 1999,
    monthly: 0,
    supportsMonths: false,
    defaultMonths: 0,
    advanceRuleText: '100% setup advance',
    calcAdvance: (s, _m, o) => s + o,
  },
  {
    id: 'track_b_local_monthly',
    label: 'Track B: Basic Local Presence + ₹999/mo',
    setup: 1999,
    monthly: 999,
    supportsMonths: true,
    defaultMonths: 3,
    advanceRuleText: '100% setup + Month 1 advance',
    calcAdvance: (s, m, o) => s + m + o,
  },
  {
    id: 'track_b_growth',
    label: 'Track B: Growth (₹1,499 setup + ₹3,999/mo)',
    setup: 1499,
    monthly: 3999,
    supportsMonths: true,
    defaultMonths: 3,
    advanceRuleText: '100% setup + Month 1 advance',
    calcAdvance: (s, m, o) => s + m + o,
  },
  {
    id: 'track_b_premium',
    label: 'Track B: Premium (₹14,999 5-page site + ₹4,999/mo)',
    setup: 14999,
    monthly: 4999,
    supportsMonths: true,
    defaultMonths: 6,
    advanceRuleText: '50% setup + Month 1 advance',
    calcAdvance: (s, m, o) => Math.round(s * 0.5) + m + o,
  },
  {
    id: 'offline_only',
    label: 'Offline Branding Only (₹499/design)',
    setup: 0,
    monthly: 0,
    supportsMonths: false,
    defaultMonths: 0,
    advanceRuleText: '100% per-design advance',
    calcAdvance: (_s, _m, o) => o,
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function PricingPage() {
  const [trackAView, setTrackAView] = useState<'cards' | 'table'>('cards');
  const [planId, setPlanId] = useState<EstimatorPlanId>('track_a_standard');
  const [months, setMonths] = useState<number>(3);
  const [offlineDesigns, setOfflineDesigns] = useState<number>(0);
  const [applyGst, setApplyGst] = useState<boolean>(false);
  const [openTermIdx, setOpenTermIdx] = useState<number | null>(0);

  const selectedPlan = useMemo(
    () => ESTIMATOR_PLANS.find((p) => p.id === planId) ?? ESTIMATOR_PLANS[1],
    [planId],
  );

  const estimate = useMemo(() => {
    const offlineTotal = offlineDesigns * 499;
    const setupBase = selectedPlan.setup + offlineTotal;
    const monthlyBase = selectedPlan.monthly;
    const activeMonths = selectedPlan.supportsMonths ? months : 0;

    const firstMonthBase = setupBase + (activeMonths > 0 ? monthlyBase : 0);
    const twelveMonthBase = setupBase + monthlyBase * (selectedPlan.supportsMonths ? 12 : 0);
    const customSpanBase = setupBase + monthlyBase * activeMonths;
    const advanceBase = selectedPlan.calcAdvance(selectedPlan.setup, monthlyBase, offlineTotal);

    const gstFactor = applyGst ? 1 + SITE_CONFIG.gstRate : 1;

    return {
      setupTotal: Math.round(setupBase * gstFactor),
      monthlyTotal: Math.round(monthlyBase * gstFactor),
      firstMonthTotal: Math.round(firstMonthBase * gstFactor),
      twelveMonthTotal: Math.round(twelveMonthBase * gstFactor),
      selectedSpanTotal: Math.round(customSpanBase * gstFactor),
      advanceDue: Math.round(advanceBase * gstFactor),
      activeMonths,
    };
  }, [applyGst, months, offlineDesigns, selectedPlan]);

  const pricingFaqs = useMemo(
    () =>
      faqData.filter((f) =>
        ['faq-extra-costs', 'faq-payments', 'faq-revisions', 'faq-ownership'].includes(f.id),
      ),
    [],
  );

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430]">
      {/* Page Hero */}
      <section className="border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
            Transparent INR Pricing · {SITE_CONFIG.location}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7] max-w-3xl">
            Clear fees upfront, with zero hidden third-party markups
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-[#9aa5c0] max-w-2xl">
            Start with a one-time Track A setup or pick a Track B monthly growth plan. Third-party
            expenses (domain, hosting, ads, physical printing) are always separate at actuals.
          </p>
        </div>
      </section>

      {/* Track A Section with Cards / Full Comparison Table Toggle */}
      <section className="py-14 border-b border-slate-200 dark:border-[#22346a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                {pricingData.trackA.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                {pricingData.trackA.subtitle}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#0f1b3d] border border-slate-200 dark:border-[#22346a] self-start">
              <button
                type="button"
                onClick={() => setTrackAView('cards')}
                className={`min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  trackAView === 'cards'
                    ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                    : 'text-slate-600 dark:text-[#9aa5c0]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards View</span>
              </button>
              <button
                type="button"
                onClick={() => setTrackAView('table')}
                className={`min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  trackAView === 'table'
                    ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                    : 'text-slate-600 dark:text-[#9aa5c0]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Full Comparison Table</span>
              </button>
            </div>
          </div>

          {trackAView === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {pricingData.trackA.plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-xl border p-6 flex flex-col justify-between gap-6 bg-white dark:bg-[#0f1b3d] ${
                    plan.recommended
                      ? 'border-[#0d7f7c] dark:border-[#2dd4bf]'
                      : 'border-slate-200 dark:border-[#22346a]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#7480a8]">
                      <span>{plan.supportLabel}</span>
                      <span>{plan.splitLabel}</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                        {plan.name}
                      </h3>
                      <p className="font-mono-tabular text-3xl font-extrabold text-[#0d7f7c] dark:text-[#2dd4bf] mt-1">
                        {plan.priceDisplay}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#7480a8] mt-1">
                        {plan.paymentRule}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                      {plan.bestFor}
                    </p>
                    <ul className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-[#22346a]">
                      {plan.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-[#e6edf7]"
                        >
                          <Check className="w-4 h-4 shrink-0 text-[#0d7f7c] dark:text-[#2dd4bf] mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <AppLink
                    href={`/start?package=${encodeURIComponent(`${plan.name} (${plan.priceDisplay})`)}`}
                    className={`min-h-[44px] px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                      plan.recommended
                        ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                        : 'border border-slate-200 dark:border-[#22346a] text-[#0f1b3d] dark:text-[#e6edf7] hover:border-[#0d7f7c]'
                    }`}
                  >
                    <span>Select {plan.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </AppLink>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]">
                    <th className="sticky left-0 z-10 bg-[#f5f8fb] dark:bg-[#162550] py-3.5 px-4 font-semibold text-[#0f1b3d] dark:text-[#e6edf7] border-r border-slate-200 dark:border-[#22346a]">
                      Deliverable / Term
                    </th>
                    <th className="py-3.5 px-4 font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                      Basic (₹999)
                    </th>
                    <th className="py-3.5 px-4 font-bold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      Standard (₹1,999)
                    </th>
                    <th className="py-3.5 px-4 font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                      Pro (₹3,999)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#22346a]">
                  {pricingData.trackA.comparisonMatrix.map((row) => (
                    <tr
                      key={row.feature}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#162550]/60 transition-colors"
                    >
                      <td className="sticky left-0 z-10 bg-white dark:bg-[#0f1b3d] py-3 px-4 font-medium text-[#0f1b3d] dark:text-[#e6edf7] border-r border-slate-200 dark:border-[#22346a]">
                        {row.feature}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-[#9aa5c0] font-mono-tabular">
                        {row.basic}
                      </td>
                      <td className="py-3 px-4 text-[#0f1b3d] dark:text-[#e6edf7] font-medium font-mono-tabular">
                        {row.standard}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-[#9aa5c0] font-mono-tabular">
                        {row.pro}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Track B Section + Custom Quote */}
      <section className="py-14 border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
              {pricingData.trackB.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
              {pricingData.trackB.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {pricingData.trackB.plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-5 bg-[#f5f8fb] dark:bg-[#162550] ${
                  plan.recommended
                    ? 'border-[#0d7f7c] dark:border-[#2dd4bf]'
                    : 'border-slate-200 dark:border-[#22346a]'
                }`}
              >
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {plan.name}
                  </h3>
                  <div className="font-mono-tabular">
                    <p className="text-xl font-extrabold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      {plan.setupDisplay}
                    </p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-[#9aa5c0]">
                      {plan.monthlyDisplay}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[#9aa5c0]">{plan.bestFor}</p>
                  <ul className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-[#22346a]">
                    {plan.includes.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-[#e6edf7]"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0 text-[#0d7f7c] dark:text-[#2dd4bf] mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <AppLink
                  href={`/start?package=${encodeURIComponent(`${plan.name} (${plan.setupDisplay} ${plan.monthlyDisplay})`)}`}
                  className="min-h-[42px] px-4 rounded-lg border border-slate-300 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-xs font-semibold text-[#0f1b3d] dark:text-[#e6edf7] inline-flex items-center justify-center gap-1.5 hover:border-[#0d7f7c]"
                >
                  <span>Choose plan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </AppLink>
              </div>
            ))}
          </div>

          {/* Need Something More? Custom Quote Card */}
          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                Need something more? Custom Quote
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                Multi-branch clinics, full hotel websites with booking enquiries, on-site
                photography & video shoots, or seasonal campaign bundles—tell us your exact scope
                and we will prepare a written line-by-line quote.
              </p>
            </div>
            <AppLink
              href="/start?package=Custom%20Quote"
              className="min-h-[44px] px-5 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Request Custom Quote</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>
        </div>
      </section>

      {/* Interactive Price Estimator */}
      <section id="estimator" className="py-14 border-b border-slate-200 dark:border-[#22346a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              <Calculator className="w-4 h-4" />
              <span>Interactive Price Estimator</span>
            </div>
            <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
              Estimate setup, monthly cost, and advance due before you enquire
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Controls */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-6">
              <div className="space-y-2">
                <label
                  htmlFor="est-plan"
                  className="block text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7]"
                >
                  1. Base Package (Track A, Track B, or Offline)
                </label>
                <select
                  id="est-plan"
                  value={planId}
                  onChange={(e) => {
                    const nextId = e.target.value as EstimatorPlanId;
                    setPlanId(nextId);
                    const found = ESTIMATOR_PLANS.find((p) => p.id === nextId);
                    if (found && found.supportsMonths) setMonths(found.defaultMonths || 3);
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm text-[#0f1b3d] dark:text-[#e6edf7]"
                >
                  {ESTIMATOR_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPlan.supportsMonths && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <label
                      htmlFor="est-months"
                      className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7]"
                    >
                      2. Months of Monthly Management
                    </label>
                    <span className="font-mono-tabular font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      {months} {months === 1 ? 'month' : 'months'}
                    </span>
                  </div>
                  <input
                    id="est-months"
                    type="range"
                    min={1}
                    max={12}
                    value={months}
                    onChange={(e) => setMonths(Number(e.target.value))}
                    className="w-full accent-[#0d7f7c] dark:accent-[#2dd4bf]"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="est-offline"
                    className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7]"
                  >
                    {selectedPlan.supportsMonths ? '3.' : '2.'} Offline Print Designs (₹499 each)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                    {offlineDesigns} {offlineDesigns === 1 ? 'design' : 'designs'} (
                    {formatInr(offlineDesigns * 499)})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOfflineDesigns((v) => Math.max(0, v - 1))}
                    className="w-11 h-11 rounded-lg border border-slate-200 dark:border-[#22346a] font-bold text-lg cursor-pointer"
                    aria-label="Decrease offline designs"
                  >
                    −
                  </button>
                  <input
                    id="est-offline"
                    type="number"
                    min={0}
                    max={20}
                    value={offlineDesigns}
                    onChange={(e) =>
                      setOfflineDesigns(Math.max(0, Math.min(20, Number(e.target.value) || 0)))
                    }
                    className="w-24 min-h-[44px] px-3 text-center font-mono-tabular rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550]"
                  />
                  <button
                    type="button"
                    onClick={() => setOfflineDesigns((v) => Math.min(20, v + 1))}
                    className="w-11 h-11 rounded-lg border border-slate-200 dark:border-[#22346a] font-bold text-lg cursor-pointer"
                    aria-label="Increase offline designs"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-[#22346a] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Include 18% GST (if applicable)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#7480a8]">
                    Toggle on if GST billing applies to your invoice.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={applyGst}
                  onClick={() => setApplyGst((v) => !v)}
                  className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    applyGst
                      ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                      : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7]'
                  }`}
                >
                  {applyGst ? '18% GST Included' : 'GST Off'}
                </button>
              </div>
            </div>

            {/* Summary Output */}
            <div className="lg:col-span-5 rounded-xl border-2 border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d] p-6 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Estimated Investment
                </p>
                <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                  {selectedPlan.label}
                </h3>
              </div>

              <dl className="divide-y divide-slate-100 dark:divide-[#22346a] text-sm">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-[#9aa5c0]">Setup + Design Total</dt>
                  <dd className="font-mono-tabular font-semibold">
                    {formatInr(estimate.setupTotal)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-[#9aa5c0]">Monthly Total</dt>
                  <dd className="font-mono-tabular font-semibold">
                    {estimate.monthlyTotal > 0 ? `${formatInr(estimate.monthlyTotal)}/mo` : '₹0'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-[#9aa5c0]">First-Month Total</dt>
                  <dd className="font-mono-tabular font-semibold">
                    {formatInr(estimate.firstMonthTotal)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-[#9aa5c0]">12-Month Total</dt>
                  <dd className="font-mono-tabular font-semibold">
                    {formatInr(estimate.twelveMonthTotal)}
                  </dd>
                </div>
                <div className="py-3 flex justify-between items-baseline">
                  <dt className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    Advance Due at Kick-off
                  </dt>
                  <dd className="font-mono-tabular text-2xl font-extrabold text-[#0d7f7c] dark:text-[#2dd4bf]">
                    {formatInr(estimate.advanceDue)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-slate-500 dark:text-[#7480a8]">
                Rule: {selectedPlan.advanceRuleText}. Third-party domain/hosting/ads/print separate.
              </p>

              <AppLink
                href={`/start?package=${encodeURIComponent(selectedPlan.label)}&estimateTotal=${encodeURIComponent(formatInr(estimate.selectedSpanTotal))}&advanceDue=${encodeURIComponent(formatInr(estimate.advanceDue))}&offlineDesigns=${offlineDesigns}&months=${estimate.activeMonths}&gst=${applyGst ? '18%' : '0%'}`}
                className="w-full min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <span>Send me this quote</span>
                <ArrowRight className="w-4 h-4" />
              </AppLink>
            </div>
          </div>
        </div>
      </section>

      {/* Terms Accordion */}
      <section className="py-14 bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
              Pricing & Payment Terms Summary
            </h2>
            <AppLink
              href="/terms"
              className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline"
            >
              Read full 10-clause service agreement →
            </AppLink>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#22346a] rounded-xl border border-slate-200 dark:border-[#22346a]">
            {pricingFaqs.map((item, idx) => {
              const isOpen = openTermIdx === idx;
              return (
                <div key={item.id} className="px-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenTermIdx(isOpen ? null : idx)}
                    className="w-full min-h-[50px] py-3 flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7] cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#0d7f7c] dark:text-[#2dd4bf]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-sm text-slate-600 dark:text-[#9aa5c0]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
