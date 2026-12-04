import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookingRecord,
  EquipmentRecord,
  QuotationInvoiceRecord,
  RentalEnquiryRecord,
  SiteConfigRecord,
} from '../../types/index';
import { generateDocumentPdf } from '../../utils/pdfGenerator';
import { calculateRentalDays, formatRmAmount } from '../../utils/rentalMath';

interface AdminOperationsTabProps {
  mode:
    | 'enquiries'
    | 'bookings'
    | 'customers'
    | 'quotations'
    | 'invoices'
    | 'payments'
    | 'reports';
  enquiries: RentalEnquiryRecord[];
  bookings: BookingRecord[];
  customers: Array<{
    name: string;
    email: string;
    phone: string;
    companyName: string;
    enquiryCount: number;
    bookingCount: number;
    lastActivity: string;
  }>;
  documents: QuotationInvoiceRecord[];
  equipment: EquipmentRecord[];
  siteConfig: SiteConfigRecord;
  token: string;
  onRefresh: () => Promise<void>;
}

export function AdminOperationsTab({
  mode,
  enquiries,
  bookings,
  customers,
  documents,
  equipment,
  siteConfig,
  token,
  onRefresh,
}: AdminOperationsTabProps) {
  const [icPreview, setIcPreview] = useState<{
    title: string;
    frontUrl: string | null;
    backUrl: string | null;
  } | null>(null);

  const [docForm, setDocForm] = useState<{
    docType: 'quotation' | 'invoice';
    bookingId: string | null;
    enquiryId: string | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerCompany: string;
    startDate: string;
    returnDate: string;
    items: Array<{
      equipmentId: string;
      name: string;
      quantity: number;
      dailyRate: number;
      lineTotal: number;
    }>;
    discount: number;
    deposit: number;
    termsText: string;
    notes: string;
  } | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const openProtectedIcViewer = async (enq: RentalEnquiryRecord) => {
    const fetchProtectedBlobUrl = async (docId: string | null) => {
      if (!docId) return null;
      const res = await fetch(`/api/admin/documents/${docId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    };

    const [frontUrl, backUrl] = await Promise.all([
      fetchProtectedBlobUrl(enq.icFrontDocId),
      fetchProtectedBlobUrl(enq.icBackDocId),
    ]);
    setIcPreview({
      title: `${enq.referenceNo} — ${enq.customerName}`,
      frontUrl,
      backUrl,
    });
  };

  const closeIcViewer = () => {
    if (icPreview?.frontUrl) URL.revokeObjectURL(icPreview.frontUrl);
    if (icPreview?.backUrl) URL.revokeObjectURL(icPreview.backUrl);
    setIcPreview(null);
  };

  // ENQUIRIES VIEW
  if (mode === 'enquiries') {
    return (
      <div className="space-y-4">
        <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
          Pending enquiries do not reserve equipment inventory until approved and converted to a confirmed booking. Identity documents are served only over authenticated administrator requests.
        </p>

        {enquiries.length === 0 ? (
          <div className="rounded-lg border p-10 text-center text-sm" style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
            No rental enquiries received yet.
          </div>
        ) : (
          <div className="space-y-4">
            {enquiries.map((enq) => (
              <div
                key={enq.id}
                className="rounded-lg border p-5 space-y-4"
                style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                      <span className="font-mono-tabular font-semibold" style={{ color: 'var(--rw-primary)' }}>
                        {enq.referenceNo}
                      </span>
                      <span>·</span>
                      <span>{enq.enquiryType}</span>
                      <span>·</span>
                      <span className="uppercase">{enq.status}</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold">
                      {enq.customerName} {enq.companyName ? `(${enq.companyName})` : ''}
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                      Tel: {enq.phone} · Email: {enq.email} · IC/Passport: {enq.icPassportNumber}
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <p className="font-mono-tabular">
                      {enq.startDate} to {enq.returnDate}
                    </p>
                    <p className="mt-1 font-mono-tabular font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      {enq.estimatedTotal !== null
                        ? `Est. RM ${enq.estimatedTotal.toFixed(2)}`
                        : 'Custom Quotation Needed'}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-1" style={{ color: 'var(--rw-text-muted)' }}>
                  <p>
                    <strong>Purpose:</strong> {enq.rentalPurpose}
                  </p>
                  <p>
                    <strong>Requested Gear:</strong>{' '}
                    {enq.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                  </p>
                  {enq.depositAmount !== null && (
                    <p>
                      <strong>Configured Deposit:</strong> {formatRmAmount(enq.depositAmount)}
                    </p>
                  )}
                  {enq.additionalNotes && (
                    <p>
                      <strong>Notes:</strong> {enq.additionalNotes}
                    </p>
                  )}
                </div>

                {(enq.paymentSubmittedAt || enq.paymentDate || enq.amountTransferred !== null) && (
                  <div
                    className="rounded-md border p-3.5 text-xs space-y-1"
                    style={{
                      borderColor: 'color-mix(in srgb, var(--rw-primary) 35%, transparent)',
                      backgroundColor: 'rgba(217, 167, 74, 0.08)',
                    }}
                  >
                    <p className="font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      Customer Payment Submission ({enq.status})
                    </p>
                    <p>
                      <strong>Payment Date:</strong> {enq.paymentDate || '—'} ·{' '}
                      <strong>Amount Transferred:</strong>{' '}
                      {enq.amountTransferred !== null ? formatRmAmount(enq.amountTransferred) : '—'} ·{' '}
                      <strong>Transaction Ref:</strong> {enq.paymentTransactionRef || 'Not provided'}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--rw-border)' }}>
                  <select
                    aria-label={`Status for ${enq.referenceNo}`}
                    value={enq.status}
                    onChange={async (e) => {
                      await fetch(`/api/admin/enquiries/${enq.id}/status`, {
                        method: 'PUT',
                        headers: authHeaders,
                        body: JSON.stringify({ status: e.target.value }),
                      });
                      await onRefresh();
                    }}
                    className="h-9 rounded border bg-[#111115] px-2.5 text-xs text-zinc-100"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    <option value="Enquiry Submitted">Enquiry Submitted</option>
                    <option value="Awaiting Payment">Awaiting Payment</option>
                    <option value="Payment Submitted">Payment Submitted</option>
                    <option value="Payment Verification">Payment Verification</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  {!enq.icDocsPurged && (enq.icFrontDocId || enq.icBackDocId) ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openProtectedIcViewer(enq)}
                        className="inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-medium"
                        style={{ borderColor: 'var(--rw-border)' }}
                      >
                        <Lock className="h-3.5 w-3.5" style={{ color: 'var(--rw-primary)' }} />
                        <span>View Private IC Docs</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/enquiries/${enq.id}/documents`, {
                            method: 'DELETE',
                            headers: authHeaders,
                          });
                          await onRefresh();
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs text-red-400"
                        style={{ borderColor: 'var(--rw-border)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Purge IC Files</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                      IC files purged
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/enquiries/${enq.id}/convert-booking`, {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({
                          verifyPayment: true,
                          paymentStatus: 'paid',
                          bookingStatus: 'Confirmed',
                        }),
                      });
                      await onRefresh();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded px-3 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verify Payment & Confirm Booking</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const days = calculateRentalDays(enq.startDate, enq.returnDate);
                      setDocForm({
                        docType: 'quotation',
                        bookingId: null,
                        enquiryId: enq.id,
                        customerName: enq.customerName,
                        customerEmail: enq.email,
                        customerPhone: enq.phone,
                        customerCompany: enq.companyName,
                        startDate: enq.startDate,
                        returnDate: enq.returnDate,
                        items: enq.items.map((i) => {
                          const rate = i.dailyRate ?? 0;
                          return {
                            equipmentId: i.equipmentId,
                            name: i.name,
                            quantity: i.quantity,
                            dailyRate: rate,
                            lineTotal: rate * i.quantity * days,
                          };
                        }),
                        discount: 0,
                        deposit: enq.depositAmount ?? 0,
                        termsText: siteConfig.companyProfile.rentalTerms,
                        notes: enq.additionalNotes,
                      });
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-medium"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Create Quotation</span>
                  </button>

                  {enq.status !== 'Rejected' && enq.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/enquiries/${enq.id}/status`, {
                          method: 'PUT',
                          headers: authHeaders,
                          body: JSON.stringify({ status: 'Rejected' }),
                        });
                        await onRefresh();
                      }}
                      className="h-9 rounded border px-3 text-xs text-red-400"
                      style={{ borderColor: 'var(--rw-border)' }}
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Private IC Viewer Modal */}
        {icPreview && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Private Identity Document Viewer"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          >
            <div
              className="w-full max-w-3xl rounded-lg border p-6 space-y-4"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--rw-border)' }}>
                <h3 className="text-lg font-semibold">{icPreview.title}</h3>
                <button type="button" onClick={closeIcViewer} aria-label="Close viewer" className="p-2">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-semibold">IC Front</p>
                  {icPreview.frontUrl ? (
                    <img src={icPreview.frontUrl} alt="IC Front" className="max-h-72 w-full rounded border object-contain" />
                  ) : (
                    <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Not available</p>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold">IC Back</p>
                  {icPreview.backUrl ? (
                    <img src={icPreview.backUrl} alt="IC Back" className="max-h-72 w-full rounded border object-contain" />
                  ) : (
                    <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Not available</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // BOOKINGS & PAYMENT VERIFICATION VIEW
  if (mode === 'bookings' || mode === 'payments') {
    const paymentQueue =
      mode === 'payments'
        ? enquiries.filter((e) =>
            ['Enquiry Submitted', 'Awaiting Payment', 'Payment Submitted', 'Payment Verification'].includes(
              e.status
            )
          )
        : [];

    return (
      <div className="space-y-6">
        {mode === 'payments' && paymentQueue.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
              Submitted Payments & Pending Payment Enquiries ({paymentQueue.length})
            </h3>
            {paymentQueue.map((enq) => (
              <div
                key={enq.id}
                className="rounded-lg border p-5 space-y-3"
                style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      {enq.referenceNo} · {enq.status}
                    </span>
                    <h4 className="mt-0.5 text-base font-semibold">{enq.customerName}</h4>
                    <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                      Tel: {enq.phone} · Period: {enq.startDate} to {enq.returnDate}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono-tabular">
                    <p>
                      Payment Date: <strong>{enq.paymentDate || 'Not submitted'}</strong>
                    </p>
                    <p>
                      Amount Transferred:{' '}
                      <strong style={{ color: 'var(--rw-primary)' }}>
                        {enq.amountTransferred !== null ? formatRmAmount(enq.amountTransferred) : '—'}
                      </strong>
                    </p>
                    <p>Ref: {enq.paymentTransactionRef || '—'}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--rw-border)' }}>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/enquiries/${enq.id}/status`, {
                        method: 'PUT',
                        headers: authHeaders,
                        body: JSON.stringify({ status: 'Payment Verification' }),
                      });
                      await onRefresh();
                    }}
                    className="h-9 rounded border px-3 text-xs font-medium"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Mark In Verification
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/enquiries/${enq.id}/convert-booking`, {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({
                          verifyPayment: true,
                          paymentStatus: 'paid',
                          bookingStatus: 'Confirmed',
                        }),
                      });
                      await onRefresh();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded px-3.5 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verify Payment & Confirm Booking</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/enquiries/${enq.id}/status`, {
                        method: 'PUT',
                        headers: authHeaders,
                        body: JSON.stringify({ status: 'Rejected' }),
                      });
                      await onRefresh();
                    }}
                    className="h-9 rounded border px-3 text-xs text-red-400"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {bookings.length === 0 ? (
          <div className="rounded-lg border p-10 text-center text-sm" style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
            No confirmed bookings yet. Verify payment on a submitted enquiry to confirm a booking (`RW-BK-2026-0001`).
          </div>
        ) : (
          bookings.map((bk) => (
            <div
              key={bk.id}
              className="rounded-lg border p-5 space-y-4"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--rw-primary)' }}>
                    {bk.referenceNo}
                  </span>
                  <h3 className="text-base font-semibold">{bk.customerName}</h3>
                  <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    {bk.phone} · {bk.email}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    Gear: {bk.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                  </p>
                  {(bk.paymentDate || bk.amountTransferred !== null) && (
                    <p className="mt-1 text-xs font-mono-tabular" style={{ color: 'var(--rw-primary)' }}>
                      Transfer: {bk.paymentDate || '—'} ·{' '}
                      {bk.amountTransferred !== null && bk.amountTransferred !== undefined
                        ? formatRmAmount(bk.amountTransferred)
                        : '—'}
                    </p>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="block mb-1" style={{ color: 'var(--rw-text-muted)' }}>Booking Status</label>
                    <select
                      value={bk.status}
                      onChange={async (e) => {
                        await fetch(`/api/admin/bookings/${bk.id}`, {
                          method: 'PUT',
                          headers: authHeaders,
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        await onRefresh();
                      }}
                      className="h-9 rounded border bg-[#111115] px-2 text-xs text-zinc-100"
                      style={{ borderColor: 'var(--rw-border)' }}
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="reserved">Reserved</option>
                      <option value="on_rental">On Rental</option>
                      <option value="returned">Returned</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="Rejected">Rejected</option>
                      <option value="internal_block">Internal Use</option>
                    </select>
                  </div>

                  <div>
                    <label className="block mb-1" style={{ color: 'var(--rw-text-muted)' }}>Payment Verification</label>
                    <select
                      value={bk.paymentStatus}
                      onChange={async (e) => {
                        await fetch(`/api/admin/bookings/${bk.id}`, {
                          method: 'PUT',
                          headers: authHeaders,
                          body: JSON.stringify({ paymentStatus: e.target.value }),
                        });
                        await onRefresh();
                      }}
                      className="h-9 rounded border bg-[#111115] px-2 text-xs text-zinc-100"
                      style={{ borderColor: 'var(--rw-border)' }}
                    >
                      <option value="unverified">Unverified</option>
                      <option value="payment_submitted">Payment Submitted (Unverified)</option>
                      <option value="deposit_paid">Deposit Verified</option>
                      <option value="paid">Full Payment Verified</option>
                      <option value="refunded">Deposit Refunded</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t pt-3 text-xs" style={{ borderColor: 'var(--rw-border)' }}>
                <div className="flex items-center gap-2">
                  <span style={{ color: 'var(--rw-text-muted)' }}>Return Date (Extend):</span>
                  <input
                    type="date"
                    defaultValue={bk.returnDate}
                    onBlur={async (e) => {
                      if (e.target.value && e.target.value !== bk.returnDate) {
                        await fetch(`/api/admin/bookings/${bk.id}`, {
                          method: 'PUT',
                          headers: authHeaders,
                          body: JSON.stringify({ returnDate: e.target.value }),
                        });
                        await onRefresh();
                      }
                    }}
                    className="h-8 rounded border bg-transparent px-2 text-xs"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span style={{ color: 'var(--rw-text-muted)' }}>Transfer Ref:</span>
                  <input
                    type="text"
                    placeholder="Bank ref / receipt ID"
                    defaultValue={bk.paymentReference}
                    onBlur={async (e) => {
                      if (e.target.value !== bk.paymentReference) {
                        await fetch(`/api/admin/bookings/${bk.id}`, {
                          method: 'PUT',
                          headers: authHeaders,
                          body: JSON.stringify({ paymentReference: e.target.value }),
                        });
                        await onRefresh();
                      }
                    }}
                    className="h-8 rounded border bg-transparent px-2 text-xs"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const days = calculateRentalDays(bk.startDate, bk.returnDate);
                    setDocForm({
                      docType: 'invoice',
                      bookingId: bk.id,
                      enquiryId: bk.enquiryId,
                      customerName: bk.customerName,
                      customerEmail: bk.email,
                      customerPhone: bk.phone,
                      customerCompany: bk.companyName,
                      startDate: bk.startDate,
                      returnDate: bk.returnDate,
                      items: bk.items.map((i) => {
                        const rate = i.dailyRate ?? 0;
                        return {
                          equipmentId: i.equipmentId,
                          name: i.name,
                          quantity: i.quantity,
                          dailyRate: rate,
                          lineTotal: rate * i.quantity * days,
                        };
                      }),
                      discount: 0,
                      deposit: bk.depositAmount || 0,
                      termsText: siteConfig.companyProfile.rentalTerms,
                      notes: bk.notes,
                    });
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded border px-3 font-medium"
                  style={{ borderColor: 'var(--rw-primary)', color: 'var(--rw-primary)' }}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Issue Invoice</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  // CUSTOMER RECORDS VIEW
  if (mode === 'customers') {
    return (
      <div
        className="overflow-x-auto rounded-lg border"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs" style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Enquiries</th>
              <th className="px-4 py-3">Bookings</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--rw-border)' }}>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  No customer records yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={`${c.email}-${c.phone}`}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 font-mono-tabular text-xs">{c.phone}</td>
                  <td className="px-4 py-3 text-xs">{c.email}</td>
                  <td className="px-4 py-3 text-xs">{c.companyName || '—'}</td>
                  <td className="px-4 py-3 font-mono-tabular text-xs">{c.enquiryCount}</td>
                  <td className="px-4 py-3 font-mono-tabular text-xs">{c.bookingCount}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  // REPORTS VIEW
  if (mode === 'reports') {
    const confirmedRevenue = bookings
      .filter((b) => b.status !== 'cancelled' && b.status !== 'Cancelled' && b.status !== 'Rejected')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const verifiedInvoicesTotal = documents
      .filter((d) => d.docType === 'invoice' && d.paymentStatus === 'paid')
      .reduce((sum, d) => sum + d.total, 0);

    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Enquiries', value: String(enquiries.length) },
            { label: 'Confirmed Bookings', value: String(bookings.length) },
            { label: 'Confirmed Booking Value', value: `RM ${confirmedRevenue.toFixed(2)}` },
            { label: 'Paid Invoices Total', value: `RM ${verifiedInvoicesTotal.toFixed(2)}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border p-5"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>{stat.label}</p>
              <p className="mt-2 font-mono-tabular text-2xl font-semibold" style={{ color: 'var(--rw-primary)' }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div
          className="rounded-lg border p-6 space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h3 className="text-sm font-semibold">Inventory Readiness Audit</h3>
          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
            Equipment items with unset daily rate: {equipment.filter((e) => e.dailyRate === null).length} of {equipment.length} · Items with unset stock quantity: {equipment.filter((e) => e.stockQty === null).length} of {equipment.length}
          </p>
        </div>
      </div>
    );
  }

  // QUOTATIONS & INVOICES VIEW
  const docTypeFilter = mode === 'invoices' ? 'invoice' : 'quotation';
  const filteredDocs = documents.filter((d) => d.docType === docTypeFilter);

  const openBlankDocument = () => {
    const today = new Date().toISOString().slice(0, 10);
    const firstEq = equipment[0];
    setDocForm({
      docType: docTypeFilter,
      bookingId: null,
      enquiryId: null,
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      customerCompany: '',
      startDate: today,
      returnDate: today,
      items: firstEq
        ? [
            {
              equipmentId: firstEq.id,
              name: firstEq.name,
              quantity: 1,
              dailyRate: firstEq.dailyRate ?? 0,
              lineTotal: firstEq.dailyRate ?? 0,
            },
          ]
        : [],
      discount: 0,
      deposit: 0,
      termsText: siteConfig.companyProfile.rentalTerms,
      notes: '',
    });
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm) return;
    const days = calculateRentalDays(docForm.startDate, docForm.returnDate);
    const normalizedItems = docForm.items.map((i) => ({
      ...i,
      lineTotal: Number((i.dailyRate * i.quantity * days).toFixed(2)),
    }));
    const subtotal = normalizedItems.reduce((s, i) => s + i.lineTotal, 0);
    const total = Math.max(0, subtotal - docForm.discount) + docForm.deposit;

    await fetch('/api/admin/documents', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        ...docForm,
        rentalDays: days,
        items: normalizedItems,
        subtotal,
        total,
      }),
    });
    setDocForm(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold capitalize">{docTypeFilter}s ({filteredDocs.length})</h2>
        <button
          type="button"
          onClick={openBlankDocument}
          className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          <Plus className="h-4 w-4" />
          <span>New {docTypeFilter === 'invoice' ? 'Invoice' : 'Quotation'}</span>
        </button>
      </div>

      <div className="space-y-3">
        {filteredDocs.length === 0 ? (
          <div className="rounded-lg border p-10 text-center text-sm" style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
            No {docTypeFilter}s generated yet.
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <div>
                <p className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--rw-primary)' }}>
                  {doc.referenceNo}
                </p>
                <p className="text-sm font-semibold">{doc.customerName}</p>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  {doc.startDate} to {doc.returnDate} ({doc.rentalDays}d) · Total: {formatRmAmount(doc.total)} · Status: {doc.paymentStatus}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    generateDocumentPdf(
                      doc,
                      siteConfig.companyProfile,
                      siteConfig.bankSettings,
                      siteConfig.publishedTheme.logoUrl
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-semibold"
                  style={{ borderColor: 'var(--rw-primary)', color: 'var(--rw-primary)' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Document Composer Modal */}
      {docForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quotation & Invoice Editor"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"
        >
          <form
            onSubmit={handleSaveDoc}
            className="my-8 w-full max-w-2xl rounded-lg border p-6 space-y-4"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--rw-border)' }}>
              <h3 className="font-display text-2xl font-semibold capitalize">
                Create {docForm.docType}
              </h3>
              <button type="button" onClick={() => setDocForm(null)} className="p-2">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Customer Name"
                value={docForm.customerName}
                onChange={(e) => setDocForm({ ...docForm, customerName: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
              <input
                type="text"
                placeholder="Company"
                value={docForm.customerCompany}
                onChange={(e) => setDocForm({ ...docForm, customerCompany: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
              <input
                type="tel"
                placeholder="Phone"
                value={docForm.customerPhone}
                onChange={(e) => setDocForm({ ...docForm, customerPhone: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
              <input
                type="email"
                placeholder="Email"
                value={docForm.customerEmail}
                onChange={(e) => setDocForm({ ...docForm, customerEmail: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
              <input
                type="date"
                value={docForm.startDate}
                onChange={(e) => setDocForm({ ...docForm, startDate: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
              <input
                type="date"
                value={docForm.returnDate}
                onChange={(e) => setDocForm({ ...docForm, returnDate: e.target.value })}
                className="h-10 rounded border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
            </div>

            <div className="space-y-2 rounded border p-3" style={{ borderColor: 'var(--rw-border)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Line Items (Daily Rate RM / Per Day & Qty)</span>
                <button
                  type="button"
                  onClick={() =>
                    setDocForm({
                      ...docForm,
                      items: [
                        ...docForm.items,
                        {
                          equipmentId: equipment[0]?.id || '',
                          name: equipment[0]?.name || 'Equipment',
                          quantity: 1,
                          dailyRate: equipment[0]?.dailyRate ?? 0,
                          lineTotal: 0,
                        },
                      ],
                    })
                  }
                  className="text-xs underline"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  + Add Line
                </button>
              </div>
              {docForm.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const next = [...docForm.items];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setDocForm({ ...docForm, items: next });
                    }}
                    className="col-span-6 h-9 rounded border bg-transparent px-2 text-xs"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => {
                      const next = [...docForm.items];
                      next[idx] = { ...next[idx], quantity: Math.max(1, Number(e.target.value)) };
                      setDocForm({ ...docForm, items: next });
                    }}
                    className="col-span-2 h-9 rounded border bg-transparent px-2 text-xs font-mono-tabular"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                  <input
                    type="number"
                    min={0}
                    value={item.dailyRate}
                    onChange={(e) => {
                      const next = [...docForm.items];
                      next[idx] = { ...next[idx], dailyRate: Math.max(0, Number(e.target.value)) };
                      setDocForm({ ...docForm, items: next });
                    }}
                    className="col-span-3 h-9 rounded border bg-transparent px-2 text-xs font-mono-tabular"
                    style={{ borderColor: 'var(--rw-border)' }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDocForm({
                        ...docForm,
                        items: docForm.items.filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 text-red-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>Discount (RM)</label>
                <input
                  type="number"
                  min={0}
                  value={docForm.discount}
                  onChange={(e) => setDocForm({ ...docForm, discount: Number(e.target.value || 0) })}
                  className="h-9 w-full rounded border bg-transparent px-2 text-xs font-mono-tabular"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>Security Deposit (RM)</label>
                <input
                  type="number"
                  min={0}
                  value={docForm.deposit}
                  onChange={(e) => setDocForm({ ...docForm, deposit: Number(e.target.value || 0) })}
                  className="h-9 w-full rounded border bg-transparent px-2 text-xs font-mono-tabular"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
            </div>

            <textarea
              rows={2}
              value={docForm.termsText}
              onChange={(e) => setDocForm({ ...docForm, termsText: e.target.value })}
              className="w-full rounded border bg-transparent px-3 py-2 text-xs"
              style={{ borderColor: 'var(--rw-border)' }}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocForm(null)}
                className="h-10 rounded border px-4 text-xs"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded px-5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
              >
                Generate {docForm.docType === 'invoice' ? 'Invoice' : 'Quotation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
