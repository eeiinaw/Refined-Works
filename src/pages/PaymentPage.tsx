import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  Lock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { RentalRatePrice } from '../components/RentalRatePrice';
import { useStore } from '../context/StoreContext';
import { buildPaymentWhatsAppUrl, formatRmAmount } from '../utils/rentalMath';

export function PaymentPage() {
  const { pendingPayment, setPendingPayment, siteConfig, isStaticHosting, navigate } = useStore();
  const bank = siteConfig.bankSettings;
  const today = new Date().toISOString().slice(0, 10);

  const [copied, setCopied] = useState(false);
  const [paymentMade, setPaymentMade] = useState<boolean>(pendingPayment?.paymentSubmitted ?? false);
  const [paymentDate, setPaymentDate] = useState<string>(pendingPayment?.paymentDate || today);
  const [transactionRef, setTransactionRef] = useState<string>(pendingPayment?.transactionRef || '');
  const [amountTransferred, setAmountTransferred] = useState<string>(() => {
    if (pendingPayment?.amountTransferred !== null && pendingPayment?.amountTransferred !== undefined) {
      return String(pendingPayment.amountTransferred);
    }
    if (pendingPayment?.totalAmountPayable !== null && pendingPayment?.totalAmountPayable !== undefined) {
      return String(pendingPayment.totalAmountPayable);
    }
    return '';
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pendingPayment) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center space-y-5">
        <div
          className="rw-surface-sheen rounded-lg border p-10 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <Landmark className="mx-auto h-10 w-10" style={{ color: 'var(--rw-primary)' }} />
          <h1 className="font-display text-3xl font-semibold">Payment Information</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            Please complete the Rental Enquiry Form first so we can generate your booking reference and rental summary before payment submission.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/enquiry')}
              className="rw-gold-btn h-11 rounded-md px-6 text-sm font-semibold"
            >
              Go to Rental Enquiry Form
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
      </div>
    );
  }

  const hasBankAccount = Boolean(bank.accountNumber.trim());
  const isLongTerm = pendingPayment.enquiryType === 'Long-Term Rental' || pendingPayment.days >= 7;
  const totalUnits = pendingPayment.items.reduce((sum, i) => sum + Math.max(1, i.quantity), 0);

  const handleCopyAccount = async () => {
    if (!hasBankAccount) return;
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!paymentMade) {
      setError('Please check "Payment Made" to confirm you have completed your manual bank transfer.');
      return;
    }
    if (!paymentDate) {
      setError('Please select the Payment Date.');
      return;
    }
    const parsedAmount = Number(amountTransferred);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid Amount Transferred in RM.');
      return;
    }

    try {
      setSubmitting(true);
      if (!isStaticHosting && !pendingPayment.enquiryId.startsWith('local-')) {
        const res = await fetch(`/api/enquiries/${pendingPayment.enquiryId}/confirm-payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referenceNo: pendingPayment.referenceNo,
            paymentMade: true,
            paymentDate,
            transactionRef: transactionRef.trim(),
            amountTransferred: parsedAmount,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not confirm payment submission.');
        }
      }

      setPendingPayment({
        ...pendingPayment,
        status: 'Payment Submitted',
        paymentSubmitted: true,
        paymentDate,
        transactionRef: transactionRef.trim(),
        amountTransferred: Number(parsedAmount.toFixed(2)),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save payment confirmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = pendingPayment.paymentSubmitted
    ? buildPaymentWhatsAppUrl(
        siteConfig.companyProfile.whatsappLink || 'https://wa.me/601131648812',
        {
          bookingReference: pendingPayment.referenceNo,
          customerName: pendingPayment.customerName,
          phone: pendingPayment.phone,
          startDate: pendingPayment.startDate,
          returnDate: pendingPayment.returnDate,
          items: pendingPayment.items.map((i) => ({ name: i.name, quantity: i.quantity })),
          totalAmountPayable: pendingPayment.totalAmountPayable,
          amountTransferred: pendingPayment.amountTransferred,
          paymentDate: pendingPayment.paymentDate,
          transactionRef: pendingPayment.transactionRef,
          enquiryType: pendingPayment.enquiryType,
        }
      )
    : null;

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--rw-border)' }}>
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--rw-primary)' }}>
            Step 2 of 3 · Payment & Bank Transfer
          </p>
          <h1 className="font-display text-4xl font-semibold">Payment Information</h1>
          <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            Booking Reference:{' '}
            <strong className="font-mono-tabular" style={{ color: 'var(--rw-primary)' }}>
              {pendingPayment.referenceNo}
            </strong>{' '}
            · Status: <strong style={{ color: 'var(--rw-text)' }}>{pendingPayment.status}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/equipment')}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-semibold"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Booking Summary + Bank Account Details */}
        <div className="space-y-6 lg:col-span-7">
          {/* Booking Summary */}
          <section
            className="rw-surface-sheen rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--rw-border)' }}>
              <h2 className="font-display text-2xl font-semibold">Booking Summary</h2>
              <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--rw-primary)' }}>
                {pendingPayment.referenceNo}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Booking Reference</p>
                <p className="mt-0.5 font-mono-tabular font-semibold" style={{ color: 'var(--rw-primary)' }}>
                  {pendingPayment.referenceNo}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Customer Name</p>
                <p className="mt-0.5 font-medium">{pendingPayment.customerName}</p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Rental Period</p>
                <p className="mt-0.5 font-mono-tabular">
                  {pendingPayment.startDate} to {pendingPayment.returnDate} ({pendingPayment.days} day
                  {pendingPayment.days > 1 ? 's' : ''})
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Quantity</p>
                <p className="mt-0.5 font-mono-tabular font-medium">
                  {totalUnits} unit{totalUnits > 1 ? 's' : ''} ({pendingPayment.items.length} item
                  {pendingPayment.items.length > 1 ? 's' : ''})
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-text-muted)' }}>
                Selected Equipment
              </p>
              <div className="divide-y rounded-md border" style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)' }}>
                {pendingPayment.items.map((item) => (
                  <div key={item.equipmentId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <div className="pt-0.5">
                        <RentalRatePrice dailyRate={item.dailyRate} size="sm" />
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold">
                      Qty: {item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t pt-4 text-sm" style={{ borderColor: 'var(--rw-border)' }}>
              <div className="flex justify-between">
                <span style={{ color: 'var(--rw-text-muted)' }}>Rental Charges</span>
                <span className="font-mono-tabular font-medium">
                  {isLongTerm
                    ? 'Contact for Custom Rates'
                    : pendingPayment.rentalCharges !== null
                      ? formatRmAmount(pendingPayment.rentalCharges)
                      : 'Pending Admin Quotation'}
                </span>
              </div>

              {pendingPayment.depositAmount !== null && (
                <div className="flex justify-between">
                  <span style={{ color: 'var(--rw-text-muted)' }}>Deposit (Configured)</span>
                  <span className="font-mono-tabular font-medium">
                    {formatRmAmount(pendingPayment.depositAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between border-t pt-3 text-base font-semibold" style={{ borderColor: 'var(--rw-border)' }}>
                <span>Total Amount Payable</span>
                <span className="font-mono-tabular" style={{ color: 'var(--rw-primary)' }}>
                  {isLongTerm
                    ? 'Contact for Custom Rates'
                    : pendingPayment.totalAmountPayable !== null
                      ? formatRmAmount(pendingPayment.totalAmountPayable)
                      : 'Pending Admin Quotation'}
                </span>
              </div>
            </div>
          </section>

          {/* Bank Details & Instructions */}
          <section
            className="rw-surface-sheen rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--rw-border)' }}>
              <div className="flex items-center gap-2.5">
                <Landmark className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
                <h2 className="font-display text-2xl font-semibold">Manual Bank Transfer Details</h2>
              </div>
              <span className="text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                Admin Configured
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Bank Name</p>
                <p className="mt-1 font-semibold">
                  {bank.bankName || 'Pending admin configuration'}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Account Holder</p>
                <p className="mt-1 font-semibold">
                  {bank.accountHolder || 'Pending admin configuration'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Account Number</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <span className="font-mono-tabular text-lg font-semibold" style={{ color: 'var(--rw-primary)' }}>
                    {bank.accountNumber || 'Not yet set'}
                  </span>
                  {hasBankAccount && (
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors hover:border-[#D9A74A]/50"
                      style={{ borderColor: 'var(--rw-border)' }}
                    >
                      {copied ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--rw-primary)' }} /> : <Copy className="h-3.5 w-3.5" style={{ color: 'var(--rw-primary)' }} />}
                      <span>{copied ? 'Account Number Copied' : 'Copy Account Number'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div
              className="rounded-md border p-4 space-y-1.5 text-xs leading-relaxed"
              style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)', color: 'var(--rw-text-muted)' }}
            >
              <p className="font-semibold" style={{ color: 'var(--rw-text)' }}>
                Payment Instructions
              </p>
              <p>{bank.paymentInstructions}</p>
            </div>
          </section>
        </div>

        {/* Right: Payment Confirmation & Post-Confirmation WhatsApp Button */}
        <div className="space-y-6 lg:col-span-5">
          <section
            className="rw-surface-sheen rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center gap-2.5 border-b pb-4" style={{ borderColor: 'var(--rw-border)' }}>
              <ShieldCheck className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
              <h2 className="font-display text-2xl font-semibold">Payment Confirmation</h2>
            </div>

            <div
              className="rounded-md border p-4 text-xs leading-relaxed"
              style={{
                borderColor: 'color-mix(in srgb, var(--rw-primary) 35%, transparent)',
                backgroundColor: 'rgba(217, 167, 74, 0.08)',
              }}
            >
              Please ensure your payment has been made before continuing to WhatsApp. Your booking is subject to payment verification and administrator approval.
            </div>

            {!pendingPayment.paymentSubmitted ? (
              <form onSubmit={handleConfirmPayment} className="space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3.5 text-sm" style={{ borderColor: 'var(--rw-border)' }}>
                  <input
                    id="payment-made-checkbox"
                    type="checkbox"
                    checked={paymentMade}
                    onChange={(e) => setPaymentMade(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#D9A74A]"
                  />
                  <span>
                    <strong className="block text-sm">Payment Made *</strong>
                    <span className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                      I confirm that I have completed the manual bank transfer for this rental enquiry.
                    </span>
                  </span>
                </label>

                <div>
                  <label htmlFor="payment-date" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                    Payment Date *
                  </label>
                  <input
                    id="payment-date"
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>

                <div>
                  <label htmlFor="payment-amount" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                    Amount Transferred (RM) *
                  </label>
                  <input
                    id="payment-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="e.g., 250.00"
                    value={amountTransferred}
                    onChange={(e) => setAmountTransferred(e.target.value)}
                    className="h-10 w-full rounded-md border bg-transparent px-3 font-mono-tabular text-sm"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>

                <div>
                  <label htmlFor="payment-ref" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                    Transaction Reference (Optional)
                  </label>
                  <input
                    id="payment-ref"
                    type="text"
                    placeholder="Bank transfer reference / DuitNow ID"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="rw-gold-btn h-11 w-full rounded-md text-sm font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Recording Payment Submission...' : 'Confirm Payment Submission'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div
                  className="rounded-md border p-4 space-y-2 text-sm"
                  style={{ borderColor: 'color-mix(in srgb, var(--rw-primary) 40%, transparent)', backgroundColor: 'var(--rw-bg)' }}
                >
                  <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--rw-primary)' }}>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Payment Submission Recorded</span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    Payment Status: <strong style={{ color: 'var(--rw-text)' }}>Awaiting Admin Verification</strong>
                  </p>
                  <p className="text-xs font-mono-tabular" style={{ color: 'var(--rw-text-muted)' }}>
                    Payment Date: {pendingPayment.paymentDate} · Amount:{' '}
                    {pendingPayment.amountTransferred !== null
                      ? formatRmAmount(pendingPayment.amountTransferred)
                      : '—'}
                    {pendingPayment.transactionRef ? ` · Ref: ${pendingPayment.transactionRef}` : ''}
                  </p>
                </div>

                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rw-gold-btn flex h-12 w-full items-center justify-center gap-2 rounded-md text-sm font-semibold"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Continue to WhatsApp</span>
                  </a>
                )}

                <p className="text-xs leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                  Clicking Continue to WhatsApp opens <strong>601131648812</strong> with your Booking Reference, Equipment List, Rental Period, Total Amount, Payment Date, Transaction Reference, and Payment Status (Awaiting Admin Verification). You can also attach your bank receipt directly inside WhatsApp.
                </p>
              </div>
            )}

            <div className="flex items-start gap-2 border-t pt-4 text-xs" style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rw-primary)' }} />
              <span>
                Privacy Safeguard: Identity documents and IC/Passport numbers are never included in WhatsApp messages.
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
