import React, { useState } from 'react';
import { ChevronDown, Lock, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { PaymentInfoCard } from '../components/PaymentInfoCard';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/assetUrl';

export function AboutPage() {
  const { siteConfig, activeTheme, navigate } = useStore();
  const profile = siteConfig.companyProfile;

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8 space-y-10">
      <div className="border-b pb-8 space-y-4" style={{ borderColor: 'var(--rw-border)' }}>
        <img
          src={resolveAssetUrl(activeTheme.logoUrl)}
          alt={profile.brandName}
          referrerPolicy="no-referrer"
          className="h-12 w-auto object-contain"
        />
        <h1 className="font-display text-4xl font-semibold sm:text-5xl">About Us</h1>
        <p className="max-w-3xl text-base leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
          {profile.aboutSummary}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div
          className="rw-surface-sheen rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--rw-primary)' }}>
            Our Mission
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            {profile.mission}
          </p>
        </div>

        <div
          className="rw-surface-sheen rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--rw-primary)' }}>
            Our Vision
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            {profile.vision}
          </p>
        </div>
      </div>

      {profile.companyHistory && (
        <div
          className="rw-surface-sheen rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="font-display text-2xl font-semibold">Company Background</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            {profile.companyHistory}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('/equipment')}
          className="rw-gold-btn h-11 rounded-md px-6 text-sm font-semibold"
        >
          Browse Equipment
        </button>
        <button
          type="button"
          onClick={() => navigate('/company-profile')}
          className="h-11 rounded-md border px-6 text-sm font-semibold transition-colors hover:border-[#D9A74A]/45"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          View Company Profile
        </button>
      </div>
    </div>
  );
}

export function CompanyProfilePage() {
  const { siteConfig } = useStore();
  const profile = siteConfig.companyProfile;

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Corporate Overview
        </p>
        <h1 className="font-display text-4xl font-semibold">Company Profile</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div
          className="rounded-lg border p-6 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="text-lg font-semibold">Business Information</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Trading Name</dt>
              <dd className="font-medium">{profile.brandName}</dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Tagline</dt>
              <dd className="font-medium">{profile.tagline}</dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Registration Number</dt>
              <dd className="font-medium">
                {profile.registrationNo || 'Editable in Admin Company Profile'}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Operating Hours</dt>
              <dd className="font-medium">
                {profile.businessHours || 'By confirmed appointment & production schedule'}
              </dd>
            </div>
          </dl>
        </div>

        <div
          className="rounded-lg border p-6 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="text-lg font-semibold">Location & Contact</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>WhatsApp / Telephone</dt>
              <dd className="font-mono-tabular font-medium">{profile.whatsappNumber}</dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Email Address</dt>
              <dd className="font-medium">
                {profile.email || 'Editable in Admin Company Profile'}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Address</dt>
              <dd className="font-medium">
                {profile.address || 'Editable in Admin Company Profile'}
              </dd>
            </div>
            {profile.googleMapsUrl && (
              <div>
                <a
                  href={profile.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Open in Google Maps</span>
                </a>
              </div>
            )}
          </dl>
        </div>
      </div>

      <PaymentInfoCard />
    </div>
  );
}

export function RentalGuidePage() {
  const { navigate } = useStore();
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Step-by-Step
        </p>
        <h1 className="font-display text-4xl font-semibold">Rental Guide</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {[
          {
            title: '01. Browse & Build Equipment List',
            text: 'Explore the Equipment Catalogue, check specifications and included items, and add your required gear with shoot dates into the Shopping Cart.',
          },
          {
            title: '02. Submit Rental Enquiry & Identity Docs',
            text: 'Complete the Rental Enquiry Form including IC/Passport details and private front/back images. Submitting an enquiry does not automatically confirm a booking.',
          },
          {
            title: '03. Payment Page & Manual Bank Transfer',
            text: 'Proceed to the Payment Information page to review your rental charges, optional deposit, and official bank details, then complete your transfer and confirm payment submission.',
          },
          {
            title: '04. Continue to WhatsApp & Admin Verification',
            text: 'After confirming payment submission, click Continue to WhatsApp to notify our administrator for manual payment verification and final booking confirmation.',
          },
        ].map((step) => (
          <div
            key={step.title}
            className="rounded-lg border p-6 space-y-2"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <h2 className="text-lg font-semibold" style={{ color: 'var(--rw-primary)' }}>
              {step.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
              {step.text}
            </p>
          </div>
        ))}
      </div>

      <PaymentInfoCard />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('/enquiry')}
          className="rw-gold-btn h-11 rounded-md px-6 text-sm font-semibold"
        >
          Proceed to Rental Enquiry
        </button>
        <button
          type="button"
          onClick={() => navigate('/equipment')}
          className="h-11 rounded-md border px-6 text-sm font-semibold"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          Browse Equipment
        </button>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { siteConfig } = useStore();
  const profile = siteConfig.companyProfile;

  const sections = [
    { title: '1. General Rental Terms', content: profile.rentalTerms },
    { title: '2. Cancellation & Refund Policy', content: profile.cancellationPolicy },
    { title: '3. Damage & Loss Policy', content: profile.damageLossPolicy },
    { title: '4. Late Return Policy', content: profile.lateReturnPolicy },
  ];

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Policies
        </p>
        <h1 className="font-display text-4xl font-semibold">Rental Terms & Conditions</h1>
      </div>

      <div className="space-y-5">
        {sections.map((sec) => (
          <section
            key={sec.title}
            className="rounded-lg border p-6 space-y-2"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <h2 className="text-lg font-semibold" style={{ color: 'var(--rw-primary)' }}>
              {sec.title}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
              {sec.content}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function FaqPage() {
  const { siteConfig } = useStore();
  const faqs = siteConfig.companyProfile.faqItems;
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  return (
    <div className="mx-auto max-w-[960px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Support
        </p>
        <h1 className="font-display text-4xl font-semibold">Frequently Asked Questions</h1>
      </div>

      <div className="space-y-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="rounded-lg border"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <div
                  className="border-t px-6 py-4 text-sm leading-relaxed"
                  style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}
                >
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { siteConfig } = useStore();
  const profile = siteConfig.companyProfile;

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Get in Touch
        </p>
        <h1 className="font-display text-4xl font-semibold">Contact Us</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div
          className="rounded-lg border p-6 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="text-lg font-semibold">Direct Production Desk</h2>
          <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            For standard rentals, custom quotations, or weekly, monthly and long-term production packages (Contact for Custom Rates):
          </p>
          <div className="space-y-2 text-sm">
            <p>
              <strong>WhatsApp / Phone:</strong>{' '}
              <span className="font-mono-tabular" style={{ color: 'var(--rw-primary)' }}>
                {profile.whatsappNumber}
              </span>
            </p>
            {profile.email && (
              <p>
                <strong>Email:</strong> {profile.email}
              </p>
            )}
            {profile.address && (
              <p>
                <strong>Location:</strong> {profile.address}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={`${profile.whatsappLink}?text=${encodeURIComponent(
                'Hello REFINED WORKS FILM SYSTEMS, I have a general enquiry.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-semibold"
              style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp {profile.whatsappNumber}</span>
            </a>
            <WhatsAppButton label="Custom / Long-Term Quote" defaultType="Long-Term Rental" />
          </div>
        </div>

        <PaymentInfoCard />
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  const { siteConfig } = useStore();

  return (
    <div className="mx-auto max-w-[960px] px-5 py-12 lg:px-8 space-y-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
          Data Protection
        </p>
        <h1 className="font-display text-4xl font-semibold">Privacy Policy</h1>
      </div>

      <div className="space-y-6">
        <section
          className="rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
            <h2 className="text-lg font-semibold">1. Identity Document Protection</h2>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            IC/Passport numbers and uploaded identity card images (front and back) are collected strictly for equipment security verification. All uploaded identity files are stored in isolated server-side private storage outside public web directories and are accessible only by authenticated administrators.
          </p>
        </section>

        <section
          className="rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
            <h2 className="text-lg font-semibold">2. WhatsApp & Public URL Safeguards</h2>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            REFINED WORKS FILM SYSTEMS never exposes IC numbers, identity document images, or residential addresses in public URLs or prefilled WhatsApp enquiry messages.
          </p>
        </section>

        <section
          className="rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h2 className="text-lg font-semibold">3. Data Retention & Deletion Policy</h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            Identity verification documents are retained for up to{' '}
            <strong className="font-mono-tabular" style={{ color: 'var(--rw-text)' }}>
              {siteConfig.icRetentionDays} days
            </strong>{' '}
            after enquiry submission or until the rental is fully settled, after which administrators can permanently purge the stored document files. Customers may also request earlier deletion after equipment return is cleared.
          </p>
        </section>
      </div>
    </div>
  );
}
