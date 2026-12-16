import React, { createContext, useContext, useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Menu, MessageCircle, Moon, Sun, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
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

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 240, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const whatsappHref = `${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
    SITE_CONFIG.whatsappPrefill,
  )}`;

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
              {SITE_CONFIG.descriptor} for local businesses in {SITE_CONFIG.location}. Practical
              digital presence and print-ready offline branding built around clear scopes and client
              ownership.
            </p>
            <div className="text-xs text-slate-500 dark:text-[#7480a8] space-y-1">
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
                Instagram: {SITE_CONFIG.instagram}
                {' · '}
                Facebook: {SITE_CONFIG.facebook}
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
                  Contact & Silchar Support
                </AppLink>
              </li>
              <li>
                <AppLink href="/admin" className="hover:text-[#0d7f7c] dark:hover:text-[#2dd4bf]">
                  Founder Lead Register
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

      {/* Floating WhatsApp CTA (hidden on /admin) */}
      {!isAdminRoute && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message TrieSolver on WhatsApp"
          className="no-print fixed bottom-5 right-5 z-30 h-12 px-4 rounded-full shadow-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center gap-2 hover:scale-[1.03] transition-transform"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">WhatsApp Us</span>
        </a>
      )}
    </div>
  );
}
