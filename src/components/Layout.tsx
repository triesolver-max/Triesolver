import React, { createContext, useContext, useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Menu, MessageCircle, Moon, Sun, Users, X } from 'lucide-react';
import { SITE_CONFIG, getWhatsappGroupLink } from '../config/site.ts';
import { AppLink, useRouter } from '../lib/router.tsx';
import { TrieSolverWordmark } from './TrieSolverMark.tsx';

type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('triesolver-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('triesolver-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [groupCopied, setGroupCopied] = useState(false);
  const whatsappGroupHref = getWhatsappGroupLink();

  function handleGroupLinkClick() {
    try {
      navigator.clipboard?.writeText(SITE_CONFIG.whatsappPrefill);
      setGroupCopied(true);
      window.setTimeout(() => setGroupCopied(false), 4000);
    } catch {
      // ignore clipboard errors
    }
  }

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 240, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    setMobileOpen(false);
    setSupportOpen(false);
  }, [pathname]);

  const isAdminRoute = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8fb] text-[#0f1b3d] dark:bg-[#0b1430] dark:text-[#e6edf7] transition-colors duration-200">
      {/* Sticky Top Navigation Header (76px) */}
      <header className="no-print sticky top-0 z-40 bg-[#ffffff]/92 dark:bg-[#0b1430]/92 backdrop-blur-md border-b border-slate-200 dark:border-[#22346a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[76px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand mark */}
          <AppLink
            href="/"
            className="whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#2dd4bf]"
            ariaLabel="TrieSolver Home"
          >
            <TrieSolverWordmark />
          </AppLink>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {SITE_CONFIG.navLinks.map((link) => {
              const isActive =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <AppLink
                  key={link.href}
                  href={link.href}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#0f1b3d] dark:text-[#e6edf7] font-semibold'
                      : 'text-slate-600 dark:text-[#9aa5c0] hover:text-[#0f1b3d] dark:hover:text-[#e6edf7]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-teal-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#0d7f7c] dark:bg-[#2dd4bf] rounded-full"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </AppLink>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-slate-700 dark:text-[#e6edf7] hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <AppLink
              href="/start"
              className="hidden sm:inline-flex items-center justify-center h-11 px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 bg-[#0d7f7c] text-white hover:bg-[#0a6663] dark:bg-[#2dd4bf] dark:text-[#0b1430] dark:hover:bg-[#5eead4] transition-colors"
            >
              Get a free plan
            </AppLink>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-[#0f1b3d] dark:text-[#e6edf7]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll-progress path line with subtle node ticks */}
        <div className="relative h-[3px] w-full bg-slate-200/70 dark:bg-[#162550]">
          <motion.div
            className="h-full origin-left bg-[#0d7f7c] dark:bg-[#2dd4bf]"
            style={{ scaleX }}
          />
          <div className="pointer-events-none max-w-6xl mx-auto px-6 relative -top-[5px] flex justify-between">
            {[0, 1, 2, 3, 4].map((node) => (
              <span
                key={node}
                className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-[#22346a]"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] px-4 py-4 space-y-2">
            {SITE_CONFIG.navLinks.map((link) => {
              const isActive =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <AppLink
                  key={link.href}
                  href={link.href}
                  className={`flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-[#0d7f7c]/10 dark:bg-[#2dd4bf]/15 text-[#0d7f7c] dark:text-[#2dd4bf]'
                      : 'text-slate-700 dark:text-[#e6edf7]'
                  }`}
                >
                  {link.label}
                </AppLink>
              );
            })}
            <AppLink
              href="/start"
              className="flex items-center justify-center min-h-[44px] px-4 rounded-lg text-sm font-semibold bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430]"
            >
              Get a free plan
            </AppLink>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] text-slate-600 dark:text-[#9aa5c0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-4">
            <TrieSolverWordmark />
            <p className="font-serif-quote italic text-base text-[#0f1b3d] dark:text-[#e6edf7]">
              “{SITE_CONFIG.siteTagline}”
            </p>
            <p className="text-sm leading-relaxed max-w-md">
              {SITE_CONFIG.descriptor} supporting local businesses from {SITE_CONFIG.location} and
              Pan-India. Practical digital presence and print-ready offline branding built around
              clear scopes and client ownership.
            </p>
            <div className="text-xs text-slate-500 dark:text-[#7480a8] space-y-1.5">
              <p>Business Hours: {SITE_CONFIG.businessHours}</p>
              <p>
                Email:{' '}
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline"
                >
                  {SITE_CONFIG.email}
                </a>
                {' · '}
                Instagram:{' '}
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline"
                >
                  {SITE_CONFIG.instagram}
                </a>
                {' · '}
                Facebook:{' '}
                <a
                  href={SITE_CONFIG.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline"
                >
                  {SITE_CONFIG.facebook}
                </a>
              </p>
              <p className="pt-1">
                <strong className="text-[#0f1b3d] dark:text-[#e6edf7]">
                  {SITE_CONFIG.whatsappSupportTeamName}:
                </strong>{' '}
                {SITE_CONFIG.leadership.map((member, idx) => (
                  <span key={member.id}>
                    {idx > 0 && ' · '}
                    <a
                      href={`https://wa.me/${member.whatsapp}?text=${encodeURIComponent(
                        SITE_CONFIG.whatsappPrefill,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline font-mono-tabular"
                    >
                      {member.role.replace('Founder & ', '').replace('Co-Founder & ', '')}{' '}
                      {member.whatsappDisplay}
                    </a>
                  </span>
                ))}
                {whatsappGroupHref && (
                  <>
                    {' · '}
                    <a
                      href={whatsappGroupHref}
                      onClick={handleGroupLinkClick}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline font-semibold"
                    >
                      Join Support Group
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">Explore</p>
            <ul className="space-y-2">
              <li>
                <AppLink href="/pricing" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Transparent Pricing
                </AppLink>
              </li>
              <li>
                <AppLink
                  href="/how-we-work"
                  className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]"
                >
                  8-Stage Delivery Process
                </AppLink>
              </li>
              <li>
                <AppLink href="/start" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Start Your Onboarding
                </AppLink>
              </li>
              <li>
                <AppLink href="/about" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  About the Founders
                </AppLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7]">
              Transparency & Legal
            </p>
            <ul className="space-y-2">
              <li>
                <AppLink href="/terms" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Service Agreement & Terms
                </AppLink>
              </li>
              <li>
                <AppLink href="/contact" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Contact & Support
                </AppLink>
              </li>
              <li>
                <AppLink href="/admin" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Admin Panel
                </AppLink>
              </li>
            </ul>
            <p className="pt-2 text-xs leading-relaxed text-slate-500 dark:text-[#7480a8]">
              Disclaimer: Third-party domain, hosting, paid advertising, and physical print costs
              are billed separately at actuals. TrieSolver does not fabricate reviews or guarantee
              search rankings or lead volumes.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-200 dark:border-[#22346a] py-4 px-4 sm:px-6 text-xs text-slate-500 dark:text-[#7480a8] max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} TrieSolver · {SITE_CONFIG.location}</span>
          <span>{SITE_CONFIG.logoTagline}</span>
        </div>
      </footer>

      {/* Floating Triesolver Support Team WhatsApp Menu (hidden on /admin) */}
      {!isAdminRoute && (
        <div className="no-print fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2">
          {supportOpen && (
            <div
              role="dialog"
              aria-label={SITE_CONFIG.whatsappSupportTeamName}
              className="w-72 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] shadow-xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#22346a]">
                <div>
                  <p className="text-xs font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                    {SITE_CONFIG.whatsappSupportTeamName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#9aa5c0]">
                    Direct WhatsApp support desk
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSupportOpen(false)}
                  aria-label="Close support team menu"
                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-[#0f1b3d] dark:hover:text-[#e6edf7] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1.5">
                {whatsappGroupHref && (
                  <div className="space-y-1">
                    <a
                      href={whatsappGroupHref}
                      onClick={handleGroupLinkClick}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] flex items-center justify-between gap-2 text-xs font-semibold hover:opacity-95 transition-opacity"
                    >
                      <span className="truncate">
                        Join {SITE_CONFIG.whatsappSupportTeamName} Group
                      </span>
                      <Users className="w-4 h-4 shrink-0" />
                    </a>
                    {groupCopied && (
                      <p className="text-[11px] text-[#0d7f7c] dark:text-[#2dd4bf] px-1">
                        Intro message copied — paste in group if WhatsApp does not auto-fill it.
                      </p>
                    )}
                  </div>
                )}
                {SITE_CONFIG.leadership.map((member) => (
                  <a
                    key={member.id}
                    href={`https://wa.me/${member.whatsapp}?text=${encodeURIComponent(
                      SITE_CONFIG.whatsappPrefill,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf] flex items-center justify-between gap-2 text-xs transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0f1b3d] dark:text-[#e6edf7] truncate">
                        {member.role.replace('Founder & ', '').replace('Co-Founder & ', '')} ·{' '}
                        {member.name}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-[#0d7f7c] dark:text-[#2dd4bf]">
                        {member.whatsappDisplay}
                      </p>
                    </div>
                    <MessageCircle className="w-4 h-4 shrink-0 text-[#0d7f7c] dark:text-[#2dd4bf]" />
                  </a>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSupportOpen((prev) => !prev)}
            aria-expanded={supportOpen}
            aria-label="Open Triesolver support team WhatsApp contacts"
            className="h-12 px-4 rounded-full shadow-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center gap-2 hover:scale-[1.03] transition-transform cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{SITE_CONFIG.whatsappSupportTeamName}</span>
          </button>
        </div>
      )}
    </div>
  );
}
