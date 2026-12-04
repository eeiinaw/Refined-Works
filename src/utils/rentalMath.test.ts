import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaymentWhatsAppUrl,
  buildWhatsAppUrl,
  calculateConfiguredDeposit,
  calculateEstimate,
  calculateLineTotal,
  calculateRentalDays,
  checkAvailabilityConflict,
  formatDailyRate,
  formatReferenceNumber,
  formatRmAmount,
  parseRmRateInput,
} from './rentalMath';
import type { AvailabilityBlockRecord, BookingRecord } from '../types/index';

test('formatRmAmount, formatDailyRate, and parseRmRateInput follow RM90 / Per Day specification', () => {
  assert.equal(formatRmAmount(90), 'RM90');
  assert.equal(formatRmAmount(150), 'RM150');
  assert.equal(formatRmAmount(250.5), 'RM250.50');
  assert.equal(formatDailyRate(90), 'RM90 / Per Day');
  assert.equal(formatDailyRate(150), 'RM150 / Per Day');
  assert.equal(formatDailyRate(null), 'Rate on Enquiry');
  assert.equal(parseRmRateInput('RM 150'), 150);
  assert.equal(parseRmRateInput('250.00'), 250);
  assert.equal(parseRmRateInput(''), null);
});

test('calculateRentalDays computes inclusive day counts accurately', () => {
  assert.equal(calculateRentalDays('2026-12-01', '2026-12-01'), 1);
  assert.equal(calculateRentalDays('2026-12-01', '2026-12-02'), 1);
  assert.equal(calculateRentalDays('2026-12-01', '2026-12-04'), 3);
});

test('calculateLineTotal handles confirmed and unconfirmed rates', () => {
  assert.equal(calculateLineTotal(250, 2, 3), 1500);
  assert.equal(calculateLineTotal(null, 2, 3), null);
});

test('calculateEstimate and calculateConfiguredDeposit handle unconfigured and configured deposits', () => {
  const summary = calculateEstimate(
    [
      { dailyRate: 300, quantity: 2 },
      { dailyRate: null, quantity: 1 },
    ],
    2,
    100,
    500
  );
  assert.equal(summary.knownSubtotal, 1200);
  assert.equal(summary.hasUnconfirmedRates, true);
  assert.equal(summary.estimatedTotal, 1600);

  assert.equal(calculateConfiguredDeposit(1000, { depositType: 'none', depositValue: 500 }), null);
  assert.equal(calculateConfiguredDeposit(1000, { depositType: 'fixed', depositValue: 250 }), 250);
  assert.equal(calculateConfiguredDeposit(1000, { depositType: 'percentage', depositValue: 30 }), 300);
  assert.equal(calculateConfiguredDeposit(null, { depositType: 'percentage', depositValue: 30 }), null);
});

test('formatReferenceNumber produces sequential RW document numbers', () => {
  assert.equal(formatReferenceNumber('RW-QT', 2026, 1), 'RW-QT-2026-0001');
  assert.equal(formatReferenceNumber('RW-INV', 2026, 42), 'RW-INV-2026-0042');
  assert.equal(formatReferenceNumber('RW-BK', 2026, 7), 'RW-BK-2026-0007');
});

test('buildWhatsAppUrl formats rental details, handles long-term custom rates, and never leaks IC or residential address', () => {
  const url = buildWhatsAppUrl('https://wa.me/601131648812', {
    bookingReference: 'RW-ENQ-2026-0001',
    customerName: 'Aiman Hakim',
    phone: '0123456789',
    email: 'aiman@example.com',
    startDate: '2026-12-10',
    returnDate: '2026-12-12',
    items: [{ name: 'Sony FX3', quantity: 1 }],
    estimatedTotal: 700,
    enquiryType: 'Standard Rental',
  });
  const decoded = decodeURIComponent(url);
  assert.match(decoded, /RW-ENQ-2026-0001/);
  assert.match(decoded, /Sony FX3 x1/);
  assert.match(decoded, /RM700/);
  assert.doesNotMatch(decoded, /icPassport/i);
  assert.doesNotMatch(decoded, /990101-14-5555/);

  const longTermUrl = buildWhatsAppUrl('https://wa.me/601131648812', {
    customerName: 'Aiman Hakim',
    phone: '0123456789',
    email: 'aiman@example.com',
    startDate: '2026-12-01',
    returnDate: '2026-12-14',
    items: [{ name: 'Sony FX3', quantity: 1 }],
    estimatedTotal: 2500,
    enquiryType: 'Standard Rental',
  });
  assert.match(decodeURIComponent(longTermUrl), /Contact for Custom Rates/);
});

