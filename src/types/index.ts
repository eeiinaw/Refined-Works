export type AvailabilityStatus =
  | 'available'
  | 'limited'
  | 'reserved'
  | 'on_rental'
  | 'maintenance'
  | 'unavailable'
  | 'contact_admin';

export type CatalogueLayoutMode =
  | 'standard_grid'
  | 'editorial_cards'
  | 'compact_grid'
  | 'list_view';

export type ThemePresetId =
  | 'cinematic_dark'
  | 'minimal_studio'
  | 'modern_professional'
  | 'editorial_luxury'
  | 'creative_grid';

export type EnquiryType =
  | 'Standard Rental'
  | 'Custom Quotation'
  | 'Long-Term Rental'
  | 'General Enquiry';

export type EnquiryBookingStatus =
  | 'Enquiry Submitted'
  | 'Awaiting Payment'
  | 'Payment Submitted'
  | 'Payment Verification'
  | 'Confirmed'
  | 'Rejected'
  | 'Cancelled';

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface EquipmentImageRecord {
  id: string;
  equipmentId: string | null;
  originalFilename: string;
  url: string;
  categoryName: string;
  brandModel: string;
  isMain: boolean;
  needsReview: boolean;
  sourceNote: string;
  createdAt: string;
}

export interface EquipmentRecord {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  categoryId: string;
  categoryName: string;
  description: string;
  specs: Record<string, string>;
  whatsIncluded: string[];
  dailyRate: number | null; // RM per day, null if unconfirmed / admin editable
  stockQty: number | null; // null if unconfirmed / admin editable
  availabilityStatus: AvailabilityStatus;
  featured: boolean;
  published: boolean;
  archived: boolean;
  sortOrder: number;
  mainImageUrl: string;
  galleryImages: string[];
  updatedAt: string;
}

export interface CartItem {
  equipmentId: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  dailyRate: number | null;
  mainImageUrl: string;
  quantity: number;
  startDate: string;
  returnDate: string;
}

export interface EnquiryLineItem {
  equipmentId: string;
  name: string;
  brand: string;
  model: string;
  quantity: number;
  dailyRate: number | null;
}

export interface RentalEnquiryRecord {
  id: string;
  referenceNo: string;
  customerName: string;
  icPassportNumber: string;
  phone: string;
  email: string;
  companyName: string;
  rentalPurpose: string;
  enquiryType: EnquiryType;
  startDate: string;
  returnDate: string;
  items: EnquiryLineItem[];
  additionalNotes: string;
  estimatedTotal: number | null;
  depositAmount: number | null;
  paymentDate: string;
  paymentTransactionRef: string;
  amountTransferred: number | null;
  paymentSubmittedAt: string;
  privacyConsent: boolean;
  icFrontDocId: string | null;
  icBackDocId: string | null;
  icDocsPurged: boolean;
  retentionExpiresAt: string;
  status: EnquiryBookingStatus | 'pending' | 'reviewed' | 'approved' | 'rejected' | 'converted';
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  referenceNo: string;
  enquiryId: string | null;
  customerName: string;
  phone: string;
  email: string;
  companyName: string;
  startDate: string;
  returnDate: string;
  items: EnquiryLineItem[];
  status: 'Confirmed' | 'reserved' | 'on_rental' | 'returned' | 'cancelled' | 'Cancelled' | 'Rejected' | 'internal_block';
  totalAmount: number | null;
  depositAmount: number | null;
  paymentStatus: 'unverified' | 'payment_submitted' | 'deposit_paid' | 'paid' | 'refunded';
  paymentReference: string;
  paymentDate?: string;
  amountTransferred?: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PendingPaymentCheckout {
  enquiryId: string;
  referenceNo: string;
  customerName: string;
  phone: string;
  email: string;
  enquiryType: EnquiryType;
  startDate: string;
  returnDate: string;
  days: number;
  items: EnquiryLineItem[];
  rentalCharges: number | null;
  depositAmount: number | null;
  totalAmountPayable: number | null;
  hasUnconfirmedRates: boolean;
  status: EnquiryBookingStatus;
  paymentSubmitted: boolean;
  paymentDate: string;
  transactionRef: string;
  amountTransferred: number | null;
  createdAt: string;
}

export interface AvailabilityBlockRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  startDate: string;
  endDate: string;
  status: AvailabilityStatus;
  quantityBlocked: number;
  reason: string;
  bookingId: string | null;
  createdAt: string;
}

export interface QuotationInvoiceRecord {
  id: string;
  docType: 'quotation' | 'invoice';
  referenceNo: string;
  bookingId: string | null;
  enquiryId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCompany: string;
  startDate: string;
  returnDate: string;
  rentalDays: number;
  items: Array<{
    equipmentId: string;
    name: string;
    quantity: number;
    dailyRate: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discount: number;
  deposit: number;
  total: number;
  termsText: string;
  paymentStatus: 'draft' | 'issued' | 'unpaid' | 'deposit_paid' | 'paid';
  notes: string;
  createdAt: string;
}

export interface BankSettings {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  paymentInstructions: string;
  depositType?: 'none' | 'fixed' | 'percentage';
  depositValue?: number | null;
}

export interface CompanyProfile {
  brandName: string;
  tagline: string;
  registrationNo: string;
  aboutSummary: string;
  companyHistory: string;
  mission: string;
  vision: string;
  address: string;
  cityState: string;
  googleMapsUrl: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  whatsappLink: string;
  businessHours: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  rentalTerms: string;
  cancellationPolicy: string;
  damageLossPolicy: string;
  lateReturnPolicy: string;
  faqItems: Array<{ id: string; question: string; answer: string }>;
}

export interface WebsiteThemeSettings {
  presetId: ThemePresetId;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  displayFont: string;
  bodyFont: string;
  headerLayout: 'minimal' | 'centered' | 'split';
  footerLayout: 'columns' | 'compact';
  catalogueLayout: CatalogueLayoutMode;
  cardStyle: 'studio_light' | 'obsidian_frame' | 'editorial_borderless';
  homepageSections: {
    hero: boolean;
    featuredEquipment: boolean;
    categories: boolean;
    whyChooseUs: boolean;
    rentalProcess: boolean;
    aboutIntro: boolean;
    contactBand: boolean;
  };
  sectionOrder: Array<
    | 'hero'
    | 'featuredEquipment'
    | 'categories'
    | 'whyChooseUs'
    | 'rentalProcess'
    | 'aboutIntro'
    | 'contactBand'
  >;
}

export interface SiteConfigRecord {
  domainUrl: string;
  icRetentionDays: number;
  bankSettings: BankSettings;
  companyProfile: CompanyProfile;
  publishedTheme: WebsiteThemeSettings;
  draftTheme: WebsiteThemeSettings;
}

export interface PublicBootstrapPayload {
  categories: CategoryRecord[];
  equipment: EquipmentRecord[];
  siteConfig: SiteConfigRecord;
  availabilityBlocks: AvailabilityBlockRecord[];
}
