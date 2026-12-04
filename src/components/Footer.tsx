import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, activeTheme, siteConfig } = useStore();
  const profile = siteConfig.companyProfile;

  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer
      className="relative mt-24 border-t"
      style={{
        backgroundColor: 'var(--rw-surface)',
        borderColor: 'var(--rw-border)',
      }}
    >
      <div className="rw-gold-divider w-full" aria-hidden="true" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8">
        <div
          className={`grid gap-10 ${
            activeTheme.footerLayout === 'compact'
              ? 'md:grid-cols-3'
              : 'md:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          <div className="space-y-4">
            <img
              src={activeTheme.logoUrl}
              alt="REFINED WORKS FILM SYSTEMS"
              referrerPolicy="no-referrer"
              className="h-10 w-auto object-contain"
            />
            <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
              {profile.aboutSummary}
            </p>
            <a
              href={`${profile.whatsappLink}?text=${encodeURIComponent(
                'Hello REFINED WORKS FILM SYSTEMS, I would like to enquire about equipment rental.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rw-gold-btn inline-flex h-10 items-center gap-2 rounded-md px-4 text-xs font-semibold whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp {profile.whatsappNumber}</span>
            </a>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold tracking-wide" style={{ color: 'var(--rw-text)' }}>
              Rental Catalogue
            </h3>
            <ul className="space-y-2 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
              <li>
                <a href="/equipment" onClick={go('/equipment')} className="hover:underline">
                  All Equipment
                </a>
              </li>
              <li>
                <a href="/categories" onClick={go('/categories')} className="hover:underline">
                  Equipment Categories
                </a>
              </li>
              <li>
                <a href="/cart" onClick={go('/cart')} className="hover:underline">
                  Shopping Cart
                </a>
              </li>
              <li>
                <a href="/enquiry" onClick={go('/enquiry')} className="hover:underline">
                  Rental Enquiry Form
                </a>
              </li>
              <li>
                <a href="/rental-guide" onClick={go('/rental-guide')} className="hover:underline">
                  Rental Guide
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold tracking-wide" style={{ color: 'var(--rw-text)' }}>
              Company & Policies
            </h3>
            <ul className="space-y-2 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
              <li>
                <a href="/about" onClick={go('/about')} className="hover:underline">
                  About Us
                </a>
              </li>
              <li>
                <a href="/company-profile" onClick={go('/company-profile')} className="hover:underline">
                  Company Profile
                </a>
              </li>
              <li>
                <a href="/terms" onClick={go('/terms')} className="hover:underline">
                  Rental Terms & Conditions
                </a>
              </li>
              <li>
                <a href="/faq" onClick={go('/faq')} className="hover:underline">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a href="/privacy" onClick={go('/privacy')} className="hover:underline">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>

          {activeTheme.footerLayout !== 'compact' && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold tracking-wide" style={{ color: 'var(--rw-text)' }}>
                Operations & Support
              </h3>
              <ul className="space-y-2 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                <li>
                  <a href="/contact" onClick={go('/contact')} className="hover:underline">
                    Contact Us
                  </a>
                </li>
                <li>WhatsApp: {profile.whatsappNumber}</li>
                {profile.email && <li>Email: {profile.email}</li>}
                {profile.cityState && <li>Location: {profile.cityState}</li>}
                <li>
                  <a
                    href="/admin"
                    onClick={go('/admin')}
                    className="font-medium hover:underline"
                    style={{ color: 'var(--rw-primary)' }}
                  >
                    Administrator Portal
                  </a>
                </li>
              </ul>
              <div className="flex flex-wrap gap-3 pt-1 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                {profile.instagramUrl && (
                  <a href={profile.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    Instagram
                  </a>
                )}
                {profile.facebookUrl && (
                  <a href={profile.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    Facebook
                  </a>
                )}
                {profile.youtubeUrl && (
                  <a href={profile.youtubeUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    YouTube
                  </a>
                )}
                {profile.tiktokUrl && (
                  <a href={profile.tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    TikTok
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div
          className="mt-12 flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between"
          style={{
            borderColor: 'var(--rw-border)',
            color: 'var(--rw-text-muted)',
          }}
        >
          <p>
            © {new Date().getFullYear()} {profile.brandName}. {profile.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {activeTheme.footerLayout === 'compact' && (
              <a
                href="/admin"
                onClick={go('/admin')}
                className="font-medium hover:underline"
                style={{ color: 'var(--rw-primary)' }}
              >
                Administrator Portal
              </a>
            )}
            <span className="font-mono-tabular">{siteConfig.domainUrl}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
