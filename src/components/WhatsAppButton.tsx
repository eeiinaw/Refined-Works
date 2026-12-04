import React, { useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { EnquiryType } from '../types/index';
import { buildWhatsAppUrl } from '../utils/rentalMath';

interface WhatsAppButtonProps {
  label?: string;
  defaultType?: EnquiryType;
  items?: Array<{ name: string; quantity: number }>;
  startDate?: string;
  returnDate?: string;
  estimatedTotal?: number | null;
  bookingReference?: string;
  variant?: 'primary' | 'outline';
  className?: string;
}

export function WhatsAppButton({
  label = 'WhatsApp Enquiry',
  defaultType = 'Standard Rental',
  items = [],
  startDate = '',
  returnDate = '',
  estimatedTotal = null,
  bookingReference,
  variant = 'outline',
  className = '',
}: WhatsAppButtonProps) {
  const { siteConfig } = useStore();
  const [open, setOpen] = useState(false);
  const [enquiryType, setEnquiryType] = useState<EnquiryType>(defaultType);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  const generatedHref = buildWhatsAppUrl(siteConfig.companyProfile.whatsappLink, {
    bookingReference,
    customerName,
    phone,
    email,
    startDate,
    returnDate,
    items,
    estimatedTotal,
    enquiryType,
    notes,
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
          variant === 'primary' ? 'rw-gold-btn' : 'border hover:border-[#D9A74A]/45'
        } ${className}`}
        style={
          variant === 'primary'
            ? undefined
            : {
                borderColor: 'var(--rw-border)',
                color: 'var(--rw-text)',
                backgroundColor: 'var(--rw-surface)',
              }
        }
      >
        <MessageCircle className="h-4 w-4" style={variant === 'outline' ? { color: 'var(--rw-primary)' } : undefined} />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp Enquiry Generator"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            className="rw-surface-sheen w-full max-w-lg rounded-lg border p-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--rw-surface)',
              borderColor: 'var(--rw-border)',
              color: 'var(--rw-text)',
            }}
          >
            <div className="flex items-start justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--rw-border)' }}>
              <div>
                <h2 className="font-display text-2xl font-semibold">WhatsApp Enquiry</h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Direct line: {siteConfig.companyProfile.whatsappNumber} · Identity documents & IC numbers are never included in WhatsApp messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp modal"
                className="rounded-md p-2 hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Enquiry Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Standard Rental', 'Custom Quotation', 'Long-Term Rental', 'General Enquiry'] as EnquiryType[]).map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setEnquiryType(type)}
                        className="h-10 rounded-md border px-3 text-xs font-medium text-left transition-colors"
                        style={{
                          borderColor: enquiryType === type ? 'var(--rw-primary)' : 'var(--rw-border)',
                          backgroundColor:
                            enquiryType === type ? 'rgba(217, 167, 74, 0.12)' : 'transparent',
                          color: enquiryType === type ? 'var(--rw-primary)' : 'var(--rw-text)',
                        }}
                      >
                        {type}
                      </button>
                    )
                  )}
                </div>
                {enquiryType === 'Long-Term Rental' && (
                  <p className="mt-2 text-xs" style={{ color: 'var(--rw-primary)' }}>
                    Contact for Custom Rates — weekly, monthly, or long-term production rates are arranged directly with our administrator.
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01X-XXXXXXX"
                    className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@production.com"
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Notes / Shoot Details
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Project dates, package requirements, or delivery questions..."
                  className="w-full rounded-md border bg-transparent px-3 py-2 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-10 rounded-md border px-4 text-xs font-medium"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  Cancel
                </button>
                <a
                  href={generatedHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rw-gold-btn inline-flex h-10 items-center gap-2 rounded-md px-5 text-xs font-semibold"
                >
                  <span>Open WhatsApp Chat</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
