import { jsPDF } from 'jspdf';
import type { BankSettings, CompanyProfile, QuotationInvoiceRecord } from '../types/index';
import { resolveAssetUrl } from './assetUrl';
import { formatDailyRate, formatRmAmount } from './rentalMath';

async function loadLogoDataUrl(logoUrl: string): Promise<string | null> {
  try {
    const res = await fetch(resolveAssetUrl(logoUrl));
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read logo'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateDocumentPdf(
  record: QuotationInvoiceRecord,
  company: CompanyProfile,
  bank: BankSettings,
  logoUrl: string
): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 44;

  // Dark cinematic header band
  doc.setFillColor(12, 12, 16);
  doc.rect(0, 0, pageWidth, 112, 'F');

  const logoData = await loadLogoDataUrl(logoUrl);
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', 40, 26, 175, 42);
    } catch {
      doc.setTextColor(217, 167, 74);
      doc.setFontSize(18);
      doc.text(company.brandName, 40, 52);
    }
  } else {
    doc.setTextColor(217, 167, 74);
    doc.setFontSize(18);
    doc.text(company.brandName, 40, 52);
  }

  doc.setTextColor(244, 241, 234);
  doc.setFontSize(16);
  doc.text(record.docType === 'invoice' ? 'INVOICE' : 'QUOTATION', pageWidth - 40, 44, { align: 'right' });

  doc.setTextColor(217, 167, 74);
  doc.setFontSize(11);
  doc.text(record.referenceNo, pageWidth - 40, 64, { align: 'right' });

  doc.setTextColor(180, 180, 190);
  doc.setFontSize(9);
  doc.text(`Issued: ${record.createdAt.slice(0, 10)}`, pageWidth - 40, 82, { align: 'right' });
  doc.text(`Status: ${record.paymentStatus.toUpperCase()}`, pageWidth - 40, 96, { align: 'right' });

  y = 136;

  // Company & Customer columns
  doc.setTextColor(24, 24, 27);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('FROM', 40, y);
  doc.text('BILL TO', 310, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const fromLines = [
    company.brandName,
    company.registrationNo ? `Reg: ${company.registrationNo}` : null,
    company.address || null,
    company.cityState || null,
    `Tel / WhatsApp: ${company.phone}`,
    company.email ? `Email: ${company.email}` : null,
  ].filter(Boolean) as string[];

  const toLines = [
    record.customerName,
    record.customerCompany || null,
    record.customerPhone ? `Tel: ${record.customerPhone}` : null,
    record.customerEmail ? `Email: ${record.customerEmail}` : null,
    `Rental Period: ${record.startDate} to ${record.returnDate} (${record.rentalDays} day${record.rentalDays > 1 ? 's' : ''})`,
  ].filter(Boolean) as string[];

  fromLines.forEach((line, idx) => {
    doc.text(line, 40, y + idx * 14);
  });
  toLines.forEach((line, idx) => {
    doc.text(line, 310, y + idx * 14);
  });

  y += Math.max(fromLines.length, toLines.length) * 14 + 24;

  // Table header
  doc.setFillColor(242, 240, 235);
  doc.rect(40, y, pageWidth - 80, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(24, 24, 27);
  doc.text('EQUIPMENT ITEM', 48, y + 15);
  doc.text('QTY', 330, y + 15, { align: 'right' });
  doc.text('DAYS', 385, y + 15, { align: 'right' });
  doc.text('RATE / DAY (RM)', 465, y + 15, { align: 'right' });
  doc.text('TOTAL (RM)', pageWidth - 48, y + 15, { align: 'right' });
  y += 30;

  doc.setFont('helvetica', 'normal');
  for (const item of record.items) {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    doc.text(item.name.slice(0, 44), 48, y);
    doc.text(String(item.quantity), 320, y, { align: 'right' });
    doc.text(String(record.rentalDays), 368, y, { align: 'right' });
    doc.text(formatDailyRate(Number(item.dailyRate)), 472, y, { align: 'right' });
    doc.text(formatRmAmount(Number(item.lineTotal)), pageWidth - 48, y, { align: 'right' });
    doc.setDrawColor(230, 230, 230);
    doc.line(40, y + 8, pageWidth - 40, y + 8);
    y += 22;
  }

  y += 14;
  const summaryX = 370;
  doc.setFontSize(9.5);
  doc.text('Subtotal:', summaryX, y);
  doc.text(formatRmAmount(record.subtotal), pageWidth - 48, y, { align: 'right' });
  y += 16;

  if (record.discount > 0) {
    doc.text('Discount:', summaryX, y);
    doc.text(`- ${formatRmAmount(record.discount)}`, pageWidth - 48, y, { align: 'right' });
    y += 16;
  }

  if (record.deposit > 0) {
    doc.text('Security Deposit:', summaryX, y);
    doc.text(formatRmAmount(record.deposit), pageWidth - 48, y, { align: 'right' });
    y += 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Total Payable:', summaryX, y + 4);
  doc.text(formatRmAmount(record.total), pageWidth - 48, y + 4, { align: 'right' });
  y += 32;

  // Bank transfer details
  if (bank.bankName || bank.accountNumber) {
    doc.setFillColor(248, 247, 244);
    doc.rect(40, y, pageWidth - 80, 68, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('MANUAL BANK TRANSFER DETAILS', 50, y + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      `Bank: ${bank.bankName || 'Pending configuration'}   |   Account Holder: ${bank.accountHolder || 'Pending configuration'}`,
      50,
      y + 34
    );
    doc.text(`Account Number: ${bank.accountNumber || 'Pending configuration'}`, 50, y + 50);
    y += 84;
  }

  if (record.termsText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('TERMS & CONDITIONS', 40, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const splitTerms = doc.splitTextToSize(record.termsText, pageWidth - 80);
    doc.text(splitTerms, 40, y);
  }

  doc.save(`${record.referenceNo}.pdf`);
}
