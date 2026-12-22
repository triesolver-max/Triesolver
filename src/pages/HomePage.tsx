import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Layers,
  MapPin,
  MessageCircle,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { SITE_CONFIG, type BusinessSegment } from '../config/site.ts';
import { apiUrl } from '../lib/api.ts';
import faqData from '../data/faq.json';
import pricingData from '../data/pricing.json';
import servicesData from '../data/services.json';
import { AppLink } from '../lib/router.tsx';
import { TrieSolverMark } from '../components/TrieSolverMark.tsx';

type ServiceItem = (typeof servicesData.digital)[number] | (typeof servicesData.offline)[number];

type HeroNodeFilter = 'all' | 'online' | 'local' | 'offline';
type GoalOption = 'maps' | 'website' | 'branding' | 'full_growth';
type BudgetOption = 'under_2k' | '2k_to_4k' | 'monthly' | 'custom';

interface DecisionPreview {
  recommendedTrack: { trackId: string; confidence: number };
  founderRouting: { founder: string; confidence: number };
  briefReadiness: { score: number; normalized: number; levelLabel: string };
  containsSensitiveCredentials: { flagged: boolean };
}

const PLAN_LABELS: Record<string, string> = {
  track_a_basic: 'Basic (₹999)',
  track_a_standard: 'Standard (₹1,999)',
  track_a_pro: 'Pro (₹3,999)',
  track_b_local: 'Basic Local Presence (₹1,999 + optional ₹999/mo)',
  track_b_growth: 'Growth (₹1,499 + ₹3,999/mo)',
  track_b_premium: 'Premium (₹14,999 + ₹4,999/mo)',
  offline_branding: 'Offline Branding (From ₹499/design)',
  custom_quote: 'Custom Quote',
};

