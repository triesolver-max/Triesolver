export interface FounderProfile {
  id: 'sharuk' | 'debodeep' | 'fahim';
  name: string;
  registerName: 'Sharuk' | 'Debodeep' | 'Fahim';
  monogram: 'S' | 'D' | 'F';
  role: string;
  focus: string;
  bio: string;
}

export const SITE_CONFIG = {
  name: 'TrieSolver',
  descriptor: 'Digital Growth Partner',
  siteTagline: 'Choose the Right Path. Solve Your Problem.',
  logoTagline: 'Choose the right path and solve your problems.',
  location: 'Silchar, Assam, India',
  domain: 'https://triesolver.com',
  email: 'triesolver@gmail.com',
  instagram: '@Triesolver_official',
  instagramUrl: 'https://instagram.com/Triesolver_official',
  facebook: 'Triesolver_official',
  facebookUrl: 'https://facebook.com/Triesolver_official',
  whatsappUrl: 'https://wa.me/91XXXXXXXXXX',
  whatsappPrefill: "Hi TrieSolver, I'd like help with my business. My business type is: ",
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
      bio: 'Leads client discovery, practical growth planning, and pricing clarity for local businesses across Silchar and Barak Valley.',
    },
    {
      id: 'debodeep',
      name: 'Deep',
      registerName: 'Debodeep',
      monogram: 'D',
      role: 'Co-Founder & CTO',
      focus: 'Websites, Hosting, Local SEO & Google Business Profile',
      bio: 'Builds fast, mobile-first websites and configures clean Google Business Profile and local search foundations that clients own outright.',
    },
    {
      id: 'fahim',
      name: 'Fahim',
      registerName: 'Fahim',
      monogram: 'F',
      role: 'Co-Founder & CMO',
      focus: 'Social Media, Graphic Design, Photography & Offline Branding',
      bio: 'Shapes visual identity across social feeds, flex banners, menus, and print-ready store branding built for everyday footfall.',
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
