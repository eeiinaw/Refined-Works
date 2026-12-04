import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  claimInitialAdminPassword,
  getEnvPasscode,
  hasClaimedPassword,
  issueAdminToken,
  requireAdminAuth,
  updateClaimedAdminPassword,
  verifyAdminPassword,
  verifyAdminToken,
} from './server/auth.ts';
import {
  PRIVATE_DOCS_DIR,
  PUBLIC_UPLOADS_DIR,
  db,
  getNextReference,
  getSiteConfig,
  listAvailabilityBlocks,
  listBookings,
  listCategories,
  listEnquiries,
  listEquipment,
  listImages,
  listQuotationsInvoices,
  safeResolveUnder,
  saveBase64ImageToDir,
  saveSiteConfig,
} from './server/db.ts';
import { THEME_PRESETS } from './src/data/seedCatalog.ts';
import { calculateConfiguredDeposit, calculateEstimate, calculateRentalDays } from './src/utils/rentalMath.ts';
import type { EquipmentRecord, SiteConfigRecord } from './src/types/index.ts';

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '20mb' }));

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// Public route for Admin-uploaded equipment / logo images (never IC documents)
app.get('/api/uploads/:filename', (req, res) => {
  const fullPath = safeResolveUnder(PUBLIC_UPLOADS_DIR, req.params.filename);
  if (!fullPath || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.sendFile(fullPath);
});

// Public bootstrap payload (excludes PII, enquiries, bookings, draft theme)
app.get('/api/bootstrap', (_req, res) => {
  const categories = listCategories();
  const equipment = listEquipment(false);
  const siteConfig = getSiteConfig();
  const availabilityBlocks = listAvailabilityBlocks();

  // Also include confirmed booking equipment date blocks (without customer PII)
  const bookings = listBookings();
  const bookingBlocks = bookings
    .filter(
      (b) =>
        b.status === 'Confirmed' ||
        b.status === 'reserved' ||
        b.status === 'on_rental' ||
        b.status === 'internal_block'
    )
    .flatMap((b) =>
      b.items.map((item) => ({
        id: `bk-${b.id}-${item.equipmentId}`,
        equipmentId: item.equipmentId,
        equipmentName: item.name,
        startDate: b.startDate,
        endDate: b.returnDate,
        status: b.status === 'on_rental' ? ('on_rental' as const) : ('reserved' as const),
        quantityBlocked: item.quantity,
        reason: 'Confirmed booking schedule',
        bookingId: b.id,
        createdAt: b.createdAt,
      }))
    );

  res.json({
    categories,
    equipment,
    siteConfig,
    availabilityBlocks: [...availabilityBlocks, ...bookingBlocks],
  });
});

// Public rental enquiry submission (stores IC front/back in private folder outside public)
app.post('/api/enquiries', (req, res) => {
  try {
    const body = req.body ?? {};
    const customerName = String(body.customerName || '').trim();
    const icPassportNumber = String(body.icPassportNumber || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const companyName = String(body.companyName || '').trim();
    const rentalPurpose = String(body.rentalPurpose || '').trim();
    const enquiryType = String(body.enquiryType || 'Standard Rental').trim();
    const startDate = String(body.startDate || '').trim();
    const returnDate = String(body.returnDate || '').trim();
    const additionalNotes = String(body.additionalNotes || '').trim();
    const privacyConsent = Boolean(body.privacyConsent);
    const itemsRaw = Array.isArray(body.items) ? body.items : [];
    const icFrontBase64 = typeof body.icFrontImage === 'string' ? body.icFrontImage : '';
    const icBackBase64 = typeof body.icBackImage === 'string' ? body.icBackImage : '';

    if (!customerName || !icPassportNumber || !phone || !email || !rentalPurpose || !startDate || !returnDate) {
      res.status(400).json({ error: 'All required contact, identity, purpose, and rental date fields must be filled.' });
      return;
    }
    if (!privacyConsent) {
      res.status(400).json({ error: 'Explicit privacy notice consent is required before submitting.' });
      return;
    }
    if (itemsRaw.length === 0) {
      res.status(400).json({ error: 'Please select at least one equipment item.' });
      return;
    }
    if (!icFrontBase64 || !icBackBase64) {
      res.status(400).json({ error: 'Both IC Front and IC Back images are required for identity verification.' });
      return;
    }

    const allEquipment = listEquipment(true);
    const eqMap = new Map(allEquipment.map((e) => [e.id, e]));
    const normalizedItems = itemsRaw.map((item: Record<string, unknown>) => {
      const eq = eqMap.get(String(item.equipmentId || ''));
      if (!eq) {
        throw new Error('One or more selected equipment items were not found.');
      }
      const quantity = Math.max(1, Math.min(50, Math.floor(Number(item.quantity || 1))));
      return {
        equipmentId: eq.id,
        name: eq.name,
        brand: eq.brand,
        model: eq.model,
        quantity,
        dailyRate: eq.dailyRate,
      };
    });

    const enquiryId = `enq-${crypto.randomUUID()}`;
    const referenceNo = getNextReference('RW-ENQ');
    const now = new Date();
    const siteConfig = getSiteConfig();
    const retentionDays = Math.max(7, Number(siteConfig.icRetentionDays || 90));
    const expiresAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const frontSaved = saveBase64ImageToDir(PRIVATE_DOCS_DIR, icFrontBase64);
    const backSaved = saveBase64ImageToDir(PRIVATE_DOCS_DIR, icBackBase64);
    const frontDocId = `doc-${crypto.randomUUID()}`;
    const backDocId = `doc-${crypto.randomUUID()}`;

    const days = calculateRentalDays(startDate, returnDate);
    const estimate = calculateEstimate(normalizedItems, days);
    const isLongTerm = enquiryType === 'Long-Term Rental' || days >= 7;
    const rentalCharges = isLongTerm ? null : estimate.estimatedTotal;
    const depositAmount = calculateConfiguredDeposit(rentalCharges, siteConfig.bankSettings);
    const totalAmountPayable =
      rentalCharges !== null
        ? Number((rentalCharges + (depositAmount ?? 0)).toFixed(2))
        : depositAmount;

    const insertDoc = db.prepare(
      'INSERT INTO private_documents (id, enquiry_id, side, mime_type, file_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertDoc.run(frontDocId, enquiryId, 'front', frontSaved.mimeType, frontSaved.fileName, now.toISOString());
    insertDoc.run(backDocId, enquiryId, 'back', backSaved.mimeType, backSaved.fileName, now.toISOString());

    db.prepare(`
      INSERT INTO enquiries (
        id, reference_no, customer_name, ic_passport_number, phone, email, company_name,
        rental_purpose, enquiry_type, start_date, return_date, items_json, additional_notes,
        estimated_total, deposit_amount, privacy_consent, ic_front_doc_id, ic_back_doc_id, ic_docs_purged,
        retention_expires_at, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      enquiryId,
      referenceNo,
      customerName,
      icPassportNumber,
      phone,
      email,
      companyName,
      rentalPurpose,
      enquiryType,
      startDate,
      returnDate,
      JSON.stringify(normalizedItems),
      additionalNotes,
      rentalCharges,
      depositAmount,
      1,
      frontDocId,
      backDocId,
      0,
      expiresAt,
      'Awaiting Payment',
      now.toISOString()
    );

    res.status(201).json({
      id: enquiryId,
      referenceNo,
      customerName,
      phone,
      email,
      enquiryType,
      startDate,
      returnDate,
      days,
      items: normalizedItems,
      rentalCharges,
      depositAmount,
      totalAmountPayable,
      hasUnconfirmedRates: estimate.hasUnconfirmedRates,
      status: 'Awaiting Payment',
      createdAt: now.toISOString(),
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to submit rental enquiry.' });
  }
});

// Customer payment confirmation submission (never auto-verifies payment or confirms booking)
app.post('/api/enquiries/:id/confirm-payment', (req, res) => {
  try {
    const body = req.body ?? {};
    const referenceNo = String(body.referenceNo || '').trim();
    const paymentMade = Boolean(body.paymentMade);
    const paymentDate = String(body.paymentDate || '').trim();
    const transactionRef = String(body.transactionRef || '').trim().slice(0, 120);
    const amountTransferred = Number(body.amountTransferred);

    if (!referenceNo) {
      res.status(400).json({ error: 'Booking reference is required to confirm payment.' });
      return;
    }
    if (!paymentMade) {
      res.status(400).json({ error: 'Please confirm that payment has been made before continuing.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
      res.status(400).json({ error: 'Please provide a valid payment date.' });
      return;
    }
    if (!Number.isFinite(amountTransferred) || amountTransferred <= 0) {
      res.status(400).json({ error: 'Please enter a valid transferred amount in RM.' });
      return;
    }

    const enq = db
      .prepare('SELECT id, reference_no, status FROM enquiries WHERE id = ? AND reference_no = ?')
      .get(req.params.id, referenceNo) as
      | { id: string; reference_no: string; status: string }
      | undefined;

    if (!enq) {
      res.status(404).json({ error: 'Matching rental enquiry was not found.' });
      return;
    }
    if (enq.status === 'Rejected' || enq.status === 'Cancelled' || enq.status === 'rejected') {
      res.status(400).json({ error: 'This enquiry has been closed and cannot accept payment confirmation.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const normalizedAmount = Number(amountTransferred.toFixed(2));
    db.prepare(`
      UPDATE enquiries SET
        payment_date = ?,
        payment_transaction_ref = ?,
        amount_transferred = ?,
        payment_submitted_at = ?,
        status = CASE WHEN status = 'Confirmed' THEN status ELSE 'Payment Submitted' END
      WHERE id = ?
    `).run(paymentDate, transactionRef, normalizedAmount, nowIso, enq.id);

    res.json({
      ok: true,
      status: enq.status === 'Confirmed' ? 'Confirmed' : 'Payment Submitted',
      paymentStatus: 'Awaiting Admin Verification',
      paymentDate,
      transactionRef,
      amountTransferred: normalizedAmount,
      paymentSubmittedAt: nowIso,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to record payment submission.' });
  }
});

// Admin Auth Routes
app.get('/api/admin/auth/status', (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  res.json({
    configuredViaEnv: Boolean(getEnvPasscode()),
    claimed: hasClaimedPassword(),
    authenticated: verifyAdminToken(token),
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  const password = String(req.body?.password || '').trim();
  if (password.length < 8) {
    res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
    return;
  }
  if (getEnvPasscode()) {
    res.status(403).json({ error: 'Passcode is configured via server environment; first-run claim is disabled.' });
    return;
  }
  const ok = claimInitialAdminPassword(password);
  if (!ok) {
    res.status(409).json({ error: 'Administrator account has already been claimed. Please sign in.' });
    return;
  }
  res.status(201).json({ token: issueAdminToken() });
});

app.post('/api/admin/auth/login', (req, res) => {
  const password = String(req.body?.password || '').trim();
  if (!password) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }
  res.json({ token: issueAdminToken() });
});

app.post('/api/admin/auth/change-password', requireAdminAuth, (req, res) => {
  if (getEnvPasscode()) {
    res.status(400).json({ error: 'ADMIN_PASSCODE is controlled via server environment secrets.' });
    return;
  }
  const currentPassword = String(req.body?.currentPassword || '').trim();
  const newPassword = String(req.body?.newPassword || '').trim();
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  const ok = updateClaimedAdminPassword(currentPassword, newPassword);
  if (!ok) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  res.json({ ok: true });
});

// Protected Admin Data Routes
app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
  const enquiries = listEnquiries();
  const bookings = listBookings();
  const customerMap = new Map<
    string,
    {
      name: string;
      email: string;
      phone: string;
      companyName: string;
      enquiryCount: number;
      bookingCount: number;
      lastActivity: string;
    }
  >();

  for (const enq of enquiries) {
    const key = enq.email.toLowerCase() || enq.phone;
    const prev = customerMap.get(key);
    customerMap.set(key, {
      name: enq.customerName,
      email: enq.email,
      phone: enq.phone,
      companyName: enq.companyName,
      enquiryCount: (prev?.enquiryCount ?? 0) + 1,
      bookingCount: prev?.bookingCount ?? 0,
      lastActivity: prev && prev.lastActivity > enq.createdAt ? prev.lastActivity : enq.createdAt,
    });
  }

  for (const bk of bookings) {
    const key = bk.email.toLowerCase() || bk.phone;
    const prev = customerMap.get(key);
    customerMap.set(key, {
      name: bk.customerName,
      email: bk.email,
      phone: bk.phone,
      companyName: bk.companyName,
      enquiryCount: prev?.enquiryCount ?? 0,
      bookingCount: (prev?.bookingCount ?? 0) + 1,
      lastActivity: prev && prev.lastActivity > bk.createdAt ? prev.lastActivity : bk.createdAt,
    });
  }

  res.json({
    categories: listCategories(),
    equipment: listEquipment(true),
    images: listImages(),
    enquiries,
    bookings,
    availabilityBlocks: listAvailabilityBlocks(),
    documents: listQuotationsInvoices(),
    customers: Array.from(customerMap.values()),
    siteConfig: getSiteConfig(),
    backendInfo: {
      activeEngine: 'SQLite (Server-Side Persistent Database)',
      privateDocumentStorage: 'Server-side isolated directory (data/private_ic_docs)',
      supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      adminPasscodeSource: getEnvPasscode() ? 'Environment Secret (ADMIN_PASSCODE)' : 'Server-Side Scrypt Credential',
    },
  });
});

// Serve protected IC documents ONLY to authenticated Admin
app.get('/api/admin/documents/:docId', requireAdminAuth, (req, res) => {
  const row = db
    .prepare('SELECT file_name, mime_type FROM private_documents WHERE id = ?')
    .get(req.params.docId) as { file_name: string; mime_type: string } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Private identity document not found or purged.' });
    return;
  }
  const fullPath = safeResolveUnder(PRIVATE_DOCS_DIR, row.file_name);
  if (!fullPath || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Identity document file missing or already purged.' });
    return;
  }
  res.setHeader('Content-Type', row.mime_type);
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(fullPath);
});

// Category CRUD
app.post('/api/admin/categories', requireAdminAuth, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 4)}`;
  const description = String(req.body?.description || '').trim();
  const sortOrder = Number(req.body?.sortOrder ?? listCategories().length + 1);
  db.prepare('INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)').run(
    id,
    name,
    slug,
    description,
    sortOrder
  );
  res.status(201).json({ id, name, slug, description, sortOrder });
});

app.put('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  const sortOrder = Number(req.body?.sortOrder ?? 0);
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  db.prepare('UPDATE categories SET name = ?, description = ?, sort_order = ? WHERE id = ?').run(
    name,
    description,
    sortOrder,
    req.params.id
  );
  db.prepare('UPDATE equipment SET category_name = ? WHERE category_id = ?').run(name, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
  const inUse = (db.prepare('SELECT COUNT(*) as cnt FROM equipment WHERE category_id = ?').get(req.params.id) as { cnt: number }).cnt;
  if (inUse > 0) {
    res.status(400).json({ error: 'Reassign or remove equipment in this category before deleting it.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Equipment CRUD & Reorder
app.post('/api/admin/equipment', requireAdminAuth, (req, res) => {
  try {
    const body = req.body ?? {};
    const name = String(body.name || '').trim();
    const categoryId = String(body.categoryId || '').trim();
    if (!name || !categoryId) {
      res.status(400).json({ error: 'Equipment name and category are required.' });
      return;
    }
    const cat = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(categoryId) as
      | { id: string; name: string }
      | undefined;
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const id = `eq-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 4)}`;
    const dailyRate =
      body.dailyRate === null || body.dailyRate === undefined || body.dailyRate === ''
        ? null
        : Number(body.dailyRate);
    const stockQty =
      body.stockQty === null || body.stockQty === undefined || body.stockQty === ''
        ? null
        : Math.max(0, Math.floor(Number(body.stockQty)));
    const galleryImages = Array.isArray(body.galleryImages) ? body.galleryImages.map(String) : [];
    const mainImageUrl = String(body.mainImageUrl || galleryImages[0] || '');
    const now = new Date().toISOString();
    const sortOrder = Number(body.sortOrder ?? listEquipment(true).length + 1);

    db.prepare(`
      INSERT INTO equipment (
        id, slug, name, brand, model, category_id, category_name, description,
        specs_json, whats_included_json, daily_rate, stock_qty, availability_status,
        featured, published, archived, sort_order, main_image_url, gallery_images_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      name,
      String(body.brand || '').trim(),
      String(body.model || '').trim(),
      cat.id,
      cat.name,
      String(body.description || '').trim(),
      JSON.stringify(body.specs && typeof body.specs === 'object' ? body.specs : {}),
      JSON.stringify(Array.isArray(body.whatsIncluded) ? body.whatsIncluded.map(String) : []),
      dailyRate,
      stockQty,
      String(body.availabilityStatus || 'contact_admin'),
      body.featured ? 1 : 0,
      body.published === false ? 0 : 1,
      body.archived ? 1 : 0,
      sortOrder,
      mainImageUrl,
      JSON.stringify(galleryImages),
      now
    );

    res.status(201).json({ id, slug });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create equipment.' });
  }
});

app.put('/api/admin/equipment/:id', requireAdminAuth, (req, res) => {
  try {
    const body = req.body ?? {};
    const existing = db.prepare('SELECT id FROM equipment WHERE id = ?').get(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Equipment item not found.' });
      return;
    }
    const categoryId = String(body.categoryId || '').trim();
    const cat = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(categoryId) as
      | { id: string; name: string }
      | undefined;
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const dailyRate =
      body.dailyRate === null || body.dailyRate === undefined || body.dailyRate === ''
        ? null
        : Number(body.dailyRate);
    const stockQty =
      body.stockQty === null || body.stockQty === undefined || body.stockQty === ''
        ? null
        : Math.max(0, Math.floor(Number(body.stockQty)));
    const galleryImages = Array.isArray(body.galleryImages) ? body.galleryImages.map(String) : [];
    const mainImageUrl = String(body.mainImageUrl || galleryImages[0] || '');

    db.prepare(`
      UPDATE equipment SET
        name = ?, brand = ?, model = ?, category_id = ?, category_name = ?,
        description = ?, specs_json = ?, whats_included_json = ?, daily_rate = ?,
        stock_qty = ?, availability_status = ?, featured = ?, published = ?,
        archived = ?, sort_order = ?, main_image_url = ?, gallery_images_json = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(body.name || '').trim(),
      String(body.brand || '').trim(),
      String(body.model || '').trim(),
      cat.id,
      cat.name,
      String(body.description || '').trim(),
      JSON.stringify(body.specs && typeof body.specs === 'object' ? body.specs : {}),
      JSON.stringify(Array.isArray(body.whatsIncluded) ? body.whatsIncluded.map(String) : []),
      dailyRate,
      stockQty,
      String(body.availabilityStatus || 'contact_admin'),
      body.featured ? 1 : 0,
      body.published ? 1 : 0,
      body.archived ? 1 : 0,
      Number(body.sortOrder ?? 0),
      mainImageUrl,
      JSON.stringify(galleryImages),
      new Date().toISOString(),
      req.params.id
    );

    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update equipment.' });
  }
});

app.post('/api/admin/equipment/reorder', requireAdminAuth, (req, res) => {
  const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds.map(String) : [];
  const stmt = db.prepare('UPDATE equipment SET sort_order = ? WHERE id = ?');
  orderedIds.forEach((id: string, index: number) => {
    stmt.run(index + 1, id);
  });
  res.json({ ok: true });
});

app.delete('/api/admin/equipment/:id', requireAdminAuth, (req, res) => {
  db.prepare('DELETE FROM equipment WHERE id = ?').run(req.params.id);
  db.prepare('UPDATE equipment_images SET equipment_id = NULL, needs_review = 1 WHERE equipment_id = ?').run(
    req.params.id
  );
  res.json({ ok: true });
});

// Upload public equipment/logo image & register in Image Library
app.post('/api/admin/uploads', requireAdminAuth, (req, res) => {
  try {
    const dataUrl = String(req.body?.dataUrl || '');
    const originalFilename = String(req.body?.originalFilename || 'uploaded-image.png').trim();
    const equipmentId = req.body?.equipmentId ? String(req.body.equipmentId) : null;
    const categoryName = String(req.body?.categoryName || 'Unassigned').trim();
    const brandModel = String(req.body?.brandModel || '').trim();
    const isMain = Boolean(req.body?.isMain);

    const saved = saveBase64ImageToDir(PUBLIC_UPLOADS_DIR, dataUrl);
    const url = `/api/uploads/${saved.fileName}`;
    const imgId = `img-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO equipment_images (
        id, equipment_id, original_filename, url, category_name, brand_model,
        is_main, needs_review, source_note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      imgId,
      equipmentId,
      originalFilename,
      url,
      categoryName,
      brandModel,
      isMain ? 1 : 0,
      equipmentId ? 0 : 1,
      equipmentId ? 'Uploaded by administrator' : 'Unidentified upload — assign to equipment',
      now
    );

    if (equipmentId) {
      const eqRow = db
        .prepare('SELECT main_image_url, gallery_images_json FROM equipment WHERE id = ?')
        .get(equipmentId) as { main_image_url: string; gallery_images_json: string } | undefined;
      if (eqRow) {
        const gallery: string[] = JSON.parse(eqRow.gallery_images_json || '[]');
        if (!gallery.includes(url)) gallery.push(url);
        const nextMain = isMain || !eqRow.main_image_url ? url : eqRow.main_image_url;
        if (isMain) {
          db.prepare('UPDATE equipment_images SET is_main = 0 WHERE equipment_id = ? AND id != ?').run(
            equipmentId,
            imgId
          );
        }
        db.prepare('UPDATE equipment SET main_image_url = ?, gallery_images_json = ?, updated_at = ? WHERE id = ?').run(
          nextMain,
          JSON.stringify(gallery),
          now,
          equipmentId
        );
      }
    }

    res.status(201).json({ id: imgId, url });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

// Reassign or confirm image in Image Library
app.put('/api/admin/images/:id', requireAdminAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM equipment_images WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Image record not found.' });
    return;
  }

  const equipmentId = req.body?.equipmentId ? String(req.body.equipmentId) : null;
  const isMain = Boolean(req.body?.isMain);
  const needsReview = Boolean(req.body?.needsReview);
  const categoryName = String(req.body?.categoryName ?? existing.category_name);
  const brandModel = String(req.body?.brandModel ?? existing.brand_model);
  const sourceNote = String(req.body?.sourceNote ?? existing.source_note);
  const imageUrl = String(existing.url);

  db.prepare(`
    UPDATE equipment_images SET
      equipment_id = ?, category_name = ?, brand_model = ?, is_main = ?, needs_review = ?, source_note = ?
    WHERE id = ?
  `).run(equipmentId, categoryName, brandModel, isMain ? 1 : 0, needsReview ? 1 : 0, sourceNote, req.params.id);

  if (equipmentId) {
    const eq = db.prepare('SELECT main_image_url, gallery_images_json FROM equipment WHERE id = ?').get(equipmentId) as
      | { main_image_url: string; gallery_images_json: string }
      | undefined;
    if (eq) {
      const gallery: string[] = JSON.parse(eq.gallery_images_json || '[]');
      if (!gallery.includes(imageUrl)) gallery.push(imageUrl);
      const nextMain = isMain || !eq.main_image_url ? imageUrl : eq.main_image_url;
      if (isMain) {
        db.prepare('UPDATE equipment_images SET is_main = 0 WHERE equipment_id = ? AND id != ?').run(
          equipmentId,
          req.params.id
        );
      }
      db.prepare('UPDATE equipment SET main_image_url = ?, gallery_images_json = ?, updated_at = ? WHERE id = ?').run(
        nextMain,
        JSON.stringify(gallery),
        new Date().toISOString(),
        equipmentId
      );
    }
  }

  res.json({ ok: true });
});

app.delete('/api/admin/images/:id', requireAdminAuth, (req, res) => {
  db.prepare('DELETE FROM equipment_images WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Enquiry management & Admin-only payment verification / conversion to Confirmed Booking
const ALLOWED_ENQUIRY_STATUSES = [
  'Enquiry Submitted',
  'Awaiting Payment',
  'Payment Submitted',
  'Payment Verification',
  'Confirmed',
  'Rejected',
  'Cancelled',
  'pending',
  'reviewed',
  'approved',
  'rejected',
  'converted',
];

app.put('/api/admin/enquiries/:id/status', requireAdminAuth, (req, res) => {
  const status = String(req.body?.status || '').trim();
  if (!ALLOWED_ENQUIRY_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid enquiry status.' });
    return;
  }
  db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/enquiries/:id/convert-booking', requireAdminAuth, (req, res) => {
  const enq = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!enq) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  const existingBooking = db
    .prepare('SELECT id, reference_no FROM bookings WHERE enquiry_id = ?')
    .get(String(enq.id)) as { id: string; reference_no: string } | undefined;

  const now = new Date().toISOString();
  const verifyPayment = Boolean(req.body?.verifyPayment);
  const bookingStatus = String(req.body?.bookingStatus || 'Confirmed');
  const paymentStatus = String(
    req.body?.paymentStatus || (verifyPayment ? 'paid' : 'unverified')
  );
  const depositAmount =
    req.body?.depositAmount !== undefined
      ? req.body.depositAmount === null
        ? null
        : Number(req.body.depositAmount)
      : enq.deposit_amount === null || enq.deposit_amount === undefined
        ? null
        : Number(enq.deposit_amount);
  const totalAmount =
    req.body?.totalAmount !== undefined
      ? req.body.totalAmount === null
        ? null
        : Number(req.body.totalAmount)
      : enq.estimated_total === null || enq.estimated_total === undefined
        ? null
        : Number(enq.estimated_total);

  if (existingBooking) {
    db.prepare(`
      UPDATE bookings SET
        status = ?, total_amount = ?, deposit_amount = ?, payment_status = ?,
        payment_reference = ?, payment_date = ?, amount_transferred = ?, updated_at = ?
      WHERE id = ?
    `).run(
      bookingStatus,
      totalAmount,
      depositAmount,
      paymentStatus,
      String(enq.payment_transaction_ref || ''),
      String(enq.payment_date || ''),
      enq.amount_transferred === null || enq.amount_transferred === undefined
        ? null
        : Number(enq.amount_transferred),
      now,
      existingBooking.id
    );
    db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run('Confirmed', String(enq.id));
    res.json({ id: existingBooking.id, referenceNo: existingBooking.reference_no });
    return;
  }

  const bookingId = `bk-${crypto.randomUUID().slice(0, 8)}`;
  const referenceNo = getNextReference('RW-BK');

  db.prepare(`
    INSERT INTO bookings (
      id, reference_no, enquiry_id, customer_name, phone, email, company_name,
      start_date, return_date, items_json, status, total_amount, deposit_amount,
      payment_status, payment_reference, payment_date, amount_transferred, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    bookingId,
    referenceNo,
    String(enq.id),
    String(enq.customer_name),
    String(enq.phone),
    String(enq.email),
    String(enq.company_name),
    String(enq.start_date),
    String(enq.return_date),
    String(enq.items_json),
    bookingStatus,
    totalAmount,
    depositAmount,
    paymentStatus,
    String(enq.payment_transaction_ref || ''),
    String(enq.payment_date || ''),
    enq.amount_transferred === null || enq.amount_transferred === undefined
      ? null
      : Number(enq.amount_transferred),
    String(enq.additional_notes || ''),
    now,
    now
  );

  db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run('Confirmed', String(enq.id));
  res.status(201).json({ id: bookingId, referenceNo });
});

function purgeEnquiryDocs(enquiryId: string): number {
  const docs = db.prepare('SELECT id, file_name FROM private_documents WHERE enquiry_id = ?').all(enquiryId) as Array<{
    id: string;
    file_name: string;
  }>;
  let removed = 0;
  for (const doc of docs) {
    const fullPath = safeResolveUnder(PRIVATE_DOCS_DIR, doc.file_name);
    if (fullPath && fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    removed++;
  }
  db.prepare('DELETE FROM private_documents WHERE enquiry_id = ?').run(enquiryId);
  db.prepare(
    'UPDATE enquiries SET ic_front_doc_id = NULL, ic_back_doc_id = NULL, ic_docs_purged = 1 WHERE id = ?'
  ).run(enquiryId);
  return removed;
}

app.delete('/api/admin/enquiries/:id/documents', requireAdminAuth, (req, res) => {
  const removed = purgeEnquiryDocs(req.params.id);
  res.json({ ok: true, removed });
});

app.post('/api/admin/retention/purge', requireAdminAuth, (_req, res) => {
  const nowIso = new Date().toISOString();
  const expired = db
    .prepare('SELECT id FROM enquiries WHERE ic_docs_purged = 0 AND retention_expires_at <= ?')
    .all(nowIso) as Array<{ id: string }>;
  let purgedCount = 0;
  for (const row of expired) {
    purgedCount += purgeEnquiryDocs(row.id);
  }
  res.json({ purgedEnquiries: expired.length, purgedFiles: purgedCount });
});

// Booking Management
app.post('/api/admin/bookings', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  const id = `bk-${crypto.randomUUID().slice(0, 8)}`;
  const referenceNo = getNextReference('RW-BK');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO bookings (
      id, reference_no, enquiry_id, customer_name, phone, email, company_name,
      start_date, return_date, items_json, status, total_amount, deposit_amount,
      payment_status, payment_reference, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    referenceNo,
    body.enquiryId ? String(body.enquiryId) : null,
    String(body.customerName || 'Internal Production').trim(),
    String(body.phone || '').trim(),
    String(body.email || '').trim(),
    String(body.companyName || '').trim(),
    String(body.startDate || '').trim(),
    String(body.returnDate || '').trim(),
    JSON.stringify(Array.isArray(body.items) ? body.items : []),
    String(body.status || 'reserved'),
    body.totalAmount !== undefined && body.totalAmount !== null ? Number(body.totalAmount) : null,
    body.depositAmount !== undefined && body.depositAmount !== null ? Number(body.depositAmount) : null,
    String(body.paymentStatus || 'unverified'),
    String(body.paymentReference || '').trim(),
    String(body.notes || '').trim(),
    now,
    now
  );
  res.status(201).json({ id, referenceNo });
});

app.put('/api/admin/bookings/:id', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }

  db.prepare(`
    UPDATE bookings SET
      customer_name = ?, phone = ?, email = ?, company_name = ?,
      start_date = ?, return_date = ?, items_json = ?, status = ?,
      total_amount = ?, deposit_amount = ?, payment_status = ?,
      payment_reference = ?, payment_date = ?, amount_transferred = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(
    String(body.customerName ?? existing.customer_name),
    String(body.phone ?? existing.phone),
    String(body.email ?? existing.email),
    String(body.companyName ?? existing.company_name),
    String(body.startDate ?? existing.start_date),
    String(body.returnDate ?? existing.return_date),
    JSON.stringify(Array.isArray(body.items) ? body.items : JSON.parse(String(existing.items_json || '[]'))),
    String(body.status ?? existing.status),
    body.totalAmount !== undefined
      ? (body.totalAmount === null ? null : Number(body.totalAmount))
      : (existing.total_amount === null || existing.total_amount === undefined ? null : Number(existing.total_amount)),
    body.depositAmount !== undefined
      ? (body.depositAmount === null ? null : Number(body.depositAmount))
      : (existing.deposit_amount === null || existing.deposit_amount === undefined ? null : Number(existing.deposit_amount)),
    String(body.paymentStatus ?? existing.payment_status),
    String(body.paymentReference ?? existing.payment_reference),
    String(body.paymentDate ?? existing.payment_date ?? ''),
    body.amountTransferred !== undefined
      ? (body.amountTransferred === null ? null : Number(body.amountTransferred))
      : (existing.amount_transferred === null || existing.amount_transferred === undefined
          ? null
          : Number(existing.amount_transferred)),
    String(body.notes ?? existing.notes),
    new Date().toISOString(),
    req.params.id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/bookings/:id', requireAdminAuth, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Manual Availability Calendar Blocks
app.post('/api/admin/availability-blocks', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  const equipmentId = String(body.equipmentId || '').trim();
  const eq = db.prepare('SELECT id, name FROM equipment WHERE id = ?').get(equipmentId) as
    | { id: string; name: string }
    | undefined;
  if (!eq) {
    res.status(400).json({ error: 'Valid equipment selection is required.' });
    return;
  }
  const id = `blk-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO availability_blocks (
      id, equipment_id, equipment_name, start_date, end_date, status, quantity_blocked, reason, booking_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    eq.id,
    eq.name,
    String(body.startDate || ''),
    String(body.endDate || ''),
    String(body.status || 'maintenance'),
    Math.max(1, Math.floor(Number(body.quantityBlocked || 1))),
    String(body.reason || '').trim(),
    body.bookingId ? String(body.bookingId) : null,
    now
  );
  res.status(201).json({ id });
});

app.delete('/api/admin/availability-blocks/:id', requireAdminAuth, (req, res) => {
  db.prepare('DELETE FROM availability_blocks WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Quotations & Invoices
app.post('/api/admin/documents', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  const docType = body.docType === 'invoice' ? 'invoice' : 'quotation';
  const prefix = docType === 'invoice' ? 'RW-INV' : 'RW-QT';
  const id = `doc-${crypto.randomUUID().slice(0, 8)}`;
  const referenceNo = getNextReference(prefix);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO quotations_invoices (
      id, doc_type, reference_no, booking_id, enquiry_id, customer_name, customer_email,
      customer_phone, customer_company, start_date, return_date, rental_days, items_json,
      subtotal, discount, deposit, total, terms_text, payment_status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    docType,
    referenceNo,
    body.bookingId ? String(body.bookingId) : null,
    body.enquiryId ? String(body.enquiryId) : null,
    String(body.customerName || '').trim(),
    String(body.customerEmail || '').trim(),
    String(body.customerPhone || '').trim(),
    String(body.customerCompany || '').trim(),
    String(body.startDate || '').trim(),
    String(body.returnDate || '').trim(),
    Math.max(1, Math.floor(Number(body.rentalDays || 1))),
    JSON.stringify(Array.isArray(body.items) ? body.items : []),
    Number(body.subtotal || 0),
    Number(body.discount || 0),
    Number(body.deposit || 0),
    Number(body.total || 0),
    String(body.termsText || '').trim(),
    String(body.paymentStatus || (docType === 'invoice' ? 'unpaid' : 'issued')),
    String(body.notes || '').trim(),
    now
  );

  res.status(201).json({ id, referenceNo });
});

app.put('/api/admin/documents/:id', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  db.prepare(`
    UPDATE quotations_invoices SET
      customer_name = ?, customer_email = ?, customer_phone = ?, customer_company = ?,
      start_date = ?, return_date = ?, rental_days = ?, items_json = ?,
      subtotal = ?, discount = ?, deposit = ?, total = ?, terms_text = ?,
      payment_status = ?, notes = ?
    WHERE id = ?
  `).run(
    String(body.customerName || '').trim(),
    String(body.customerEmail || '').trim(),
    String(body.customerPhone || '').trim(),
    String(body.customerCompany || '').trim(),
    String(body.startDate || '').trim(),
    String(body.returnDate || '').trim(),
    Math.max(1, Math.floor(Number(body.rentalDays || 1))),
    JSON.stringify(Array.isArray(body.items) ? body.items : []),
    Number(body.subtotal || 0),
    Number(body.discount || 0),
    Number(body.deposit || 0),
    Number(body.total || 0),
    String(body.termsText || '').trim(),
    String(body.paymentStatus || 'issued'),
    String(body.notes || '').trim(),
    req.params.id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/documents/:id', requireAdminAuth, (req, res) => {
  db.prepare('DELETE FROM quotations_invoices WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Site Config, Company Profile, Bank Settings, Domain & Customizer
app.put('/api/admin/site-config', requireAdminAuth, (req, res) => {
  const current = getSiteConfig();
  const body = req.body ?? {};
  const next: SiteConfigRecord = {
    domainUrl: typeof body.domainUrl === 'string' ? body.domainUrl.trim() : current.domainUrl,
    icRetentionDays:
      typeof body.icRetentionDays === 'number'
        ? Math.max(7, Math.floor(body.icRetentionDays))
        : current.icRetentionDays,
    bankSettings: body.bankSettings ? { ...current.bankSettings, ...body.bankSettings } : current.bankSettings,
    companyProfile: body.companyProfile ? { ...current.companyProfile, ...body.companyProfile } : current.companyProfile,
    draftTheme: body.draftTheme ? { ...current.draftTheme, ...body.draftTheme } : current.draftTheme,
    publishedTheme: body.publishDraft
      ? body.draftTheme
        ? { ...current.draftTheme, ...body.draftTheme }
        : current.draftTheme
      : body.restoreDefaults
        ? THEME_PRESETS.cinematic_dark
        : body.publishedTheme
          ? { ...current.publishedTheme, ...body.publishedTheme }
          : current.publishedTheme,
  };
  if (body.restoreDefaults) {
    next.draftTheme = THEME_PRESETS.cinematic_dark;
    next.publishedTheme = THEME_PRESETS.cinematic_dark;
  }
  saveSiteConfig(next);
  res.json(next);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`REFINED WORKS FILM SYSTEMS server running on http://localhost:${PORT}`);
  });
}

startServer();
