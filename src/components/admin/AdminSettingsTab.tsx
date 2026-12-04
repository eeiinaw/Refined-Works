import React, { useState } from 'react';
import { Database, Save, ShieldAlert } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { SiteConfigRecord } from '../../types/index';

interface AdminSettingsTabProps {
  mode: 'company' | 'settings';
  siteConfig: SiteConfigRecord;
  backendInfo: {
    activeEngine: string;
    privateDocumentStorage: string;
    supabaseConfigured: boolean;
    adminPasscodeSource: string;
  };
  token: string;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({
  mode,
  siteConfig,
  backendInfo,
  token,
  onRefresh,
}: AdminSettingsTabProps) {
  const { refreshPublicData } = useStore();
  const [profile, setProfile] = useState(siteConfig.companyProfile);
  const [bank, setBank] = useState(siteConfig.bankSettings);
  const [domainUrl, setDomainUrl] = useState(siteConfig.domainUrl);
  const [retentionDays, setRetentionDays] = useState(siteConfig.icRetentionDays);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await fetch('/api/admin/site-config', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          domainUrl,
          icRetentionDays: retentionDays,
          bankSettings: bank,
          companyProfile: profile,
        }),
      });
      await onRefresh();
      await refreshPublicData();
      setStatusMsg('Configuration saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'company') {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Company Profile, Policies & FAQ</h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-md px-5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Company Profile'}</span>
          </button>
        </div>

        {statusMsg && <p className="text-xs" style={{ color: 'var(--rw-primary)' }}>{statusMsg}</p>}

        <div
          className="grid gap-4 rounded-lg border p-6 sm:grid-cols-2"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <label className="space-y-1 text-xs">
            <span>Brand Name</span>
            <input
              type="text"
              value={profile.brandName}
              onChange={(e) => setProfile({ ...profile, brandName: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>Company Registration No.</span>
            <input
              type="text"
              placeholder="Enter SSM / Reg No."
              value={profile.registrationNo}
              onChange={(e) => setProfile({ ...profile, registrationNo: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>Email Address</span>
            <input
              type="email"
              placeholder="Enter official email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>WhatsApp / Phone</span>
            <input
              type="text"
              value={profile.whatsappNumber}
              onChange={(e) => setProfile({ ...profile, whatsappNumber: e.target.value, phone: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span>Address & Location</span>
            <input
              type="text"
              placeholder="Studio / Pickup Address"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span>Google Maps Link</span>
            <input
              type="url"
              placeholder="https://maps.google.com/..."
              value={profile.googleMapsUrl}
              onChange={(e) => setProfile({ ...profile, googleMapsUrl: e.target.value })}
              className="h-10 w-full rounded border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span>About Us Summary</span>
            <textarea
              rows={2}
              value={profile.aboutSummary}
              onChange={(e) => setProfile({ ...profile, aboutSummary: e.target.value })}
              className="w-full rounded border bg-transparent px-3 py-2 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>Mission</span>
            <textarea
              rows={2}
              value={profile.mission}
              onChange={(e) => setProfile({ ...profile, mission: e.target.value })}
              className="w-full rounded border bg-transparent px-3 py-2 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>Vision</span>
            <textarea
              rows={2}
              value={profile.vision}
              onChange={(e) => setProfile({ ...profile, vision: e.target.value })}
              className="w-full rounded border bg-transparent px-3 py-2 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span>Rental Terms</span>
            <textarea
              rows={2}
              value={profile.rentalTerms}
              onChange={(e) => setProfile({ ...profile, rentalTerms: e.target.value })}
              className="w-full rounded border bg-transparent px-3 py-2 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">System, Payment & Domain Settings</h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-md px-5 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {statusMsg && <p className="text-xs" style={{ color: 'var(--rw-primary)' }}>{statusMsg}</p>}

      {/* Bank Transfer Fields */}
      <div
        className="grid gap-4 rounded-lg border p-6 sm:grid-cols-2"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <h3 className="text-sm font-semibold sm:col-span-2">Manual Bank Transfer Information</h3>
        <label className="space-y-1 text-xs">
          <span>Bank Name</span>
          <input
            type="text"
            placeholder="e.g., Maybank / CIMB"
            value={bank.bankName}
            onChange={(e) => setBank({ ...bank, bankName: e.target.value })}
            className="h-10 w-full rounded border bg-transparent px-3 text-sm"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>Account Holder</span>
          <input
            type="text"
            placeholder="Registered account name"
            value={bank.accountHolder}
            onChange={(e) => setBank({ ...bank, accountHolder: e.target.value })}
            className="h-10 w-full rounded border bg-transparent px-3 text-sm"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>Account Number</span>
          <input
            type="text"
            placeholder="Bank account number"
            value={bank.accountNumber}
            onChange={(e) => setBank({ ...bank, accountNumber: e.target.value })}
            className="h-10 w-full rounded border bg-transparent px-3 text-sm font-mono-tabular"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>IC Document Retention Window (Days)</span>
          <input
            type="number"
            min={7}
            value={retentionDays}
            onChange={(e) => setRetentionDays(Number(e.target.value || 90))}
            className="h-10 w-full rounded border bg-transparent px-3 text-sm font-mono-tabular"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>Optional Deposit Rule</span>
          <select
            value={bank.depositType || 'none'}
            onChange={(e) => {
              const nextType = e.target.value as 'none' | 'fixed' | 'percentage';
              setBank({
                ...bank,
                depositType: nextType,
                depositValue: nextType === 'none' ? null : (bank.depositValue ?? null),
              });
            }}
            className="h-10 w-full rounded border bg-[#111115] px-3 text-sm text-zinc-100"
            style={{ borderColor: 'var(--rw-border)' }}
          >
            <option value="none">No Deposit Configured</option>
            <option value="fixed">Fixed Security Deposit (RM)</option>
            <option value="percentage">Percentage of Rental Charges (%)</option>
          </select>
        </label>
        {bank.depositType && bank.depositType !== 'none' && (
          <label className="space-y-1 text-xs">
            <span>
              {bank.depositType === 'percentage' ? 'Deposit Percentage (%)' : 'Deposit Amount (RM)'}
            </span>
            <input
              type="number"
              min={0}
              step={bank.depositType === 'percentage' ? '1' : '0.01'}
              placeholder={bank.depositType === 'percentage' ? 'e.g., 50' : 'e.g., 200'}
              value={bank.depositValue ?? ''}
              onChange={(e) =>
                setBank({
                  ...bank,
                  depositValue: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="h-10 w-full rounded border bg-transparent px-3 font-mono-tabular text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </label>
        )}
        <label className="space-y-1 text-xs sm:col-span-2">
          <span>Payment Instructions</span>
          <textarea
            rows={2}
            value={bank.paymentInstructions}
            onChange={(e) => setBank({ ...bank, paymentInstructions: e.target.value })}
            className="w-full rounded border bg-transparent px-3 py-2 text-sm"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>
      </div>

      {/* Domain & Backend Diagnostics */}
      <div
        className="rounded-lg border p-6 space-y-4"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4" style={{ color: 'var(--rw-primary)' }} />
          <h3 className="text-sm font-semibold">Domain & Backend Persistence</h3>
        </div>
        <label className="block space-y-1 text-xs">
          <span>Active Domain URL (Centralized Configuration)</span>
          <input
            type="url"
            value={domainUrl}
            onChange={(e) => setDomainUrl(e.target.value)}
            className="h-10 w-full rounded border bg-transparent px-3 text-sm font-mono-tabular"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </label>

        <div className="space-y-1.5 rounded border p-4 text-xs" style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)' }}>
          <p><strong>Database Engine:</strong> {backendInfo.activeEngine}</p>
          <p><strong>Identity Document Storage:</strong> {backendInfo.privateDocumentStorage}</p>
          <p><strong>Admin Credentials:</strong> {backendInfo.adminPasscodeSource}</p>
          <p>
            <strong>External Cloud DB (Optional):</strong>{' '}
            {backendInfo.supabaseConfigured
              ? 'Supabase environment variables detected'
              : 'Not configured (using built-in server SQLite). To migrate to cloud Supabase/Firebase, provide SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY or enable Firebase setup.'}
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            const res = await fetch('/api/admin/retention/purge', {
              method: 'POST',
              headers: authHeaders,
            });
            const data = await res.json();
            setStatusMsg(`Purged ${data.purgedFiles} expired identity document file(s).`);
            await onRefresh();
          }}
          className="inline-flex h-9 items-center gap-2 rounded border px-4 text-xs font-medium text-amber-300"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Run Expired IC Document Purge</span>
        </button>
      </div>
    </form>
  );
}
