import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import faqData from './data/faq.json';
import { Layout, ThemeProvider } from './components/Layout.tsx';
import { RouterProvider, useRouter } from './lib/router.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { HowWeWorkPage } from './pages/HowWeWorkPage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { StartPage } from './pages/StartPage.tsx';
import { TermsPage } from './pages/TermsPage.tsx';

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'TrieSolver – Digital Growth & Offline Branding (Local & Pan-India)',
    description:
      'Choose the Right Path. Solve Your Problem. Practical websites, Google Business Profile, social media, and offline print branding supporting local and Pan-India businesses.',
  },
  '/pricing': {
    title: 'Pricing & Estimator – TrieSolver',
    description:
      'Transparent INR packages (Track A from ₹999, Track B monthly, Offline branding from ₹499/design) with an interactive price estimator.',
  },
  '/how-we-work': {
    title: 'How We Work (8-Stage Path) – TrieSolver',
    description:
      'Explore TrieSolver’s 8-stage delivery workflow from discovery to handover and post-launch support.',
  },
  '/start': {
    title: 'Start Your Free Plan – TrieSolver Onboarding',
    description:
      'Complete our 6-step client onboarding form to receive a reference ID and instant printable Service Proposal Preview.',
  },
  '/terms': {
    title: 'Service Agreement & Terms – TrieSolver',
    description:
      'Plain-language 10-clause service agreement covering milestones, third-party actuals, and 100% client account ownership.',
  },
  '/about': {
    title: 'About Us – Sharuk, Deep & Fahim | TrieSolver',
    description:
      'Meet the three co-founders behind TrieSolver, supporting local businesses in Silchar and brands Pan-India.',
  },
  '/contact': {
    title: 'Contact TrieSolver – Local & Pan-India Support',
    description:
      'Reach TrieSolver during business hours (Mon–Sat, 10 AM–7 PM IST) by WhatsApp, email, or quick enquiry.',
  },
  '/admin': {
    title: 'Founder Lead Register – TrieSolver',
    description: 'Internal Sales Register and client lifecycle dashboard for TrieSolver founders.',
  },
};

function RouteSeoAndView() {
  const { pathname } = useRouter();
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  useEffect(() => {
    const seo = ROUTE_SEO[normalized] ?? ROUTE_SEO['/'];
    document.title = seo.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', seo.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seo.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description);

    // Inject FAQPage JSON-LD cleanly on Home & Pricing (strictly no aggregateRating or Review)
    const existingFaqScript = document.getElementById('triesolver-faq-jsonld');
    if (normalized === '/' || normalized === '/pricing') {
      const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqData.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      };
      const scriptEl =
        existingFaqScript instanceof HTMLScriptElement
          ? existingFaqScript
          : document.createElement('script');
      scriptEl.id = 'triesolver-faq-jsonld';
      scriptEl.type = 'application/ld+json';
      scriptEl.textContent = JSON.stringify(faqSchema);
      if (!existingFaqScript) document.head.appendChild(scriptEl);
    } else if (existingFaqScript) {
      existingFaqScript.remove();
    }
  }, [normalized]);

  switch (normalized) {
    case '/':
      return <HomePage />;
    case '/pricing':
      return <PricingPage />;
    case '/how-we-work':
      return <HowWeWorkPage />;
    case '/start':
      return <StartPage />;
    case '/terms':
      return <TermsPage />;
    case '/about':
      return <AboutPage />;
    case '/contact':
      return <ContactPage />;
    case '/admin':
      return <AdminPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <RouterProvider>
          <Layout>
            <RouteSeoAndView />
          </Layout>
        </RouterProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
