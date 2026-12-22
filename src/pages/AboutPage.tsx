import { ArrowRight, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';
import { AppLink } from '../lib/router.tsx';

export function AboutPage() {
  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430]">
      <section className="border-b border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              About TrieSolver · {SITE_CONFIG.location} · {SITE_CONFIG.serviceCoverage}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
              Practical clarity for digital growth and offline branding
            </h1>
            <p className="font-serif-quote italic text-lg text-slate-600 dark:text-[#9aa5c0]">
              “{SITE_CONFIG.logoTagline}”
            </p>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
              TrieSolver started in Silchar with one simple observation: business owners rarely
              need complicated jargon or pricey retainers. Whether local or Pan-India, they need
              accurate Google Maps listings, clean websites they actually own, steady social
              presence, and print designs that look sharp on the street.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <AppLink
                href="/start"
                className="min-h-[44px] px-5 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Start a conversation</span>
                <ArrowRight className="w-4 h-4" />
              </AppLink>
              <AppLink
                href="/how-we-work"
                className="min-h-[44px] px-5 rounded-lg border border-slate-200 dark:border-[#22346a] text-sm font-medium inline-flex items-center"
              >
                See how we work
              </AppLink>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#22346a] h-full min-h-[280px]">
              <img
                src="/src/assets/images/about_silchar_studio_1797412447619.jpg"
                alt="TrieSolver co-founders collaborating on local business strategy in Silchar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Leadership Team */}
      <section className="py-16 border-b border-slate-200 dark:border-[#22346a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
              Meet the three co-founders
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
              Every client enquiry is assigned directly to one of us—or to the team together when
              digital and offline work overlap.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SITE_CONFIG.leadership.map((founder) => (
              <div
                key={founder.id}
                className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-[#0d7f7c] dark:bg-[#2dd4bf] text-white dark:text-[#0b1430] text-xl font-extrabold flex items-center justify-center shrink-0">
                    {founder.monogram}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0f1b3d] dark:text-[#e6edf7]">
                      {founder.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
                      {founder.role}
                    </p>
                  </div>
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-[#e6edf7]">
                  Focus: {founder.focus}
                </p>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-[#9aa5c0]">
                  {founder.bio}
                </p>
                <a
                  href={`https://wa.me/${founder.whatsapp}?text=${encodeURIComponent(
                    SITE_CONFIG.whatsappPrefill,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf] inline-flex items-center gap-2 hover:border-[#0d7f7c] dark:hover:border-[#2dd4bf]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span className="font-mono-tabular">WhatsApp {founder.whatsappDisplay}</span>
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Silchar Roots & Promise */}
      <section className="py-14 bg-white dark:bg-[#0f1b3d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-6 space-y-2.5">
            <MapPin className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf]" />
            <h3 className="text-lg font-bold">We Support Local & Pan-India Businesses</h3>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0] leading-relaxed">
              Whether you run a local clinic, cafe, coaching centre, or a growing brand anywhere in
              India, we meet in person in Silchar or collaborate remotely over WhatsApp during{' '}
              {SITE_CONFIG.businessHours}.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] p-6 space-y-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf]" />
            <h3 className="text-lg font-bold">Plain Terms & Honest Expectations</h3>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0] leading-relaxed">
              We never promise overnight rankings or sell fake reviews. We focus on accurate search
              setup, clear branding, reliable files, and support you can actually reach.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
