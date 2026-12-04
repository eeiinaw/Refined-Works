import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_CATEGORIES,
  INITIAL_EQUIPMENT,
  INITIAL_IMAGES,
  INITIAL_SITE_CONFIG,
} from '../src/data/seedCatalog.ts';
import type {
  AvailabilityBlockRecord,
  BookingRecord,
  CategoryRecord,
  EquipmentImageRecord,
  EquipmentRecord,
  QuotationInvoiceRecord,
  RentalEnquiryRecord,
  SiteConfigRecord,
} from '../src/types/index.ts';
import { formatReferenceNumber } from '../src/utils/rentalMath.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const PRIVATE_DOCS_DIR = path.resolve(DATA_DIR, 'private_ic_docs');
export const PUBLIC_UPLOADS_DIR = path.resolve(DATA_DIR, 'public_uploads');
const DB_PATH = path.resolve(DATA_DIR, 'refined_works.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_DOCS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    category_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    specs_json TEXT NOT NULL DEFAULT '{}',
    whats_included_json TEXT NOT NULL DEFAULT '[]',
    daily_rate REAL,
    stock_qty INTEGER,
    availability_status TEXT NOT NULL DEFAULT 'contact_admin',
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    archived INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    main_image_url TEXT NOT NULL DEFAULT '',
    gallery_images_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS equipment_images (
    id TEXT PRIMARY KEY,
    equipment_id TEXT,
    original_filename TEXT NOT NULL,
    url TEXT NOT NULL,
    category_name TEXT NOT NULL DEFAULT '',
    brand_model TEXT NOT NULL DEFAULT '',
    is_main INTEGER NOT NULL DEFAULT 0,
    needs_review INTEGER NOT NULL DEFAULT 0,
    source_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id TEXT PRIMARY KEY,
    reference_no TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    ic_passport_number TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT '',
    rental_purpose TEXT NOT NULL,
    enquiry_type TEXT NOT NULL,
    start_date TEXT NOT NULL,
    return_date TEXT NOT NULL,
    items_json TEXT NOT NULL,
    additional_notes TEXT NOT NULL DEFAULT '',
    estimated_total REAL,
    privacy_consent INTEGER NOT NULL DEFAULT 1,
    ic_front_doc_id TEXT,
    ic_back_doc_id TEXT,
    ic_docs_purged INTEGER NOT NULL DEFAULT 0,
    retention_expires_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS private_documents (
    id TEXT PRIMARY KEY,
    enquiry_id TEXT NOT NULL,
    side TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    reference_no TEXT NOT NULL UNIQUE,
    enquiry_id TEXT,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL,
    return_date TEXT NOT NULL,
    items_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'reserved',
    total_amount REAL,
    deposit_amount REAL,
    payment_status TEXT NOT NULL DEFAULT 'unverified',
    payment_reference TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS availability_blocks (
    id TEXT PRIMARY KEY,
    equipment_id TEXT NOT NULL,
    equipment_name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL,
    quantity_blocked INTEGER NOT NULL DEFAULT 1,
    reason TEXT NOT NULL DEFAULT '',
    booking_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quotations_invoices (
    id TEXT PRIMARY KEY,
    doc_type TEXT NOT NULL,
    reference_no TEXT NOT NULL UNIQUE,
    booking_id TEXT,
    enquiry_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    customer_company TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL,
    return_date TEXT NOT NULL,
    rental_days INTEGER NOT NULL DEFAULT 1,
    items_json TEXT NOT NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    deposit REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    terms_text TEXT NOT NULL DEFAULT '',
    payment_status TEXT NOT NULL DEFAULT 'draft',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_config (
    id TEXT PRIMARY KEY,
    config_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sequences (
    seq_key TEXT PRIMARY KEY,
    current_value INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS admin_auth (
    id TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

function ensureColumn(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('enquiries', 'deposit_amount', 'REAL');
ensureColumn('enquiries', 'payment_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('enquiries', 'payment_transaction_ref', "TEXT NOT NULL DEFAULT ''");
ensureColumn('enquiries', 'amount_transferred', 'REAL');
ensureColumn('enquiries', 'payment_submitted_at', "TEXT NOT NULL DEFAULT ''");

ensureColumn('bookings', 'payment_date', "TEXT NOT NULL DEFAULT ''");
ensureColumn('bookings', 'amount_transferred', 'REAL');

function seedInitialData() {
  const catCount = (db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }).cnt;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    for (const cat of INITIAL_CATEGORIES) {
      insertCat.run(cat.id, cat.name, cat.slug, cat.description, cat.sortOrder);
    }
  }

  const eqCount = (db.prepare('SELECT COUNT(*) as cnt FROM equipment').get() as { cnt: number }).cnt;
  if (eqCount === 0) {
    const insertEq = db.prepare(`
      INSERT INTO equipment (
        id, slug, name, brand, model, category_id, category_name, description,
        specs_json, whats_included_json, daily_rate, stock_qty, availability_status,
        featured, published, archived, sort_order, main_image_url, gallery_images_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of INITIAL_EQUIPMENT) {
      insertEq.run(
        item.id,
        item.slug,
        item.name,
        item.brand,
        item.model,
        item.categoryId,
        item.categoryName,
        item.description,
        JSON.stringify(item.specs),
        JSON.stringify(item.whatsIncluded),
        item.dailyRate,
        item.stockQty,
        item.availabilityStatus,
        item.featured ? 1 : 0,
        item.published ? 1 : 0,
        item.archived ? 1 : 0,
        item.sortOrder,
        item.mainImageUrl,
        JSON.stringify(item.galleryImages),
        item.updatedAt
      );
    }
  }

  const imgCount = (db.prepare('SELECT COUNT(*) as cnt FROM equipment_images').get() as { cnt: number }).cnt;
  if (imgCount === 0) {
    const insertImg = db.prepare(`
      INSERT INTO equipment_images (
        id, equipment_id, original_filename, url, category_name, brand_model,
        is_main, needs_review, source_note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const img of INITIAL_IMAGES) {
      insertImg.run(
        img.id,
        img.equipmentId,
        img.originalFilename,
        img.url,
        img.categoryName,
        img.brandModel,
        img.isMain ? 1 : 0,
        img.needsReview ? 1 : 0,
        img.sourceNote,
        img.createdAt
      );
    }
  }

  const cfgCount = (db.prepare('SELECT COUNT(*) as cnt FROM site_config').get() as { cnt: number }).cnt;
  if (cfgCount === 0) {
    db.prepare('INSERT INTO site_config (id, config_json, updated_at) VALUES (?, ?, ?)').run(
      'main',
      JSON.stringify(INITIAL_SITE_CONFIG),
      new Date().toISOString()
    );
  }
}

seedInitialData();

export function safeResolveUnder(baseDir: string, untrustedName: string): string | null {
  const sanitized = path.basename(untrustedName);
  if (!sanitized || sanitized === '.' || sanitized === '..') return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, sanitized);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function saveBase64ImageToDir(
  baseDir: string,
  dataUrl: string,
  maxBytes = 6 * 1024 * 1024
): { fileName: string; mimeType: string } {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Only JPEG, PNG, or WebP images are permitted.');
  }
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = MIME_TO_EXT[mimeType];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Image size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))}MB.`);
  }
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const fullPath = safeResolveUnder(baseDir, fileName);
  if (!fullPath) {
    throw new Error('Invalid destination file path.');
  }
  fs.writeFileSync(fullPath, buffer);
  return { fileName, mimeType };
}

export function getNextReference(prefix: 'RW-QT' | 'RW-INV' | 'RW-BK' | 'RW-ENQ'): string {
  const year = new Date().getFullYear();
  const seqKey = `${prefix}-${year}`;
  const existing = db.prepare('SELECT current_value FROM sequences WHERE seq_key = ?').get(seqKey) as
    | { current_value: number }
    | undefined;
  const nextVal = (existing?.current_value ?? 0) + 1;
  db.prepare(
    'INSERT INTO sequences (seq_key, current_value) VALUES (?, ?) ON CONFLICT(seq_key) DO UPDATE SET current_value = excluded.current_value'
  ).run(seqKey, nextVal);
  return formatReferenceNumber(prefix, year, nextVal);
}

export function getSiteConfig(): SiteConfigRecord {
  const row = db.prepare('SELECT config_json FROM site_config WHERE id = ?').get('main') as
    | { config_json: string }
    | undefined;
  if (!row) return INITIAL_SITE_CONFIG;
  try {
    return JSON.parse(row.config_json) as SiteConfigRecord;
  } catch {
    return INITIAL_SITE_CONFIG;
  }
}

export function saveSiteConfig(config: SiteConfigRecord): SiteConfigRecord {
  db.prepare('UPDATE site_config SET config_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(config),
    new Date().toISOString(),
    'main'
  );
  return config;
}

export function listCategories(): CategoryRecord[] {
  const rows = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all() as Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    sort_order: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    sortOrder: r.sort_order,
  }));
}

export function listEquipment(includeUnpublished = false): EquipmentRecord[] {
  const sql = includeUnpublished
    ? 'SELECT * FROM equipment ORDER BY sort_order ASC, name ASC'
    : 'SELECT * FROM equipment WHERE published = 1 AND archived = 0 ORDER BY sort_order ASC, name ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    brand: String(r.brand),
    model: String(r.model),
    categoryId: String(r.category_id),
    categoryName: String(r.category_name),
    description: String(r.description),
    specs: JSON.parse(String(r.specs_json || '{}')),
    whatsIncluded: JSON.parse(String(r.whats_included_json || '[]')),
    dailyRate: r.daily_rate === null || r.daily_rate === undefined ? null : Number(r.daily_rate),
    stockQty: r.stock_qty === null || r.stock_qty === undefined ? null : Number(r.stock_qty),
    availabilityStatus: String(r.availability_status) as EquipmentRecord['availabilityStatus'],
    featured: Boolean(r.featured),
    published: Boolean(r.published),
    archived: Boolean(r.archived),
    sortOrder: Number(r.sort_order),
    mainImageUrl: String(r.main_image_url),
    galleryImages: JSON.parse(String(r.gallery_images_json || '[]')),
    updatedAt: String(r.updated_at),
  }));
}

export function listImages(): EquipmentImageRecord[] {
  const rows = db.prepare('SELECT * FROM equipment_images ORDER BY created_at DESC, original_filename ASC').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    equipmentId: r.equipment_id ? String(r.equipment_id) : null,
    originalFilename: String(r.original_filename),
    url: String(r.url),
    categoryName: String(r.category_name),
    brandModel: String(r.brand_model),
    isMain: Boolean(r.is_main),
    needsReview: Boolean(r.needs_review),
    sourceNote: String(r.source_note),
    createdAt: String(r.created_at),
  }));
}

export function listEnquiries(): RentalEnquiryRecord[] {
  const rows = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    referenceNo: String(r.reference_no),
    customerName: String(r.customer_name),
    icPassportNumber: String(r.ic_passport_number),
    phone: String(r.phone),
    email: String(r.email),
    companyName: String(r.company_name),
    rentalPurpose: String(r.rental_purpose),
    enquiryType: String(r.enquiry_type) as RentalEnquiryRecord['enquiryType'],
    startDate: String(r.start_date),
    returnDate: String(r.return_date),
    items: JSON.parse(String(r.items_json || '[]')),
    additionalNotes: String(r.additional_notes),
    estimatedTotal: r.estimated_total === null || r.estimated_total === undefined ? null : Number(r.estimated_total),
    depositAmount: r.deposit_amount === null || r.deposit_amount === undefined ? null : Number(r.deposit_amount),
    paymentDate: String(r.payment_date || ''),
    paymentTransactionRef: String(r.payment_transaction_ref || ''),
    amountTransferred: r.amount_transferred === null || r.amount_transferred === undefined ? null : Number(r.amount_transferred),
    paymentSubmittedAt: String(r.payment_submitted_at || ''),
    privacyConsent: Boolean(r.privacy_consent),
    icFrontDocId: r.ic_front_doc_id ? String(r.ic_front_doc_id) : null,
    icBackDocId: r.ic_back_doc_id ? String(r.ic_back_doc_id) : null,
    icDocsPurged: Boolean(r.ic_docs_purged),
    retentionExpiresAt: String(r.retention_expires_at),
    status: String(r.status) as RentalEnquiryRecord['status'],
    createdAt: String(r.created_at),
  }));
}

export function listBookings(): BookingRecord[] {
  const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    referenceNo: String(r.reference_no),
    enquiryId: r.enquiry_id ? String(r.enquiry_id) : null,
    customerName: String(r.customer_name),
    phone: String(r.phone),
    email: String(r.email),
    companyName: String(r.company_name),
    startDate: String(r.start_date),
    returnDate: String(r.return_date),
    items: JSON.parse(String(r.items_json || '[]')),
    status: String(r.status) as BookingRecord['status'],
    totalAmount: r.total_amount === null || r.total_amount === undefined ? null : Number(r.total_amount),
    depositAmount: r.deposit_amount === null || r.deposit_amount === undefined ? null : Number(r.deposit_amount),
    paymentStatus: String(r.payment_status) as BookingRecord['paymentStatus'],
    paymentReference: String(r.payment_reference),
    paymentDate: String(r.payment_date || ''),
    amountTransferred: r.amount_transferred === null || r.amount_transferred === undefined ? null : Number(r.amount_transferred),
    notes: String(r.notes),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listAvailabilityBlocks(): AvailabilityBlockRecord[] {
  const rows = db.prepare('SELECT * FROM availability_blocks ORDER BY start_date ASC').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    equipmentId: String(r.equipment_id),
    equipmentName: String(r.equipment_name),
    startDate: String(r.start_date),
    endDate: String(r.end_date),
    status: String(r.status) as AvailabilityBlockRecord['status'],
    quantityBlocked: Number(r.quantity_blocked),
    reason: String(r.reason),
    bookingId: r.booking_id ? String(r.booking_id) : null,
    createdAt: String(r.created_at),
  }));
}

export function listQuotationsInvoices(): QuotationInvoiceRecord[] {
  const rows = db.prepare('SELECT * FROM quotations_invoices ORDER BY created_at DESC').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    docType: String(r.doc_type) as QuotationInvoiceRecord['docType'],
    referenceNo: String(r.reference_no),
    bookingId: r.booking_id ? String(r.booking_id) : null,
    enquiryId: r.enquiry_id ? String(r.enquiry_id) : null,
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: String(r.customer_phone),
    customerCompany: String(r.customer_company),
    startDate: String(r.start_date),
    returnDate: String(r.return_date),
    rentalDays: Number(r.rental_days),
    items: JSON.parse(String(r.items_json || '[]')),
    subtotal: Number(r.subtotal),
    discount: Number(r.discount),
    deposit: Number(r.deposit),
    total: Number(r.total),
    termsText: String(r.terms_text),
    paymentStatus: String(r.payment_status) as QuotationInvoiceRecord['paymentStatus'],
    notes: String(r.notes),
    createdAt: String(r.created_at),
  }));
}
