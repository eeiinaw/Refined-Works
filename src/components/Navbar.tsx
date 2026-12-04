import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/assetUrl';

export function Navbar() {
  const { route, navigate, cart, activeTheme, siteConfig } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const primaryLinks = [
    { label: 'Home', path: '/' },
    { label: 'Equipment', path: '/equipment' },
    { label: 'Categories', path: '/categories' },
    { label: 'Rental Guide', path: '/rental-guide' },
    { label: 'About', path: '/about' },
  ];

  const secondaryLinks = [
    { label: 'Company Profile', path: '/company-profile' },
    { label: 'Terms & Conditions', path: '/terms' },
    { label: 'FAQ', path: '/faq' },
    { label: 'Contact Us', path: '/contact' },
    { label: 'Privacy Policy', path: '/privacy' },
    { label: 'Admin Dashboard', path: '/admin' },
  ];

  const go = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header
      className="rw-glass sticky top-0 z-40 border-b transition-colors"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--rw-bg) 86%, transparent)',
        borderColor: 'var(--rw-border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-5 lg:px-8">
        {/* Zone 1: Official Brand Wordmark (Single Element) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          aria-label={siteConfig.companyProfile.brandName}
          className="flex items-center shrink-0 whitespace-nowrap transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <img
            src={resolveAssetUrl(activeTheme.logoUrl)}
            alt="REFINED WORKS FILM SYSTEMS"
            referrerPolicy="no-referrer"
            className="h-9 w-auto object-contain"
          />
        </a>

        {/* Zone 2: 5 Concise Single-Line Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {primaryLinks.map((link) => {
            const active =
              link.path === '/'
                ? route === '/'
                : route === link.path || route.startsWith(`${link.path}/`);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  go(link.path);
                }}
                className="whitespace-nowrap shrink-0 py-1.5 transition-colors hover:text-[#E8C067]"
                style={{
                  color: active ? 'var(--rw-primary)' : 'var(--rw-text-muted)',
                  borderBottom: active ? '1.5px solid var(--rw-primary)' : '1.5px solid transparent',
                }}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Action Cluster (Cart + Primary CTA + Mobile Drawer Trigger) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('/cart')}
            aria-label={`Shopping Cart (${cartCount} items)`}
            className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:border-[#D9A74A]/45"
            style={{
              borderColor: 'var(--rw-border)',
              color: 'var(--rw-text)',
              backgroundColor: 'var(--rw-surface)',
            }}
          >
            <ShoppingBag className="h-4 w-4" style={{ color: 'var(--rw-primary)' }} />
            <span className="tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => go('/enquiry')}
            className="rw-gold-btn hidden sm:inline-flex h-10 items-center justify-center rounded-md px-4 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0"
          >
            Rental Enquiry
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border md:hidden"
            style={{
              borderColor: 'var(--rw-border)',
              color: 'var(--rw-text)',
            }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Full Directory Drawer */}
      {mobileOpen && (
        <div
          className="border-t px-5 py-6 md:hidden"
          style={{
            backgroundColor: 'var(--rw-surface)',
            borderColor: 'var(--rw-border)',
          }}
        >
          <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-3 text-sm">
            {[...primaryLinks, { label: 'Shopping Cart', path: '/cart' }, { label: 'Rental Enquiry', path: '/enquiry' }, ...secondaryLinks].map(
              (item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    go(item.path);
                  }}
                  className="rounded-md px-3 py-2.5 font-medium transition-colors"
                  style={{
                    color: route === item.path ? 'var(--rw-primary)' : 'var(--rw-text)',
                    backgroundColor:
                      route === item.path ? 'rgba(217, 167, 74, 0.08)' : 'transparent',
                  }}
                >
                  {item.label}
                </a>
              )
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
