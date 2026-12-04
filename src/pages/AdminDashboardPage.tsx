import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Package,
  Palette,
  Settings,
  Sliders,
  Users,
} from 'lucide-react';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { AdminAvailabilityTab } from '../components/admin/AdminAvailabilityTab';
import { AdminCustomizerTab } from '../components/admin/AdminCustomizerTab';
import { AdminEquipmentTab } from '../components/admin/AdminEquipmentTab';
import { AdminImageLibraryTab } from '../components/admin/AdminImageLibraryTab';
import { AdminOperationsTab } from '../components/admin/AdminOperationsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { useStore } from '../context/StoreContext';
import type {
  AvailabilityBlockRecord,
  BookingRecord,
  CategoryRecord,
  EquipmentImageRecord,
  EquipmentRecord,
  QuotationInvoiceRecord,
  RentalEnquiryRecord,
  SiteConfigRecord,
} from '../types/index';

type AdminTabId =
  | 'overview'
  | 'equipment'
  | 'categories'
  | 'images'
  | 'inventory'
  | 'calendar'
  | 'enquiries'
  | 'bookings'
  | 'customers'
  | 'quotations'
  | 'invoices'
  | 'payments'
  | 'company'
  | 'customizer'
  | 'reports'
  | 'settings';

interface AdminOverviewData {
  categories: CategoryRecord[];
  equipment: EquipmentRecord[];
  images: EquipmentImageRecord[];
  enquiries: RentalEnquiryRecord[];
  bookings: BookingRecord[];
  availabilityBlocks: AvailabilityBlockRecord[];
  documents: QuotationInvoiceRecord[];
  customers: Array<{
    name: string;
    email: string;
    phone: string;
    companyName: string;
    enquiryCount: number;
    bookingCount: number;
    lastActivity: string;
  }>;
  siteConfig: SiteConfigRecord;
  backendInfo: {
    activeEngine: string;
    privateDocumentStorage: string;
    supabaseConfigured: boolean;
    adminPasscodeSource: string;
  };
}

function AdminDashboardInner() {
  const { adminToken, setAdminToken, refreshPublicData } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
      await refreshPublicData();
    } finally {
      setLoading(false);
    }
  }, [adminToken, setAdminToken, refreshPublicData]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const navItems: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'equipment', label: 'Equipment', icon: Camera },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'images', label: 'Image Library', icon: ImageIcon },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'calendar', label: 'Availability Calendar', icon: Calendar },
    { id: 'enquiries', label: 'Rental Enquiries', icon: ClipboardList },
    { id: 'bookings', label: 'Bookings', icon: CheckCircle2 },
    { id: 'customers', label: 'Customer Records', icon: Users },
    { id: 'quotations', label: 'Quotations', icon: FileText },
    { id: 'invoices', label: 'Invoices', icon: FileSpreadsheet },
    { id: 'payments', label: 'Payment Verification', icon: CreditCard },
    { id: 'company', label: 'Company Profile', icon: Sliders },
    { id: 'customizer', label: 'Website Customizer', icon: Palette },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-[1400px] px-5 py-16 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
        Loading administrator workspace...
      </div>
    );
  }

  if (!data || !adminToken) return null;

  const reviewImagesCount = data.images.filter((i) => i.needsReview || !i.equipmentId).length;
  const pendingEnquiriesCount = data.enquiries.filter((e) => e.status === 'pending').length;

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-10 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--rw-border)' }}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
            REFINED WORKS Operations
          </p>
          <h1 className="font-display text-3xl font-semibold">Administrator Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => setAdminToken(null)}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-medium"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* 16-Module Sidebar */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Admin Modules"
            className="grid grid-cols-2 gap-1.5 rounded-lg border p-2 sm:grid-cols-4 lg:grid-cols-1"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex h-10 items-center gap-2.5 rounded-md px-3 text-left text-xs font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--rw-primary)' : 'transparent',
                    color: active ? '#09090B' : 'var(--rw-text)',
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Workspace */}
        <div className="lg:col-span-9">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Equipment Items', value: String(data.equipment.length), action: () => setActiveTab('equipment') },
                  { label: 'Pending Enquiries', value: String(pendingEnquiriesCount), action: () => setActiveTab('enquiries') },
                  { label: 'Confirmed Bookings', value: String(data.bookings.length), action: () => setActiveTab('bookings') },
                  { label: 'Images to Review', value: String(reviewImagesCount), action: () => setActiveTab('images') },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.action}
                    className="rounded-lg border p-5 text-left transition-colors hover:border-[#D9A74A]/60"
                    style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
                  >
                    <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>{kpi.label}</p>
                    <p className="mt-2 font-mono-tabular text-3xl font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      {kpi.value}
                    </p>
                  </button>
                ))}
              </div>

              <div
                className="rounded-lg border p-6 space-y-3"
                style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
              >
                <h2 className="text-base font-semibold">Operational Checklist</h2>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                  <li>• {data.equipment.filter((e) => e.dailyRate === null).length} equipment items have unconfirmed RM daily rates — edit in Equipment or Inventory.</li>
                  <li>• {reviewImagesCount} image asset(s) flagged for administrator confirmation in Image Library.</li>
                  <li>• Bank transfer details: {data.siteConfig.bankSettings.accountNumber ? 'Configured' : 'Pending configuration in Settings'}.</li>
                </ul>
              </div>
            </div>
          )}

          {(activeTab === 'equipment' || activeTab === 'categories' || activeTab === 'inventory') && (
            <AdminEquipmentTab
              mode={activeTab}
              equipment={data.equipment}
              categories={data.categories}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}

          {activeTab === 'images' && (
            <AdminImageLibraryTab
              images={data.images}
              equipment={data.equipment}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}

          {activeTab === 'calendar' && (
            <AdminAvailabilityTab
              equipment={data.equipment}
              bookings={data.bookings}
              blocks={data.availabilityBlocks}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}

          {(activeTab === 'enquiries' ||
            activeTab === 'bookings' ||
            activeTab === 'customers' ||
            activeTab === 'quotations' ||
            activeTab === 'invoices' ||
            activeTab === 'payments' ||
            activeTab === 'reports') && (
            <AdminOperationsTab
              mode={activeTab}
              enquiries={data.enquiries}
              bookings={data.bookings}
              customers={data.customers}
              documents={data.documents}
              equipment={data.equipment}
              siteConfig={data.siteConfig}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}

          {activeTab === 'customizer' && (
            <AdminCustomizerTab
              siteConfig={data.siteConfig}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}

          {(activeTab === 'company' || activeTab === 'settings') && (
            <AdminSettingsTab
              mode={activeTab}
              siteConfig={data.siteConfig}
              backendInfo={data.backendInfo}
              token={adminToken}
              onRefresh={loadOverview}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  return (
    <AdminAuthGate>
      <AdminDashboardInner />
    </AdminAuthGate>
  );
}