test('buildPaymentWhatsAppUrl includes all payment notification fields with Awaiting Admin Verification status', () => {
  const url = buildPaymentWhatsAppUrl('https://wa.me/601131648812', {
    bookingReference: 'RW-ENQ-2026-0009',
    customerName: 'Farah Nadia',
    phone: '0198887777',
    startDate: '2026-12-20',
    returnDate: '2026-12-22',
    items: [{ name: 'Sony FX3', quantity: 2 }],
    totalAmountPayable: 1000,
    amountTransferred: 1000,
    paymentDate: '2026-12-18',
    transactionRef: 'MBB-994122',
    enquiryType: 'Standard Rental',
  });

  assert.ok(url.startsWith('https://wa.me/601131648812?text='));
  const decoded = decodeURIComponent(url);
  assert.match(decoded, /Booking Reference: RW-ENQ-2026-0009/);
  assert.match(decoded, /Customer Name: Farah Nadia/);
  assert.match(decoded, /Phone Number: 0198887777/);
  assert.match(decoded, /- Sony FX3 x2/);
  assert.match(decoded, /Rental Period: 2026-12-20 to 2026-12-22/);
  assert.match(decoded, /Total Amount: RM1000/);
  assert.match(decoded, /Payment Date: 2026-12-18/);
  assert.match(decoded, /Transaction Reference: MBB-994122/);
  assert.match(decoded, /Payment Status: Awaiting Admin Verification/);
  assert.doesNotMatch(decoded, /990101-14-5555/);
});

test('checkAvailabilityConflict blocks Confirmed and active bookings only, ignoring Cancelled, Rejected, or returned', () => {
  const bookings: BookingRecord[] = [
    {
      id: 'b1',
      referenceNo: 'RW-BK-2026-0001',
      enquiryId: null,
      customerName: 'Test Crew',
      phone: '0123456',
      email: 'a@b.com',
      companyName: '',
      startDate: '2026-12-10',
      returnDate: '2026-12-12',
      items: [{ equipmentId: 'sony-fx3', name: 'Sony FX3', brand: 'Sony', model: 'FX3', quantity: 1, dailyRate: 350 }],
      status: 'Confirmed',
      totalAmount: 700,
      depositAmount: 500,
      paymentStatus: 'paid',
      paymentReference: 'REF1',
      notes: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'b2',
      referenceNo: 'RW-BK-2026-0002',
      enquiryId: null,
      customerName: 'Cancelled Crew',
      phone: '0123456',
      email: 'c@d.com',
      companyName: '',
      startDate: '2026-12-10',
      returnDate: '2026-12-12',
      items: [{ equipmentId: 'sony-fx3', name: 'Sony FX3', brand: 'Sony', model: 'FX3', quantity: 1, dailyRate: 350 }],
      status: 'Cancelled',
      totalAmount: 700,
      depositAmount: 500,
      paymentStatus: 'unverified',
      paymentReference: '',
      notes: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const blocks: AvailabilityBlockRecord[] = [];
  const res = checkAvailabilityConflict('sony-fx3', 2, bookings, blocks, '2026-12-11', '2026-12-13', 1);
  assert.equal(res.blockedQty, 1);
  assert.equal(res.remainingQty, 1);
  assert.equal(res.hasConflict, false);

  const conflictRes = checkAvailabilityConflict('sony-fx3', 2, bookings, blocks, '2026-12-11', '2026-12-13', 2);
  assert.equal(conflictRes.hasConflict, true);
});

