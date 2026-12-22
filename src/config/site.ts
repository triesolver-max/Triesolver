export interface FounderProfile {
  id: 'sharuk' | 'debodeep' | 'fahim';
  name: string;
  registerName: 'Sharuk' | 'Debodeep' | 'Fahim';
  monogram: 'S' | 'D' | 'F';
  role: string;
  focus: string;
  bio: string;
  whatsapp: string;
  whatsappDisplay: string;
}

export const SITE_CONFIG = {
  name: 'TrieSolver',
  descriptor: 'Digital Growth Partner',
  siteTagline: 'Choose the Right Path. Solve Your Problem.',
  logoTagline: 'Choose the right path and solve your problems.',
  location: 'Silchar, Assam, India',
  serviceCoverage: 'Local & Pan-India',
  domain: 'https://triesolver.com',
  email: 'triesolver@gmail.com',
  instagram: '@Triesolver_official',
  instagramUrl: 'https://www.instagram.com/triesolver_official?fqnt=dWI0eGxyZWVyNjIy',
  facebook: 'Triesolver_official',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61597341666597',
  whatsappSupportTeamName: 'Triesolver support team',
  whatsappGroupUrl:
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_WHATSAPP_GROUP_URL?.trim()) ||
    'https://chat.whatsapp.com/JPDHOGWwuf15k35At5Jfb7?s=cl&p=a&iam=2',
  whatsappUrl: 'https://wa.me/919864445376',
  whatsappPrefill: "Hi Triesolver support team, I'd like help with my business.",
  businessHours: 'Monday to Saturday, 10:00 AM – 7:00 PM IST',
  gstRate: 0.18,
  leadership: [
    {
      id: 'sharuk',
      name: 'Sharuk Hasan',
      registerName: 'Sharuk',
      monogram: 'S',
      role: 'Founder & CEO',
      focus: 'Strategy, Client Advisory & Custom Scope',
      bio: 'Leads client discovery, practical growth planning, and pricing clarity for local businesses and Pan-India teams.',
      whatsapp: '919864445376',
      whatsappDisplay: '+91 98644 45376',
    },
    {
      id: 'debodeep',
      name: 'Deep',
      registerName: 'Debodeep',
      monogram: 'D',
      role: 'Co-Founder & CTO',
      focus: 'Websites, Hosting, Local SEO & Google Business Profile',
      bio: 'Builds fast, mobile-first websites and configures clean Google Business Profile and local search foundations that clients own outright.',
      whatsapp: '919365919269',
      whatsappDisplay: '+91 93659 19269',
    },
    {
      id: 'fahim',
      name: 'Fahim',
      registerName: 'Fahim',
      monogram: 'F',
      role: 'Co-Founder & CMO',
      focus: 'Social Media, Graphic Design, Photography & Offline Branding',
      bio: 'Shapes visual identity across social feeds, flex banners, menus, and print-ready store branding built for everyday footfall.',
      whatsapp: '919181138410',
      whatsappDisplay: '+91 91811 38410',
    },
  ] as FounderProfile[],
  businessSegments: [
    'Restaurant',
    'Juice Shop',
    'Cafe',
    'Gym',
    'Hotel',
    'Clinic',
    'Salon',
    'Coaching Centre',
    'Retail Shop',
    'Automobile',
    'Other',
  ] as const,
  navLinks: [
    { label: 'Home', href: '/' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'How We Work', href: '/how-we-work' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ],
  salesRegisterStatuses: [
    'NOT_STARTED',
    'IN_PROGRESS',
    'AWAITING_CLIENT',
    'COMPLETED',
    'ON_HOLD',
    'CANCELLED',
  ] as const,
  paymentStatuses: ['UNPAID', 'ADVANCE_PAID', 'PARTIAL', 'PAID'] as const,
} as const;

export type BusinessSegment = (typeof SITE_CONFIG.businessSegments)[number];

export function getWhatsappGroupLink(): string {
  if (!SITE_CONFIG.whatsappGroupUrl) return '';
  try {
    const url = new URL(SITE_CONFIG.whatsappGroupUrl);
    url.searchParams.set('text', SITE_CONFIG.whatsappPrefill);
    return url.toString();
  } catch {
    const sep = SITE_CONFIG.whatsappGroupUrl.includes('?') ? '&' : '?';
    return `${SITE_CONFIG.whatsappGroupUrl}${sep}text=${encodeURIComponent(
      SITE_CONFIG.whatsappPrefill,
    )}`;
  }
}
