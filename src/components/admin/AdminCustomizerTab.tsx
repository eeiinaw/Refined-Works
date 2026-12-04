import React, { useEffect, useState } from 'react';
import { Palette, RotateCcw, Save, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { THEME_PRESETS } from '../../data/seedCatalog';
import type { SiteConfigRecord, ThemePresetId, WebsiteThemeSettings } from '../../types/index';

interface AdminCustomizerTabProps {
  siteConfig: SiteConfigRecord;
  token: string;
  onRefresh: () => Promise<void>;
}

export function AdminCustomizerTab({
  siteConfig,
  token,
  onRefresh,
}: AdminCustomizerTabProps) {
  const { setPreviewTheme, refreshPublicData } = useStore();
  const [draft, setDraft] = useState<WebsiteThemeSettings>(siteConfig.draftTheme);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPreviewTheme(draft);
    return () => setPreviewTheme(null);
  }, [draft, setPreviewTheme]);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const handleSave = async (opts: { publishDraft?: boolean; restoreDefaults?: boolean }) => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/site-config', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          draftTheme: draft,
          publishDraft: Boolean(opts.publishDraft),
          restoreDefaults: Boolean(opts.restoreDefaults),
        }),
      });
      const updated = (await res.json()) as SiteConfigRecord;
      if (opts.restoreDefaults) {
        setDraft(updated.publishedTheme);
      }
      await onRefresh();
      await refreshPublicData();
      setMessage(
        opts.restoreDefaults
          ? 'Restored default Cinematic Dark theme.'
          : opts.publishDraft
            ? 'Theme published to live website.'
            : 'Draft theme saved.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch('/api/admin/uploads', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dataUrl: String(reader.result),
          originalFilename: file.name,
          categoryName: 'Brand Identity',
          brandModel: 'Custom Site Logo',
        }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setDraft((prev) => ({ ...prev, logoUrl: data.url }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Website Customizer (Live Preview Active)</h2>
          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
            Changes preview immediately across the interface. Equipment, customer, enquiry, and booking records are never altered.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave({ restoreDefaults: true })}
            className="inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium"
            style={{ borderColor: 'var(--rw-border)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Default</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave({ publishDraft: false })}
            className="inline-flex h-10 items-center gap-1.5 rounded-md border px-4 text-xs font-medium"
            style={{ borderColor: 'var(--rw-border)' }}
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave({ publishDraft: true })}
            className="inline-flex h-10 items-center gap-1.5 rounded-md px-5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Publish Theme</span>
          </button>
        </div>
      </div>

      {message && (
        <p className="text-xs font-medium" style={{ color: 'var(--rw-primary)' }}>
          {message}
        </p>
      )}

      {/* 5 Theme Presets */}
      <div
        className="rounded-lg border p-5 space-y-3"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <h3 className="text-sm font-semibold">Theme Presets</h3>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {(
            [
              { id: 'cinematic_dark', label: 'Cinematic Dark' },
              { id: 'minimal_studio', label: 'Minimal Studio' },
              { id: 'modern_professional', label: 'Modern Professional' },
              { id: 'editorial_luxury', label: 'Editorial Luxury' },
              { id: 'creative_grid', label: 'Creative Grid' },
            ] as Array<{ id: ThemePresetId; label: string }>
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setDraft({ ...THEME_PRESETS[preset.id], logoUrl: draft.logoUrl })}
              className="rounded-md border p-3 text-left text-xs font-medium"
              style={{
                borderColor: draft.presetId === preset.id ? 'var(--rw-primary)' : 'var(--rw-border)',
                backgroundColor: THEME_PRESETS[preset.id].backgroundColor,
                color: THEME_PRESETS[preset.id].textColor,
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Colors, Typography & Layouts */}
      <div className="grid gap-6 md:grid-cols-2">
        <div
          className="rounded-lg border p-5 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h3 className="text-sm font-semibold">Brand Logo & Palette</h3>
          <div className="flex items-center gap-4">
            <img src={draft.logoUrl} alt="Logo preview" className="h-10 w-auto object-contain" />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border px-3 py-2 text-xs" style={{ borderColor: 'var(--rw-border)' }}>
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Custom Logo</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="sr-only" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span>Primary Accent</span>
              <input
                type="color"
                value={draft.primaryColor}
                onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                className="h-10 w-full cursor-pointer rounded border bg-transparent"
              />
            </label>
            <label className="space-y-1">
              <span>Secondary Accent</span>
              <input
                type="color"
                value={draft.secondaryColor}
                onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                className="h-10 w-full cursor-pointer rounded border bg-transparent"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block">Display Font</label>
              <select
                value={draft.displayFont}
                onChange={(e) => setDraft({ ...draft, displayFont: e.target.value })}
                className="h-9 w-full rounded border bg-[#111115] px-2 text-zinc-100"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block">Catalogue Layout Default</label>
              <select
                value={draft.catalogueLayout}
                onChange={(e) =>
                  setDraft({ ...draft, catalogueLayout: e.target.value as WebsiteThemeSettings['catalogueLayout'] })
                }
                className="h-9 w-full rounded border bg-[#111115] px-2 text-zinc-100"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <option value="standard_grid">Standard Product Grid</option>
                <option value="editorial_cards">Large Editorial Cards</option>
                <option value="compact_grid">Compact Grid</option>
                <option value="list_view">List View</option>
              </select>
            </div>
          </div>
        </div>

        <div
          className="rounded-lg border p-5 space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <h3 className="text-sm font-semibold">Homepage Sections & Card Style</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(draft.homepageSections).map(([key, enabled]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      homepageSections: {
                        ...draft.homepageSections,
                        [key]: e.target.checked,
                      },
                    })
                  }
                  className="h-4 w-4 accent-[#D9A74A]"
                />
                <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block">Product Card Style</label>
              <select
                value={draft.cardStyle}
                onChange={(e) =>
                  setDraft({ ...draft, cardStyle: e.target.value as WebsiteThemeSettings['cardStyle'] })
                }
                className="h-9 w-full rounded border bg-[#111115] px-2 text-zinc-100"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <option value="studio_light">Studio Light Stage</option>
                <option value="obsidian_frame">Obsidian Dark Stage</option>
                <option value="editorial_borderless">Editorial Clean</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block">Footer Layout</label>
              <select
                value={draft.footerLayout}
                onChange={(e) =>
                  setDraft({ ...draft, footerLayout: e.target.value as WebsiteThemeSettings['footerLayout'] })
                }
                className="h-9 w-full rounded border bg-[#111115] px-2 text-zinc-100"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <option value="columns">4-Column Full Footer</option>
                <option value="compact">3-Column Compact</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
