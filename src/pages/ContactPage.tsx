import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle } from 'lucide-react';
import { SITE_CONFIG } from '../config/site.ts';

export function ContactPage() {
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState<string>('Restaurant');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refId, setRefId] = useState<string | null>(null);

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: name.trim(),
          businessName: business.trim(),
          phoneWhatsapp: phone.trim(),
          email: email.trim(),
          addressArea: 'Silchar, Assam',
          preferredChannel: 'WhatsApp',
          businessType,
          servicesSelected: ['Strategy & Consultation'],
          preferredPackage: 'Custom Quote',
          mainGoal: 'Quick contact enquiry',
          problemFirst: message.trim(),
          consentAccuracy: true,
          consentTerms: true,
          typedSignature: name.trim(),
          signatureDate: new Date().toISOString().split('T')[0],
          website_hp: '',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not send message.');
      setRefId(json.refId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit.');
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappHref = `${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
    SITE_CONFIG.whatsappPrefill,
  )}`;

  return (
    <div className="bg-[#f5f8fb] dark:bg-[#0b1430] py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#0d7f7c] dark:text-[#2dd4bf]">
              Contact TrieSolver
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#0f1b3d] dark:text-[#e6edf7]">
              Reach us in Silchar during business hours
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
              Have a quick question about a package, offline print size, or existing Google profile?
              Drop a message or reach us on WhatsApp.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Location</p>
                <p className="text-slate-600 dark:text-[#9aa5c0]">{SITE_CONFIG.location}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Business Hours</p>
                <p className="text-slate-600 dark:text-[#9aa5c0]">{SITE_CONFIG.businessHours}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0d7f7c] dark:text-[#2dd4bf] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Email & Social</p>
                <p className="text-slate-600 dark:text-[#9aa5c0]">
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="text-[#0d7f7c] dark:text-[#2dd4bf] hover:underline"
                  >
                    {SITE_CONFIG.email}
                  </a>
                </p>
                <p className="text-xs text-slate-500 dark:text-[#7480a8] mt-0.5">
                  Instagram: {SITE_CONFIG.instagram} · Facebook: {SITE_CONFIG.facebook}
                </p>
              </div>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-4 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] font-semibold text-sm inline-flex items-center justify-center gap-2 mt-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Right Quick Contact Form */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#22346a] bg-white dark:bg-[#0f1b3d] p-6 sm:p-8">
          {refId ? (
            <div className="space-y-3 py-6">
              <div className="flex items-center gap-2.5 text-[#0d7f7c] dark:text-[#2dd4bf] font-bold text-lg">
                <CheckCircle2 className="w-6 h-6" />
                <span>Message received — Ref {refId}</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-[#9aa5c0]">
                Thank you, {name}. We logged your enquiry under {refId} and sent a confirmation to{' '}
                {email}. Remember never to send passwords or OTPs by email or chat.
              </p>
            </div>
          ) : (
            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <h2 className="text-xl font-bold">Send a quick message</h2>
              {error && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Your Name *</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Business Name *</label>
                  <input
                    required
                    type="text"
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Mobile / WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm font-mono-tabular"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Business Category</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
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
                <label className="text-xs font-semibold">How can we help? *</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Briefly describe what you need (no passwords or OTPs)..."
                  className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-[#22346a] bg-[#f5f8fb] dark:bg-[#162550] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 rounded-lg bg-[#0d7f7c] text-white dark:bg-[#2dd4bf] dark:text-[#0b1430] text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
