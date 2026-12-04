import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, MessageCircle, Plus, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { PaymentInfoCard } from '../components/PaymentInfoCard';
import { RentalRatePrice } from '../components/RentalRatePrice';
import { useStore } from '../context/StoreContext';
import type { EnquiryType } from '../types/index';
import { buildWhatsAppUrl, calculateEstimate, calculateRentalDays, formatRmAmount } from '../utils/rentalMath';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function EnquiryPage() {
  const { cart, equipment, siteConfig, clearCart, navigate } = useStore();
  const today = new Date().toISOString().slice(0, 10);

  const [customerName, setCustomerName] = useState('');
  const [icPassportNumber, setIcPassportNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [rentalPurpose, setRentalPurpose] = useState('');
  const [enquiryType, setEnquiryType] = useState<EnquiryType>('Standard Rental');
  const [startDate, setStartDate] = useState(cart[0]?.startDate || today);
  const [returnDate, setReturnDate] = useState(cart[0]?.returnDate || today);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [selectedItems, setSelectedItems] = useState<Array<{ equipmentId: string; quantity: number }>>(() =>
    cart.length > 0
      ? cart.map((c) => ({ equipmentId: c.equipmentId, quantity: c.quantity }))
      : []
  );
  const [pickerId, setPickerId] = useState('');

  const [icFrontImage, setIcFrontImage] = useState<string>('');
  const [icFrontName, setIcFrontName] = useState<string>('');
  const [icBackImage, setIcBackImage] = useState<string>('');
  const [icBackName, setIcBackName] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    referenceNo: string;
    estimatedTotal: number | null;
    hasUnconfirmedRates: boolean;
    days: number;
    snapshotItems: Array<{ name: string; quantity: number }>;
  } | null>(null);

  const eqMap = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);

  const resolvedItems = useMemo(
    () =>
      selectedItems
        .map((sel) => {
          const eq = eqMap.get(sel.equipmentId);
          return eq ? { eq, quantity: sel.quantity } : null;
        })
        .filter(Boolean) as Array<{ eq: (typeof equipment)[number]; quantity: number }>,
    [selectedItems, eqMap]
  );

  const days = calculateRentalDays(startDate, returnDate);
  const estimate = calculateEstimate(
    resolvedItems.map((r) => ({ dailyRate: r.eq.dailyRate, quantity: r.quantity })),
    days
  );

  const addSelectedEquipment = () => {
    if (!pickerId) return;
    setSelectedItems((prev) => {
      const exists = prev.find((i) => i.equipmentId === pickerId);
      if (exists) {
        return prev.map((i) =>
          i.equipmentId === pickerId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { equipmentId: pickerId, quantity: 1 }];
    });
    setPickerId('');
  };

  const handleIcUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'front' | 'back'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Identity document images must be JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Identity document image must be 6MB or smaller.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (side === 'front') {
        setIcFrontImage(dataUrl);
        setIcFrontName(file.name);
      } else {
        setIcBackImage(dataUrl);
        setIcBackName(file.name);
      }
      setError(null);
    } catch {
      setError('Could not read the selected image file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (resolvedItems.length === 0) {
      setError('Please add at least one piece of equipment to your enquiry.');
      return;
    }
    if (!icFrontImage || !icBackImage) {
      setError('Please upload both IC Front and IC Back images for verification.');
      return;
    }
    if (!privacyConsent) {
      setError('Please review and accept the Privacy Notice & Identity Document Policy.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          icPassportNumber,
          phone,
          email,
          companyName,
          rentalPurpose,
          enquiryType,
          startDate,
          returnDate,
          items: resolvedItems.map((r) => ({
            equipmentId: r.eq.id,
            quantity: r.quantity,
          })),
          additionalNotes,
          privacyConsent,
          icFrontImage,
          icBackImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }

      setSubmittedResult({
        referenceNo: data.referenceNo,
        estimatedTotal: data.estimatedTotal,
        hasUnconfirmedRates: data.hasUnconfirmedRates,
        days: data.days,
        snapshotItems: resolvedItems.map((r) => ({
          name: r.eq.name,
          quantity: r.quantity,
        })),
      });
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const waHref = buildWhatsAppUrl(siteConfig.companyProfile.whatsappLink, {
      bookingReference: submittedResult.referenceNo,
      customerName,
      phone,
      email,
      startDate,
      returnDate,
      items: submittedResult.snapshotItems,
      estimatedTotal: submittedResult.estimatedTotal,
      hasUnconfirmedRates: submittedResult.hasUnconfirmedRates,
      enquiryType,
      notes: additionalNotes,
    });

    return (
      <div className="mx-auto max-w-3xl px-5 py-14 lg:px-8 space-y-8">
        <div
          className="rounded-lg border p-8 space-y-5"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 shrink-0" style={{ color: 'var(--rw-primary)' }} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
                Enquiry Recorded
              </p>
              <h1 className="font-display text-3xl font-semibold">
                Reference: <span className="font-mono-tabular">{submittedResult.referenceNo}</span>
              </h1>
            </div>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            Your rental enquiry and identity verification documents have been stored securely in private administrator-only storage. Submitting this enquiry does not automatically reserve gear until our team verifies availability and confirms your booking.
          </p>

          <div
            className="rounded-md border p-4 text-sm space-y-1.5"
            style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)' }}
          >
            <p>
              <strong>Rental Period:</strong> {startDate} to {returnDate} ({submittedResult.days} day
              {submittedResult.days > 1 ? 's' : ''})
            </p>
            <p>
              <strong>Enquiry Type:</strong> {enquiryType}
            </p>
            <p>
              <strong>Estimated Total:</strong>{' '}
              <span className="font-mono-tabular" style={{ color: 'var(--rw-primary)' }}>
                {enquiryType === 'Long-Term Rental' || submittedResult.days >= 7
                  ? 'Contact for Custom Rates'
                  : submittedResult.estimatedTotal !== null
                    ? formatRmAmount(submittedResult.estimatedTotal)
                    : 'Pending Admin Quotation'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-semibold"
              style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send Enquiry Summary via WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/equipment')}
              className="h-11 rounded-md border px-5 text-sm font-semibold"
              style={{ borderColor: 'var(--rw-border)' }}
            >
              Return to Catalogue
            </button>
          </div>

          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
            Privacy Safeguard: The generated WhatsApp summary strictly omits your IC/Passport number and identity document images.
          </p>
        </div>

        <PaymentInfoCard />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1300px] px-5 py-12 lg:px-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--rw-primary)' }}>
          Booking Request
        </p>
        <h1 className="font-display text-4xl font-semibold">Rental Enquiry Form</h1>
        <p className="max-w-2xl text-sm" style={{ color: 'var(--rw-text-muted)' }}>
          Submitting this enquiry notifies REFINED WORKS FILM SYSTEMS to verify gear availability and prepare your quotation. Enquiries do not automatically confirm bookings.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Customer & Identity Details */}
          <section
            className="rw-surface-sheen rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <h2 className="text-lg font-semibold">1. Applicant Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="enq-name" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Full Name *
                </label>
                <input
                  id="enq-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label htmlFor="enq-ic" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  IC / Passport Number *
                </label>
                <input
                  id="enq-ic"
                  type="text"
                  required
                  value={icPassportNumber}
                  onChange={(e) => setIcPassportNumber(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label htmlFor="enq-phone" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label htmlFor="enq-email" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Email Address *
                </label>
                <input
                  id="enq-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label htmlFor="enq-company" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Company / Production House (Optional)
                </label>
                <input
                  id="enq-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>

              <div>
                <label htmlFor="enq-purpose" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Rental Purpose *
                </label>
                <input
                  id="enq-purpose"
                  type="text"
                  required
                  placeholder="e.g., Commercial Shoot, Documentary, Event"
                  value={rentalPurpose}
                  onChange={(e) => setRentalPurpose(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
            </div>
          </section>

          {/* Schedule & Equipment */}
          <section
            className="rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <h2 className="text-lg font-semibold">2. Rental Period & Equipment</h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="enq-type" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Enquiry Type
                </label>
                <select
                  id="enq-type"
                  value={enquiryType}
                  onChange={(e) => setEnquiryType(e.target.value as EnquiryType)}
                  className="h-10 w-full rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  <option value="Standard Rental">Standard Rental</option>
                  <option value="Custom Quotation">Custom Quotation</option>
                  <option value="Long-Term Rental">Long-Term Rental</option>
                  <option value="General Enquiry">General Enquiry</option>
                </select>
              </div>
              <div>
                <label htmlFor="enq-start" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Rental Start Date *
                </label>
                <input
                  id="enq-start"
                  type="date"
                  required
                  min={today}
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (returnDate < e.target.value) setReturnDate(e.target.value);
                  }}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label htmlFor="enq-end" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Rental Return Date *
                </label>
                <input
                  id="enq-end"
                  type="date"
                  required
                  min={startDate || today}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
            </div>

            {(enquiryType === 'Long-Term Rental' || days >= 7) && (
              <p className="rounded-md border border-[#D9A74A]/40 bg-[#D9A74A]/10 px-4 py-2.5 text-xs">
                Weekly, monthly or long-term rentals: Contact for Custom Rates. Our administrator will prepare tailored project pricing for your production schedule.
              </p>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Add equipment to enquiry"
                  value={pickerId}
                  onChange={(e) => setPickerId(e.target.value)}
                  className="h-10 flex-1 rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  <option value="">Select equipment to add...</option>
                  {equipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.name} ({eq.categoryName})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addSelectedEquipment}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border px-4 text-xs font-semibold"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Gear</span>
                </button>
              </div>

              {resolvedItems.length > 0 && (
                <div className="divide-y rounded-md border" style={{ borderColor: 'var(--rw-border)' }}>
                  {resolvedItems.map(({ eq, quantity }) => (
                    <div key={eq.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium">{eq.name}</p>
                        <div className="pt-0.5">
                          <RentalRatePrice dailyRate={eq.dailyRate} size="sm" />
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          min={1}
                          max={20}
                          aria-label={`Quantity for ${eq.name}`}
                          value={quantity}
                          onChange={(e) =>
                            setSelectedItems((prev) =>
                              prev.map((i) =>
                                i.equipmentId === eq.id
                                  ? { ...i, quantity: Math.max(1, Number(e.target.value || 1)) }
                                  : i
                              )
                            )
                          }
                          className="h-9 w-16 rounded border bg-transparent px-2 text-center font-mono-tabular text-sm"
                          style={{ borderColor: 'var(--rw-border)' }}
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${eq.name}`}
                          onClick={() =>
                            setSelectedItems((prev) =>
                              prev.filter((i) => i.equipmentId !== eq.id)
                            )
                          }
                          className="p-1.5 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="enq-notes" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                Additional Notes
              </label>
              <textarea
                id="enq-notes"
                rows={3}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Collection time preference, lens mount requirements, or shoot location notes..."
                className="w-full rounded-md border bg-transparent px-3 py-2 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
            </div>
          </section>

          {/* Identity Document Private Upload */}
          <section
            className="rw-surface-sheen rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
              <h2 className="text-lg font-semibold">3. Private Identity Verification</h2>
            </div>

            <div
              className="rounded-md border p-4 text-xs leading-relaxed space-y-1.5"
              style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)', color: 'var(--rw-text-muted)' }}
            >
              <p>
                <strong style={{ color: 'var(--rw-text)' }}>Strict Security & Privacy Policy:</strong> Uploaded IC Front and IC Back images are stored in isolated server-side private storage accessible only to authenticated REFINED WORKS FILM SYSTEMS administrators.
              </p>
              <p>
                Identity images and IC numbers are never exposed on public URLs or WhatsApp messages, and are purged after our {siteConfig.icRetentionDays}-day retention window or earlier upon request.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-center transition-colors hover:border-[#D9A74A]"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <Upload className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
                <span className="text-xs font-semibold">
                  {icFrontName ? `Selected: ${icFrontName}` : 'Upload IC Front Image *'}
                </span>
                <span className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  JPEG, PNG, or WebP (Max 6MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleIcUpload(e, 'front')}
                  className="sr-only"
                />
              </label>

              <label
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-center transition-colors hover:border-[#D9A74A]"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <Upload className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
                <span className="text-xs font-semibold">
                  {icBackName ? `Selected: ${icBackName}` : 'Upload IC Back Image *'}
                </span>
                <span className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  JPEG, PNG, or WebP (Max 6MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleIcUpload(e, 'back')}
                  className="sr-only"
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#D9A74A]"
              />
              <span style={{ color: 'var(--rw-text-muted)' }}>
                I consent to REFINED WORKS FILM SYSTEMS collecting and privately storing my identity verification details solely for equipment rental verification in accordance with the{' '}
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="underline"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>
          </section>

          {error && (
            <div className="flex items-center gap-2 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rw-gold-btn h-12 w-full rounded-md text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Submitting Secure Enquiry...' : 'Submit Rental Enquiry'}
          </button>
        </div>

        {/* Right Sidebar: Estimate + Payment Info */}
        <div className="space-y-6 lg:col-span-4">
          <div
            className="rw-surface-sheen rounded-lg border p-6 space-y-4"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <h2 className="font-display text-2xl font-semibold">Enquiry Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--rw-text-muted)' }}>Duration</span>
                <span className="font-mono-tabular">{days} day{days > 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--rw-text-muted)' }}>Items Selected</span>
                <span className="font-mono-tabular">{resolvedItems.length}</span>
              </div>
              <div className="flex justify-between border-t pt-3 font-semibold" style={{ borderColor: 'var(--rw-border)' }}>
                <span>Estimated Rental</span>
                <span className="font-mono-tabular text-right" style={{ color: 'var(--rw-primary)' }}>
                  {enquiryType === 'Long-Term Rental' || days >= 7
                    ? 'Contact for Custom Rates'
                    : estimate.estimatedTotal !== null
                      ? formatRmAmount(estimate.estimatedTotal)
                      : 'Quotation Required'}
                </span>
              </div>
              <p className="text-[11px]" style={{ color: 'var(--rw-text-muted)' }}>
                Weekly, monthly or long-term rentals: Contact for Custom Rates.
              </p>
            </div>
          </div>

          <PaymentInfoCard />
        </div>
      </form>
    </div>
  );
}
