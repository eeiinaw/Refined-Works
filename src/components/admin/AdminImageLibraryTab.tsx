import React, { useState } from 'react';
import { Check, Upload } from 'lucide-react';
import type { EquipmentImageRecord, EquipmentRecord } from '../../types/index';

interface AdminImageLibraryTabProps {
  images: EquipmentImageRecord[];
  equipment: EquipmentRecord[];
  token: string;
  onRefresh: () => Promise<void>;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image.'));
    reader.readAsDataURL(file);
  });
}

export function AdminImageLibraryTab({
  images,
  equipment,
  token,
  onRefresh,
}: AdminImageLibraryTabProps) {
  const [filter, setFilter] = useState<'all' | 'review' | 'mapped'>('all');
  const [uploading, setUploading] = useState(false);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const eqMap = new Map(equipment.map((e) => [e.id, e]));

  const filtered = images.filter((img) => {
    if (filter === 'review') return img.needsReview || !img.equipmentId;
    if (filter === 'mapped') return Boolean(img.equipmentId) && !img.needsReview;
    return true;
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const dataUrl = await readAsDataUrl(file);
        await fetch('/api/admin/uploads', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            dataUrl,
            originalFilename: file.name,
            equipmentId: null,
            categoryName: 'Unidentified',
            brandModel: '',
            isMain: false,
          }),
        });
      }
      await onRefresh();
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateImage = async (
    img: EquipmentImageRecord,
    patch: Partial<EquipmentImageRecord>
  ) => {
    const targetEq = patch.equipmentId ? eqMap.get(patch.equipmentId) : undefined;
    await fetch(`/api/admin/images/${img.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...img,
        ...patch,
        categoryName: targetEq?.categoryName || patch.categoryName || img.categoryName,
        brandModel: targetEq ? `${targetEq.brand} ${targetEq.model}`.trim() : img.brandModel,
      }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: `All Images (${images.length})` },
              {
                id: 'review',
                label: `Unidentified / Needs Review (${images.filter((i) => i.needsReview || !i.equipmentId).length})`,
              },
              { id: 'mapped', label: 'Confirmed Equipment Photos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="h-9 rounded-md border px-3 text-xs font-medium"
              style={{
                borderColor: filter === tab.id ? 'var(--rw-primary)' : 'var(--rw-border)',
                color: filter === tab.id ? 'var(--rw-primary)' : 'var(--rw-text-muted)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md px-4 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'Uploading...' : 'Upload Equipment Photo(s)'}</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUpload}
            className="sr-only"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((img) => {
          const linkedEq = img.equipmentId ? eqMap.get(img.equipmentId) : null;
          return (
            <div
              key={img.id}
              className="flex flex-col justify-between rounded-lg border p-4 space-y-3"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <div className="space-y-3">
                <div className="aspect-[4/3] overflow-hidden rounded bg-white p-3">
                  <img
                    src={img.url}
                    alt={img.originalFilename}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <p className="truncate font-mono-tabular font-semibold" title={img.originalFilename}>
                    {img.originalFilename}
                  </p>
                  <p style={{ color: 'var(--rw-text-muted)' }}>
                    {img.categoryName} · {img.isMain ? 'Main Image' : 'Gallery Image'}
                  </p>
                  {img.sourceNote && (
                    <p style={{ color: img.needsReview ? 'var(--rw-primary)' : 'var(--rw-text-muted)' }}>
                      {img.sourceNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--rw-border)' }}>
                <select
                  aria-label={`Assign ${img.originalFilename} to equipment`}
                  value={img.equipmentId || ''}
                  onChange={(e) =>
                    handleUpdateImage(img, {
                      equipmentId: e.target.value || null,
                      needsReview: !e.target.value,
                    })
                  }
                  className="h-9 w-full rounded border bg-[#111115] px-2 text-xs text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  <option value="">Unidentified / Unassigned</option>
                  {equipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.name} ({eq.categoryName})
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between gap-2 text-xs">
                  {linkedEq && (
                    <button
                      type="button"
                      onClick={() => handleUpdateImage(img, { isMain: !img.isMain })}
                      className="underline"
                      style={{ color: img.isMain ? 'var(--rw-primary)' : 'var(--rw-text-muted)' }}
                    >
                      {img.isMain ? 'Main Product Image' : 'Set as Main'}
                    </button>
                  )}
                  {img.needsReview && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateImage(img, {
                          needsReview: false,
                          sourceNote: 'Verified by administrator',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                      style={{ borderColor: 'var(--rw-primary)', color: 'var(--rw-primary)' }}
                    >
                      <Check className="h-3 w-3" />
                      <span>Confirm Match</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
