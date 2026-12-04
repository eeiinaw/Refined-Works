import type { AvailabilityBlockRecord, BookingRecord, EnquiryType } from '../types/index';

export function formatRmAmount(amount: number): string {
  if (!Number.isFinite(amount)) return 'RM0';
  const rounded = Number(amount.toFixed(2));
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) {
    return `RM${Math.round(rounded)}`;
  }
  return `RM${rounded.toFixed(2)}`;
}

export function formatDailyRate(dailyRate: number | null): string {
  if (dailyRate === null || dailyRate === undefined || Number.isNaN(dailyRate)) {
    return 'Rate on Enquiry';
  }
  return `${formatRmAmount(dailyRate)} / Per Day`;
}

export function parseRmRateInput(raw: string): number | null {
  const cleaned = raw.replace(/rm/gi, '').replace(/[,\s]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

export function calculateRentalDays(startDate: string, returnDate: string): number {
  if (!startDate || !returnDate) return 1;
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${returnDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  // Inclusive minimum of 1 rental day; if return is same day or next day = 1 day, otherwise exact day span
  return Math.max(1, diffDays === 0 ? 1 : diffDays);
}

export function calculateLineTotal(
  dailyRate: number | null,
  quantity: number,
  days: number
): number | null {
  if (dailyRate === null || dailyRate === undefined || Number.isNaN(dailyRate)) {
    return null;
  }
  const safeQty = Math.max(1, Math.floor(quantity));
  const safeDays = Math.max(1, Math.floor(days));
  return Number((dailyRate * safeQty * safeDays).toFixed(2));
}

export interface EstimateSummary {
  days: number;
  knownSubtotal: number;
  hasUnconfirmedRates: boolean;
  discount: number;
  deposit: number;
  estimatedTotal: number | null;
}

export function calculateEstimate(
  items: Array<{ dailyRate: number | null; quantity: number }>,
  days: number,
  discountAmount = 0,
  depositAmount = 0
): EstimateSummary {
  const safeDays = Math.max(1, Math.floor(days));
  let knownSubtotal = 0;
  let hasUnconfirmedRates = false;

  for (const item of items) {
    const line = calculateLineTotal(item.dailyRate, item.quantity, safeDays);
    if (line === null) {
      hasUnconfirmedRates = true;
    } else {
      knownSubtotal += line;
    }
  }

  knownSubtotal = Number(knownSubtotal.toFixed(2));
  const discount = Math.max(0, Number(discountAmount.toFixed(2)));
  const deposit = Math.max(0, Number(depositAmount.toFixed(2)));
  const net = Math.max(0, knownSubtotal - discount) + deposit;

  return {
    days: safeDays,
    knownSubtotal,
    hasUnconfirmedRates,
    discount,
    deposit,
    estimatedTotal: hasUnconfirmedRates && knownSubtotal === 0 ? null : Number(net.toFixed(2)),
  };
}

export function formatReferenceNumber(
  prefix: 'RW-QT' | 'RW-INV' | 'RW-BK' | 'RW-ENQ',
  year: number,
  sequence: number
): string {
  const padded = String(Math.max(1, Math.floor(sequence))).padStart(4, '0');
  return `${prefix}-${year}-${padded}`;
}

export interface WhatsAppPayload {
  bookingReference?: string;
  customerName: string;
  phone: string;
  email: string;
  startDate: string;
  returnDate: string;
  items: Array<{ name: string; quantity: number }>;
  estimatedTotal: number | null;
  hasUnconfirmedRates?: boolean;
  enquiryType: EnquiryType;
  notes?: string;
}

/**
 * Generates a WhatsApp deep link containing rental summary.
 * Security invariant: NEVER includes IC/Passport numbers, identity documents, or residential addresses.
 */
export function buildWhatsAppUrl(
  baseLink = 'https://wa.me/601131648812',
  payload: WhatsAppPayload
): string {
  const equipmentLines =
    payload.items.length > 0
      ? payload.items.map((item) => `- ${item.name} x${item.quantity}`).join('\n')
      : '- To be discussed';

  const days =
    payload.startDate && payload.returnDate
      ? calculateRentalDays(payload.startDate, payload.returnDate)
      : 1;

  const totalLabel =
    payload.enquiryType === 'Long-Term Rental' || days >= 7
      ? 'Contact for Custom Rates (Weekly / Monthly / Long-Term Production)'
      : payload.estimatedTotal !== null
        ? `${formatRmAmount(payload.estimatedTotal)}${payload.hasUnconfirmedRates ? ' (Partial estimate; unpriced items pending admin quote)' : ''}`
        : 'Pending Admin Quotation';

  const lines = [
    'REFINED WORKS FILM SYSTEMS — RENTAL ENQUIRY',
    payload.bookingReference ? `Reference: ${payload.bookingReference}` : null,
    `Enquiry Type: ${payload.enquiryType}`,
    `Customer Name: ${payload.customerName || 'Not provided'}`,
    `Phone Number: ${payload.phone || 'Not provided'}`,
    `Email: ${payload.email || 'Not provided'}`,
    `Rental Period: ${payload.startDate || 'TBD'} to ${payload.returnDate || 'TBD'}`,
    'Equipment List:',
    equipmentLines,
    `Total Quantity: ${payload.items.reduce((acc, i) => acc + Math.max(1, i.quantity), 0)} unit(s)`,
    `Estimated Total: ${totalLabel}`,
    payload.notes ? `Notes: ${payload.notes}` : null,
  ].filter(Boolean);

  const encoded = encodeURIComponent(lines.join('\n'));
  const cleanBase = baseLink.replace(/\?.*$/, '');
  return `${cleanBase}?text=${encoded}`;
}

function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA <= endB && endA >= startB;
}

/**
 * Computes remaining bookable inventory for an equipment item within [startDate, endDate].
 * Invariant: Only approved/confirmed bookings ('reserved' | 'on_rental' | 'internal_block') and manual blocks
 * deduct from available inventory. Pending enquiries never block inventory.
 */
export function checkAvailabilityConflict(
  equipmentId: string,
  totalStock: number | null,
  bookings: BookingRecord[],
  manualBlocks: AvailabilityBlockRecord[],
  startDate: string,
  endDate: string,
  requestedQty: number
): {
  blockedQty: number;
  remainingQty: number | null;
  hasConflict: boolean;
} {
  let blockedQty = 0;

  for (const booking of bookings) {
    if (
      booking.status !== 'reserved' &&
      booking.status !== 'on_rental' &&
      booking.status !== 'internal_block'
    ) {
      continue;
    }
    if (!datesOverlap(startDate, endDate, booking.startDate, booking.returnDate)) {
      continue;
    }
    for (const item of booking.items) {
      if (item.equipmentId === equipmentId) {
        blockedQty += Math.max(1, item.quantity);
      }
    }
  }

  for (const block of manualBlocks) {
    if (block.equipmentId !== equipmentId) continue;
    if (
      block.status !== 'reserved' &&
      block.status !== 'on_rental' &&
      block.status !== 'maintenance' &&
      block.status !== 'unavailable'
    ) {
      continue;
    }
    if (datesOverlap(startDate, endDate, block.startDate, block.endDate)) {
      blockedQty += Math.max(1, block.quantityBlocked);
    }
  }

  if (totalStock === null) {
    return {
      blockedQty,
      remainingQty: null,
      hasConflict: false,
    };
  }

  const remainingQty = Math.max(0, totalStock - blockedQty);
  return {
    blockedQty,
    remainingQty,
    hasConflict: requestedQty > remainingQty,
  };
}