export function HomePage() {
  // Interactive Hero node filter synced with Services Grid
  const [heroHighlight, setHeroHighlight] = useState<HeroNodeFilter>('all');

  // Interactive Path Selector state
  const [selectedSegment, setSelectedSegment] = useState<BusinessSegment>('Restaurant');
  const [selectedGoal, setSelectedGoal] = useState<GoalOption>('maps');
  const [selectedBudget, setSelectedBudget] = useState<BudgetOption>('under_2k');

  // Live Gemini Decision 1 Quick Fit Check inside Path Selector
  const [briefNote, setBriefNote] = useState('');
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<DecisionPreview | null>(null);

  // Slide-out Service Detail Drawer
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);

  // FAQ Accordion
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqData[0]?.id ?? null);

  const allServices: ServiceItem[] = useMemo(
    () => [...servicesData.digital, ...servicesData.offline],
    [],
  );

  const filteredServices = useMemo(() => {
    if (heroHighlight === 'all') return allServices;
    if (heroHighlight === 'offline') return servicesData.offline;
    if (heroHighlight === 'local') {
      return allServices.filter((s) => ['gbp', 'local-seo', 'signboards'].includes(s.id));
    }
    return servicesData.digital;
  }, [allServices, heroHighlight]);

  const recommendedPlan = useMemo(() => {
    if (selectedBudget === 'custom') {
      return {
        id: 'custom_quote',
        name: 'Custom Quote',
        priceLine: 'Scoped around your exact deliverables',
        reason: `Tailored for ${selectedSegment} businesses needing on-site shoots, multi-branch setups, or combined campaigns.`,
        founder: 'Sharuk Hasan',
      };
    }
    if (selectedBudget === 'monthly') {
      if (selectedGoal === 'website' || selectedGoal === 'full_growth') {
        return {
          id: 'track_b_premium',
          name: 'Premium (Track B)',
          priceLine: '₹14,999 (5-page website) + ₹4,999/mo',
          reason: `Built for ${selectedSegment} teams ready for a full 5-page website plus 12 monthly creatives and ongoing search upkeep.`,
          founder: 'Team (Sharuk, Deep & Fahim)',
        };
      }
      return {
        id: 'track_b_growth',
        name: 'Growth (Track B)',
        priceLine: '₹1,499 setup + ₹3,999/mo',
        reason: `Steady monthly social content and Google profile updates tailored for a Silchar ${selectedSegment}.`,
        founder: 'Fahim & Deep',
      };
    }
    if (selectedBudget === '2k_to_4k' || selectedGoal === 'full_growth') {
      return {
        id: 'track_a_pro',
        name: 'Pro (Track A)',
        priceLine: '₹3,999 one-time · 1 year support',
        reason: `Covers Google Business Profile, local SEO, a multi-section website, and 4 offline/brand designs for your ${selectedSegment}.`,
        founder: 'Team (Deep & Fahim)',
      };
    }
    if (selectedGoal === 'branding') {
      return {
        id: 'offline_branding',
        name: 'Offline Branding',
        priceLine: 'From ₹499/design (print separate)',
        reason: `Press-ready flex banners, menus, flyers, or visiting cards designed cleanly for your ${selectedSegment}.`,
        founder: 'Fahim',
      };
    }
    if (selectedGoal === 'website') {
      return {
        id: 'track_a_standard',
        name: 'Standard (Track A)',
        priceLine: '₹1,999 one-time · 6 months support',
        reason: `Includes Google Business Profile, a 1-page mobile website, and 2 custom designs with a 50/50 split.`,
        founder: 'Deep',
      };
    }
    return {
      id: 'track_a_basic',
      name: 'Basic (Track A)',
      priceLine: '₹999 one-time · 3 months support',
      reason: `Clean Google Business Profile setup, accurate Silchar map pin, and 1 starter graphic for your ${selectedSegment}.`,
      founder: 'Deep',
    };
  }, [selectedBudget, selectedGoal, selectedSegment]);

  function handleSegmentChipClick(segment: BusinessSegment) {
    setSelectedSegment(segment);
    const el = document.getElementById('path-selector');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function runGeminiQuickCheck() {
    setTriageError(null);
    setTriageLoading(true);
    try {
      const resp = await fetch(apiUrl('/api/triage-brief'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessType: selectedSegment,
          mainGoal: selectedGoal,
          budget: selectedBudget,
          freeTextSummary: briefNote.trim(),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || 'Could not evaluate brief right now.');
      }
      setTriageResult(json.decision);
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Brief fit check failed.');
      setTriageResult(null);
    } finally {
      setTriageLoading(false);
    }
  }

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-[#0d7f7c] dark:text-[#2dd4bf]">
                {SITE_CONFIG.descriptor} · {SITE_CONFIG.serviceCoverage}
              </p>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#0f1b3d] dark:text-[#e6edf7]">
                {SITE_CONFIG.siteTagline}
              </h1>

              <p className="font-serif-quote italic text-lg text-slate-600 dark:text-[#9aa5c0] max-w-xl">
                Practical websites, Google Maps presence, social media, and print-ready branding —
                supporting local businesses and Pan-India brands.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <AppLink
                  href={`/start?businessType=${encodeURIComponent(selectedSegment)}&package=${encodeURIComponent(recommendedPlan.name)}`}
                  className="h-12 px-6 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center gap-2 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>Get a free plan</span>
                  <ArrowRight className="w-4 h-4" />
                </AppLink>

                <AppLink
                  href="/pricing"
                  className="h-12 px-5 rounded-lg border border-slate-300 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-[#0f1b3d] dark:text-[#e6edf7] font-medium text-sm inline-flex items-center hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf] transition-colors whitespace-nowrap shrink-0"
                >
                  Compare packages
                </AppLink>
              </div>
            </div>

            {/* Interactive Branching Nodes Card (Online · Local · Offline) */}
            <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-5 flex flex-col sm:flex-row items-center gap-6">
              <div className="shrink-0">
                <TrieSolverMark className="w-24 h-24" animated />
              </div>
              <div className="flex-1 space-y-3">
                <p className="text-xs font-medium text-slate-500 dark:text-[#7480a8]">
                  Select a branch to highlight matching services below
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'All 13 Services' },
                      { id: 'online', label: 'Online' },
                      { id: 'local', label: 'Local' },
                      { id: 'offline', label: 'Offline' },
                    ] as const
                  ).map((node) => {
                    const active = heroHighlight === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          setHeroHighlight(node.id);
                          if (node.id !== 'all') {
                            document
                              .getElementById('services-grid')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                        className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                            : 'bg-slate-100 dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7] hover:bg-slate-200 dark:hover:bg-[#22346a]'
                        }`}
                      >
                        {node.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Editorial Photography Panel */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-[#22346a] bg-[#0f1b3d] h-full min-h-[320px]">
              <img
                src="/src/assets/images/hero_agency_studio_1797412445262.jpg"
                alt="TrieSolver studio workspace in dark navy and teal"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1430]/90 via-[#0b1430]/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-[#e6edf7] space-y-1.5">
                <p className="text-xs font-medium text-[#2dd4bf]">
                  One team for screen and street
                </p>
                <p className="text-base font-semibold leading-snug">
                  From Google Maps & mobile websites to shopfront flex banners and printed menus.
                </p>
                <p className="text-xs text-[#9aa5c0]">
                  Client-owned accounts · No lock-in contracts
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. AUTO-SCROLLING BUSINESS SEGMENT STRIP */}
      <section
        aria-label="Business categories we serve"
        className="border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] py-4 overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-[#7480a8]">
          <span>Click your business type to jump straight to a tailored plan</span>
          <span className="hidden sm:inline">{SITE_CONFIG.serviceCoverage}</span>
        </div>
        <div className="relative flex overflow-hidden">
          <div className="flex gap-3 animate-segment-marquee shrink-0 pr-3">
            {[...SITE_CONFIG.businessSegments, ...SITE_CONFIG.businessSegments].map((seg, idx) => {
              const isSelected = selectedSegment === seg;
              return (
                <button
                  key={`${seg}-${idx}`}
                  type="button"
                  onClick={() => handleSegmentChipClick(seg)}
                  className={`min-h-[40px] px-4 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/15 text-[#0d7f7c] dark:text-[#2dd4bf]'
                      : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7] hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf]'
                  }`}
                >
                  {seg}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE PATH SELECTOR DECISION TREE */}
      <section
        id="path-selector"
        className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              Interactive Path Selector
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
              Answer three quick questions to find the right starting path
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
              Pick your category, primary goal, and budget range. No sales pressure—just a clear
              recommendation.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 3 Questions */}
            <div className="lg:col-span-7 space-y-6 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6">
              {/* Q1 */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                  1. Business Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {SITE_CONFIG.businessSegments.map((seg) => (
                    <button
                      key={seg}
                      type="button"
                      onClick={() => setSelectedSegment(seg)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selectedSegment === seg
                          ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                          : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7] hover:border-[#0d7f7c]'
                      }`}
                    >
                      {seg}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q2 */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#22346a]">
                <label className="block text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                  2. Main Goal Right Now
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'maps', label: 'Get found on Google Maps & Search' },
                      { id: 'website', label: 'Launch a clean mobile website' },
                      { id: 'branding', label: 'Menus, flex banners & print branding' },
                      { id: 'full_growth', label: 'Combined digital + offline growth' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGoal(g.id)}
                      className={`min-h-[44px] px-4 py-2.5 rounded-lg text-left text-xs font-medium border transition-colors cursor-pointer ${
                        selectedGoal === g.id
                          ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/15 text-[#0d7f7c] dark:text-[#2dd4bf]'
                          : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q3 */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#22346a]">
                <label className="block text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                  3. Comfortable Starting Budget
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'under_2k', label: '₹499 – ₹1,999 one-time' },
                      { id: '2k_to_4k', label: '₹2,000 – ₹3,999 one-time' },
                      { id: 'monthly', label: 'Monthly growth (₹999 – ₹4,999/mo)' },
                      { id: 'custom', label: 'Custom scope / On-site shoot' },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBudget(b.id)}
                      className={`min-h-[44px] px-4 py-2.5 rounded-lg text-left text-xs font-medium border transition-colors cursor-pointer ${
                        selectedBudget === b.id
                          ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/15 text-[#0d7f7c] dark:text-[#2dd4bf]'
                          : 'border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-slate-700 dark:text-[#e6edf7]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Gemini Decision 1 Smart Fit Check */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#22346a]">
                <label
                  htmlFor="brief-fit-note"
                  className="block text-xs font-semibold text-slate-600 dark:text-[#9aa5c0]"
                >
                  Optional: Describe your shop or current problem in 1–2 sentences for an instant
                  fit & readiness check
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="brief-fit-note"
                    type="text"
                    value={briefNote}
                    onChange={(e) => setBriefNote(e.target.value)}
                    placeholder="e.g. New cafe near Club Road needing menu design, Google pin, and basic website."
                    className="flex-1 min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm text-[#0f1b3d] dark:text-[#e6edf7] placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={runGeminiQuickCheck}
                    disabled={triageLoading}
                    className="min-h-[44px] px-4 rounded-lg border border-[#0d7f7c] dark:border-[#2dd4bf] text-[#0d7f7c] dark:text-[#2dd4bf] text-xs font-semibold hover:bg-[#0d7f7c]/10 dark:hover:bg-[#2dd4bf]/10 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {triageLoading ? 'Evaluating…' : 'Check plan fit'}
                  </button>
                </div>
                {triageError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{triageError}</p>
                )}
                {triageResult && (
                  <div className="rounded-lg border border-[#0d7f7c]/30 dark:border-[#2dd4bf]/30 bg-[#f5f8fb] dark:bg-[#162550] p-3.5 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                        Matched Track:{' '}
                        {PLAN_LABELS[triageResult.recommendedTrack.trackId] ??
                          triageResult.recommendedTrack.trackId}
                      </span>
                      <span className="font-mono-tabular text-slate-600 dark:text-[#9aa5c0]">
                        Brief readiness: {triageResult.briefReadiness.score}/3
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-[#9aa5c0]">
                      Lead advisor: <strong className="capitalize">{triageResult.founderRouting.founder}</strong>{' '}
                      · {triageResult.briefReadiness.levelLabel}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Animated Teal Branch Connector + Recommended Plan Card */}
            <div className="lg:col-span-5 flex flex-col">
              {/* SVG Branch Visualization */}
              <div className="hidden lg:block px-6 -mb-1" aria-hidden="true">
                <svg viewBox="0 0 400 56" className="w-full h-14">
                  <motion.path
                    key={`${selectedSegment}-${selectedGoal}-${selectedBudget}`}
                    d="M 40 4 C 120 4, 180 28, 200 52"
                    fill="none"
                    className="stroke-[#0d7f7c] dark:stroke-[#2dd4bf]"
                    strokeWidth="2.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.path
                    key={`b-${selectedSegment}-${selectedGoal}-${selectedBudget}`}
                    d="M 200 4 L 200 52"
                    fill="none"
                    className="stroke-[#0d7f7c] dark:stroke-[#2dd4bf]"
                    strokeWidth="3"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.path
                    key={`c-${selectedSegment}-${selectedGoal}-${selectedBudget}`}
                    d="M 360 4 C 280 4, 220 28, 200 52"
                    fill="none"
                    className="stroke-[#9aa5c0] dark:stroke-[#7480a8]"
                    strokeWidth="2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <circle cx="200" cy="50" r="5" className="fill-[#0d7f7c] dark:fill-[#2dd4bf]" />
                </svg>
              </div>

              <motion.div
                key={recommendedPlan.id + selectedSegment}
                initial={{ opacity: 0.7, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-xl border-2 border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d] p-6 space-y-5"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                    Recommended Path for {selectedSegment}
                  </p>
                  <h3 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {recommendedPlan.name}
                  </h3>
                  <p className="font-mono-tabular text-lg font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {recommendedPlan.priceLine}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  {recommendedPlan.reason}
                </p>

                <div className="text-xs text-slate-500 dark:text-[#7480a8] pt-3 border-t border-slate-100 dark:border-[#22346a] space-y-1">
                  <p>Lead contact: {recommendedPlan.founder}</p>
                  <p>Domain, hosting, ad spend & physical printing billed at actuals.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <AppLink
                    href={`/start?businessType=${encodeURIComponent(selectedSegment)}&package=${encodeURIComponent(recommendedPlan.name)}&goal=${encodeURIComponent(selectedGoal)}`}
                    className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95"
                  >
                    <span>Start with this plan</span>
                    <ArrowRight className="w-4 h-4" />
                  </AppLink>
                  <AppLink
                    href="/pricing"
                    className="min-h-[44px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-sm font-medium inline-flex items-center justify-center text-[#0f1b3d] dark:text-[#e6edf7] hover:border-[#0d7f7c]"
                  >
                    Full pricing
                  </AppLink>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 13 SERVICES GRID + EDITORIAL PHOTO SPLIT + DRAWER */}
      <section
        id="services-grid"
        className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                13 Practical Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
                7 Digital Services & 6 Offline Branding Services
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                Click any service card to inspect exact deliverables, typical timeline, and start
                with it pre-selected.
              </p>
            </div>

            {/* Segmented Filter Tabs */}
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#f5f8fb] dark:bg-[#162550] border border-slate-200 dark:border-[#22346a] self-start">
              {(
                [
                  { id: 'all', label: 'All (13)' },
                  { id: 'online', label: 'Digital (7)' },
                  { id: 'local', label: 'Local Search' },
                  { id: 'offline', label: 'Offline (6)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHeroHighlight(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    heroHighlight === tab.id
                      ? 'bg-white dark:bg-[#0f1b3d] text-[#0f1b3d] dark:text-[#2dd4bf] shadow-sm'
                      : 'text-slate-600 dark:text-[#9aa5c0] hover:text-[#0f1b3d] dark:hover:text-[#e6edf7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Two Editorial Visual Anchors (Digital Presence + Offline Print) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 min-h-[180px]">
                <img
                  src="/src/assets/images/service_digital_presence_1797412445315.jpg"
                  alt="Local Silchar storefront visible on Google Maps and mobile search"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-5 flex flex-col justify-center space-y-2">
                <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Digital & Local Search
                </p>
                <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                  Found when Silchar searches nearby
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  Google Business Profile, fast mobile sites, social reels, and transparent local
                  campaigns owned 100% by your business.
                </p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 min-h-[180px]">
                <img
                  src="/src/assets/images/service_offline_branding_1797412447510.jpg"
                  alt="Printed menu cards, business cards, and brochures designed by TrieSolver"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-5 flex flex-col justify-center space-y-2">
                <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  Offline & Print Branding
                </p>
                <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                  Print-ready clarity at street level
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  Flex banners, menus, visiting cards, flyers, and signboards exported to press
                  specs—with optional Silchar print coordination at actuals.
                </p>
              </div>
            </div>
          </div>

          {/* Service Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredServices.map((svc, index) => (
              <motion.button
                key={svc.id}
                type="button"
                onClick={() => setActiveService(svc)}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="text-left rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-5 flex flex-col justify-between gap-4 hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf] transition-colors cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#7480a8]">
                    <span className="font-mono-tabular">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span className="capitalize">
                      {svc.category === 'digital' ? 'Digital' : 'Offline Print'} ·{' '}
                      {svc.assignedFounder}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {svc.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                    {svc.short}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-[#22346a] text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  <span>Inspect deliverables</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. TRACK A PACKAGES PREVIEW */}
      <section className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                Track A · Starter One-Time Packages
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
                Fixed one-time setup with structured post-handover support
              </h2>
            </div>
            <AppLink
              href="/pricing"
              className="text-sm font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] inline-flex items-center gap-1.5 hover:underline whitespace-nowrap"
            >
              <span>See Track B monthly & price estimator</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {pricingData.trackA.plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl border p-6 flex flex-col justify-between gap-6 ${
                  plan.recommended
                    ? 'border-[#0d7f7c] dark:border-[#2dd4bf] bg-white dark:bg-[#0f1b3d]'
                    : 'border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]'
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
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                    {plan.bestFor}
                  </p>
                  <ul className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#22346a]">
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
                  className={`min-h-[44px] px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                    plan.recommended
                      ? 'bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]'
                      : 'border border-slate-200 dark:border-[#22346a] text-[#0f1b3d] dark:text-[#e6edf7] hover:border-[#0d7f7c]'
                  }`}
                >
                  <span>Choose {plan.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </AppLink>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-[#7480a8]">{pricingData.thirdPartyNote}</p>
        </div>
      </section>

      {/* 6. 4-STEP PROCESS TIMELINE */}
      <section className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                How Projects Move Forward
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
                Four clear phases from first chat to ongoing support
              </h2>
            </div>
            <AppLink
              href="/how-we-work"
              className="text-sm font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] inline-flex items-center gap-1.5 hover:underline whitespace-nowrap"
            >
              <span>Inspect all 8 stages & milestone table</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Discover',
                desc: 'We review your business category, current Google/social footprint, and what customers ask most.',
              },
              {
                step: '02',
                title: 'Plan',
                desc: 'You receive a written scope, fixed fee breakdown, and clear payment milestones before anything begins.',
              },
              {
                step: '03',
                title: 'Create',
                desc: 'We build your listing, website, or print artwork using your real photos and review it in consolidated rounds.',
              },
              {
                step: '04',
                title: 'Improve',
                desc: 'After handover, scheduled check-ins and business-hours support keep details accurate without lock-in.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-5 space-y-2.5"
              >
                <span className="font-mono-tabular text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                  {item.step}.
                </span>
                <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHY TRIESOLVER */}
      <section className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              Working Principles
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
              We support local and Pan-India businesses with plain answers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: MapPin,
                title: 'Local & Pan-India Support',
                desc: 'Headquartered in Silchar and serving businesses across India with clear digital workflows and print-ready specifications.',
              },
              {
                icon: ShieldCheck,
                title: '100% Account Ownership',
                desc: 'Domains, Google Business Profiles, and social pages stay in your name and email—never held hostage.',
              },
              {
                icon: SlidersHorizontal,
                title: 'Transparent Actuals',
                desc: 'Design and setup fees are separated cleanly from hosting, ad spend, and printing vendor bills.',
              },
              {
                icon: UserCheck,
                title: 'Direct Founder Contact',
                desc: 'You speak directly with Sharuk, Deep, or Fahim during business hours—never a generic call centre.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-5 space-y-3"
                >
                  <Icon className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                  <h3 className="text-base font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. 3 FOUNDERS CARDS */}
      <section className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                Leadership Team
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
                Three co-founders covering strategy, technology, and brand craft
              </h2>
            </div>
            <AppLink
              href="/about"
              className="text-sm font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] inline-flex items-center gap-1.5 hover:underline whitespace-nowrap"
            >
              <span>Read our story</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SITE_CONFIG.leadership.map((founder) => (
              <div
                key={founder.id}
                className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-6 space-y-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#0d7f7c] dark:bg-[#2dd4bf] text-white dark:text-[#0b1430] font-bold text-lg flex items-center justify-center shrink-0">
                    {founder.monogram}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                      {founder.name}
                    </h3>
                    <p className="text-xs text-[#0d7f7c] dark:text-[#2dd4bf] font-medium">
                      {founder.role}
                    </p>
                  </div>
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-[#e6edf7]">
                  {founder.focus}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  {founder.bio}
                </p>
                <a
                  href={`https://wa.me/${founder.whatsapp}?text=${encodeURIComponent(
                    SITE_CONFIG.whatsappPrefill,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold font-mono-tabular text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline pt-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{founder.whatsappDisplay}</span>
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section className="py-16 sm:py-20 border-b border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#0b1430]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              Plain-Language Answers
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
              Frequently asked questions
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#22346a] rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d]">
            {faqData.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="px-5 py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full min-h-[52px] py-3.5 flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#0f1b3d] dark:text-[#e6edf7] cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0d7f7c] dark:text-[#2dd4bf]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="py-16 sm:py-20 bg-[#0f1b3d] text-[#e6edf7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <p className="text-xs font-semibold text-[#2dd4bf]">
            {SITE_CONFIG.location} · {SITE_CONFIG.businessHours}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Ready to choose a clear path for your business?
          </h2>
          <p className="font-serif-quote italic text-base text-[#9aa5c0] max-w-xl mx-auto">
            Share your business details in our 6-step form and receive a structured written proposal
            you can review at your own pace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <AppLink
              href="/start"
              className="h-12 px-6 rounded-lg bg-[#2dd4bf] text-[#0b1430] font-bold text-sm inline-flex items-center gap-2 hover:bg-[#5eead4] transition-colors"
            >
              <span>Start Your Free Plan</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
            <AppLink
              href="/contact"
              className="h-12 px-6 rounded-lg border border-[#22346a] text-[#e6edf7] font-medium text-sm inline-flex items-center hover:border-[#2dd4bf] transition-colors"
            >
              Talk to the team
            </AppLink>
          </div>
        </div>
      </section>

      {/* SLIDE-OUT SERVICE DETAIL DRAWER */}
      <AnimatePresence>
        {activeService && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-service-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveService(null)}
              className="fixed inset-0 bg-[#0b1430]/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#0f1b3d] border-l border-slate-200 dark:border-[#22346a] h-full overflow-y-auto p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      {activeService.category === 'digital' ? 'Digital Service' : 'Offline Branding'}
                    </p>
                    <h3
                      id="drawer-service-title"
                      className="text-xl font-bold text-[#0f1b3d] dark:text-[#e6edf7] mt-1"
                    >
                      {activeService.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveService(null)}
                    aria-label="Close service details"
                    className="w-11 h-11 rounded-lg border border-slate-200 dark:border-[#22346a] inline-flex items-center justify-center text-slate-600 dark:text-[#9aa5c0] hover:text-[#0f1b3d] dark:hover:text-[#e6edf7] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  {activeService.short}
                </p>

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-[#22346a]">
                  <p className="text-xs font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
                    What you receive
                  </p>
                  <ul className="space-y-2">
                    {activeService.deliverables.map((d) => (
                      <li
                        key={d}
                        className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-[#e6edf7]"
                      >
                        <Check className="w-4 h-4 shrink-0 text-[#0d7f7c] dark:text-[#2dd4bf] mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-[#e6edf7]">
                    <Layers className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                    <span>
                      <strong>Best for:</strong> {activeService.bestFor}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-[#e6edf7]">
                    <Clock className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                    <span>
                      <strong>Typical timeline:</strong> {activeService.typicalTimeline}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-[#e6edf7]">
                    <Printer className="w-4 h-4 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                    <span>
                      <strong>Suggested plan:</strong> {activeService.suggestedPackage}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-[#22346a] flex flex-col gap-2.5">
                <AppLink
                  href={`/start?service=${encodeURIComponent(activeService.name)}&package=${encodeURIComponent(activeService.suggestedPackage)}`}
                  onClick={() => setActiveService(null)}
                  className="min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>Get this service</span>
                  <ArrowRight className="w-4 h-4" />
                </AppLink>
                <button
                  type="button"
                  onClick={() => setActiveService(null)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 dark:border-[#22346a] text-xs font-medium text-slate-600 dark:text-[#9aa5c0] cursor-pointer"
                >
                  Continue browsing
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
