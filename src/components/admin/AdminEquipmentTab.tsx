import React, { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AVAILABILITY_LABELS } from '../EquipmentCard';
import type { AvailabilityStatus, CategoryRecord, EquipmentRecord } from '../../types/index';
import { formatDailyRate } from '../../utils/rentalMath';

interface AdminEquipmentTabProps {
  mode: 'equipment' | 'categories' | 'inventory';
  equipment: EquipmentRecord[];
  categories: CategoryRecord[];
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

export function AdminEquipmentTab({
  mode,
  equipment,
  categories,
  token,
  onRefresh,
}: AdminEquipmentTabProps) {
  const [editing, setEditing] = useState<Partial<EquipmentRecord> | null>(null);
  const [specKey, setSpecKey] = useState('');
  const [specVal, setSpecVal] = useState('');
  const [includedText, setIncludedText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Category state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<CategoryRecord | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const openNewEquipment = () => {
    setEditing({
      name: '',
      brand: '',
      model: '',
      categoryId: categories[0]?.id || '',
      description: '',
      specs: {},
      whatsIncluded: [],
      dailyRate: null,
      stockQty: null,
      availabilityStatus: 'contact_admin',
      featured: false,
      published: true,
      archived: false,
      mainImageUrl: '',
      galleryImages: [],
    });
  };

  const handleSaveEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name || !editing.categoryId) return;
    setSaving(true);
    try {
      const url = editing.id ? `/api/admin/equipment/${editing.id}` : '/api/admin/equipment';
      const method = editing.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save equipment.');
      setEditing(null);
      setFeedback('Equipment record saved to database.');
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Save error.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (item: EquipmentRecord, patch: Partial<EquipmentRecord>) => {
    await fetch(`/api/admin/equipment/${item.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ ...item, ...patch }),
    });
    await onRefresh();
  };

  const handleDeleteEquipment = async (id: string) => {
    await fetch(`/api/admin/equipment/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    await onRefresh();
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const sorted = [...equipment].sort((a, b) => a.sortOrder - b.sortOrder);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;
    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;
    await fetch('/api/admin/equipment/reorder', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ orderedIds: sorted.map((s) => s.id) }),
    });
    await onRefresh();
  };

  const handleImageUploadInModal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !editing) return;
    for (const file of files) {
      const dataUrl = await readAsDataUrl(file);
      const res = await fetch('/api/admin/uploads', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dataUrl,
          originalFilename: file.name,
          equipmentId: editing.id || null,
          categoryName:
            categories.find((c) => c.id === editing.categoryId)?.name || 'Equipment',
          brandModel: `${editing.brand || ''} ${editing.model || ''}`.trim(),
          isMain: !editing.mainImageUrl,
        }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setEditing((prev) => {
          if (!prev) return prev;
          const nextGallery = [...(prev.galleryImages || []), data.url];
          return {
            ...prev,
            mainImageUrl: prev.mainImageUrl || data.url,
            galleryImages: Array.from(new Set(nextGallery)),
          };
        });
      }
    }
  };

  // CATEGORY MANAGEMENT VIEW
  if (mode === 'categories') {
    const handleSaveCategory = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!catName.trim()) return;
      if (editingCat) {
        await fetch(`/api/admin/categories/${editingCat.id}`, {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({
            name: catName,
            description: catDesc,
            sortOrder: editingCat.sortOrder,
          }),
        });
        setEditingCat(null);
      } else {
        await fetch('/api/admin/categories', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
      }
      setCatName('');
      setCatDesc('');
      await onRefresh();
    };

    return (
      <div className="space-y-6">
        <form
          onSubmit={handleSaveCategory}
          className="grid gap-3 rounded-lg border p-5 sm:grid-cols-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <input
            type="text"
            required
            placeholder="Category Name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="h-10 rounded-md border bg-transparent px-3 text-sm"
            style={{ borderColor: 'var(--rw-border)' }}
          />
          <input
            type="text"
            placeholder="Short description"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            className="h-10 rounded-md border bg-transparent px-3 text-sm sm:col-span-2"
            style={{ borderColor: 'var(--rw-border)' }}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 flex-1 rounded-md px-4 text-xs font-semibold"
              style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
            >
              {editingCat ? 'Update Category' : 'Add Category'}
            </button>
            {editingCat && (
              <button
                type="button"
                onClick={() => {
                  setEditingCat(null);
                  setCatName('');
                  setCatDesc('');
                }}
                className="h-10 rounded-md border px-3 text-xs"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div
          className="divide-y rounded-lg border"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          {categories.map((cat) => {
            const count = equipment.filter((e) => e.categoryId === cat.id).length;
            return (
              <div key={cat.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <h3 className="text-sm font-semibold">{cat.name}</h3>
                  <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    {cat.description || 'No description'} · {count} equipment item(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(cat);
                      setCatName(cat.name);
                      setCatDesc(cat.description);
                    }}
                    className="h-9 rounded border px-3 text-xs"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={count > 0}
                    onClick={async () => {
                      await fetch(`/api/admin/categories/${cat.id}`, {
                        method: 'DELETE',
                        headers: authHeaders,
                      });
                      await onRefresh();
                    }}
                    title={count > 0 ? 'Reassign items before deleting' : 'Delete category'}
                    className="h-9 rounded border px-3 text-xs text-red-400 disabled:opacity-40"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // INVENTORY MANAGEMENT VIEW (Inline Quick Editor)
  if (mode === 'inventory') {
    return (
      <div className="space-y-4">
        <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
          Edit daily rental rates (RM), inventory quantities, and availability status inline. Changes persist immediately to the database.
        </p>
        <div
          className="overflow-x-auto rounded-lg border"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs" style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
              <tr>
                <th className="px-4 py-3">Equipment</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Daily Rate (RM)</th>
                <th className="px-4 py-3">Stock Qty</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">Published</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--rw-border)' }}>
              {equipment.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    {item.categoryName}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="Unset"
                        aria-label={`Daily rate in RM for ${item.name}`}
                        defaultValue={item.dailyRate ?? ''}
                        onBlur={(e) => {
                          const val = e.target.value === '' ? null : Number(e.target.value);
                          if (val !== item.dailyRate) handleQuickUpdate(item, { dailyRate: val });
                        }}
                        className="h-9 w-24 rounded border bg-transparent px-2 font-mono-tabular text-xs"
                        style={{ borderColor: 'var(--rw-border)' }}
                      />
                      <span className="text-xs whitespace-nowrap" style={{ color: item.dailyRate !== null ? 'var(--rw-primary)' : 'var(--rw-text-muted)' }}>
                        {item.dailyRate !== null ? formatDailyRate(item.dailyRate) : 'Unset'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step="1"
                      placeholder="Unset"
                      defaultValue={item.stockQty ?? ''}
                      onBlur={(e) => {
                        const val = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                        if (val !== item.stockQty) handleQuickUpdate(item, { stockQty: val });
                      }}
                      className="h-9 w-20 rounded border bg-transparent px-2 font-mono-tabular text-xs"
                      style={{ borderColor: 'var(--rw-border)' }}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.availabilityStatus}
                      onChange={(e) =>
                        handleQuickUpdate(item, {
                          availabilityStatus: e.target.value as AvailabilityStatus,
                        })
                      }
                      className="h-9 rounded border bg-[#111115] px-2 text-xs text-zinc-100"
                      style={{ borderColor: 'var(--rw-border)' }}
                    >
                      {Object.entries(AVAILABILITY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleQuickUpdate(item, { published: !item.published })}
                      className="h-8 rounded border px-3 text-xs font-medium"
                      style={{
                        borderColor: 'var(--rw-border)',
                        color: item.published ? 'var(--rw-primary)' : 'var(--rw-text-muted)',
                      }}
                    >
                      {item.published ? 'Published' : 'Hidden'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // EQUIPMENT MANAGEMENT VIEW
  const sorted = [...equipment].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Equipment Catalogue Records ({equipment.length})</h2>
          {feedback && (
            <p className="mt-1 text-xs" style={{ color: 'var(--rw-primary)' }}>
              {feedback}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={openNewEquipment}
          className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          <Plus className="h-4 w-4" />
          <span>Add New Equipment</span>
        </button>
      </div>

      <div
        className="divide-y rounded-lg border"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        {sorted.map((item, idx) => (
          <div key={item.id} className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-white p-1.5">
                {item.mainImageUrl && (
                  <img
                    src={item.mainImageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  <span>{item.brand}</span>
                  <span>·</span>
                  <span>{item.categoryName}</span>
                  <span>·</span>
                  <span style={{ color: item.dailyRate !== null ? 'var(--rw-primary)' : undefined }}>
                    {item.dailyRate !== null ? formatDailyRate(item.dailyRate) : 'Rate unset'}
                  </span>
                  <span>·</span>
                  <span>{item.stockQty !== null ? `Qty: ${item.stockQty}` : 'Qty unset'}</span>
                  {item.archived && <span>· Archived</span>}
                </div>
                <p className="text-sm font-semibold">{item.name}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label={`Move ${item.name} up`}
                onClick={() => handleReorder(idx, -1)}
                className="h-9 w-9 inline-flex items-center justify-center rounded border"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Move ${item.name} down`}
                onClick={() => handleReorder(idx, 1)}
                className="h-9 w-9 inline-flex items-center justify-center rounded border"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Toggle featured for ${item.name}`}
                onClick={() => handleQuickUpdate(item, { featured: !item.featured })}
                className="inline-flex h-9 items-center gap-1 rounded border px-2.5 text-xs"
                style={{
                  borderColor: 'var(--rw-border)',
                  color: item.featured ? 'var(--rw-primary)' : 'var(--rw-text-muted)',
                }}
              >
                <Star className="h-3.5 w-3.5" />
                <span>{item.featured ? 'Featured' : 'Feature'}</span>
              </button>
              <button
                type="button"
                aria-label={`Toggle published for ${item.name}`}
                onClick={() => handleQuickUpdate(item, { published: !item.published })}
                className="inline-flex h-9 items-center gap-1 rounded border px-2.5 text-xs"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                {item.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{item.published ? 'Live' : 'Hidden'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(item)}
                className="inline-flex h-9 items-center gap-1 rounded border px-3 text-xs font-medium"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                aria-label={`Archive ${item.name}`}
                onClick={() => handleQuickUpdate(item, { archived: !item.archived })}
                className="inline-flex h-9 items-center gap-1 rounded border px-2.5 text-xs"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <Archive className="h-3.5 w-3.5" />
                <span>{item.archived ? 'Restore' : 'Archive'}</span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${item.name}`}
                onClick={() => handleDeleteEquipment(item.id)}
                className="inline-flex h-9 items-center justify-center rounded border px-2.5 text-xs text-red-400"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Equipment Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Equipment"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 sm:p-6"
        >
          <form
            onSubmit={handleSaveEquipment}
            className="my-auto w-full max-w-2xl rounded-lg border p-6 space-y-5"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--rw-border)' }}>
              <h3 className="font-display text-2xl font-semibold">
                {editing.id ? `Edit ${editing.name}` : 'Add New Equipment'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close modal" className="p-2">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Equipment Name *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Category *
                </label>
                <select
                  required
                  value={editing.categoryId || ''}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="h-10 w-full rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Brand
                </label>
                <input
                  type="text"
                  value={editing.brand || ''}
                  onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Model
                </label>
                <input
                  type="text"
                  value={editing.model || ''}
                  onChange={(e) => setEditing({ ...editing, model: e.target.value })}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Daily Rate (RM) — Leave blank if unconfirmed
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label="Daily Rate (RM)"
                  placeholder="Unconfirmed (leave blank)"
                  value={editing.dailyRate ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      dailyRate: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm font-mono-tabular"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
                <p className="mt-1 text-[11px]" style={{ color: editing.dailyRate !== null && editing.dailyRate !== undefined ? 'var(--rw-primary)' : 'var(--rw-text-muted)' }}>
                  {editing.dailyRate !== null && editing.dailyRate !== undefined
                    ? `Public display: ${formatDailyRate(editing.dailyRate)}`
                    : 'Unconfirmed (displays as Rate on Enquiry)'}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Inventory Quantity — Leave blank if unconfirmed
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={editing.stockQty ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      stockQty: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm font-mono-tabular"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Availability Status
                </label>
                <select
                  value={editing.availabilityStatus || 'contact_admin'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      availabilityStatus: e.target.value as AvailabilityStatus,
                    })
                  }
                  className="h-10 w-full rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  {Object.entries(AVAILABILITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Publish Status
                </label>
                <select
                  aria-label="Publish Status"
                  value={editing.published === false ? 'draft' : 'published'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      published: e.target.value === 'published',
                    })
                  }
                  className="h-10 w-full rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  <option value="published">Published (Live in Public Catalogue)</option>
                  <option value="draft">Draft (Hidden from Public Catalogue)</option>
                </select>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={Boolean(editing.featured)}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                className="h-4 w-4 rounded accent-[#D9A74A]"
              />
              <span>Feature this equipment in Homepage Showcase</span>
            </label>

            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                Description
              </label>
              <textarea
                rows={2}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-md border bg-transparent px-3 py-2 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
            </div>

            {/* Product Images Upload & Main Selection */}
            <div className="space-y-3 rounded-md border p-4" style={{ borderColor: 'var(--rw-border)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Product Gallery & Main Image</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium" style={{ borderColor: 'var(--rw-border)' }}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo(s)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUploadInModal}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(editing.galleryImages || []).map((url) => (
                  <div key={url} className="space-y-1 rounded border p-1.5" style={{ borderColor: editing.mainImageUrl === url ? 'var(--rw-primary)' : 'var(--rw-border)' }}>
                    <div className="aspect-square bg-white p-1">
                      <img src={url} alt="" className="h-full w-full object-contain" />
                    </div>
                    <div className="flex justify-between gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...editing, mainImageUrl: url })}
                        className="underline"
                        style={{ color: editing.mainImageUrl === url ? 'var(--rw-primary)' : 'var(--rw-text-muted)' }}
                      >
                        {editing.mainImageUrl === url ? 'Main' : 'Set Main'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (editing.galleryImages || []).filter((g) => g !== url);
                          setEditing({
                            ...editing,
                            galleryImages: next,
                            mainImageUrl: editing.mainImageUrl === url ? next[0] || '' : editing.mainImageUrl,
                          });
                        }}
                        className="text-red-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Specs Editor */}
            <div className="space-y-2 rounded-md border p-4" style={{ borderColor: 'var(--rw-border)' }}>
              <span className="text-xs font-semibold">Technical Specifications</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Spec label (e.g., Mount)"
                  value={specKey}
                  onChange={(e) => setSpecKey(e.target.value)}
                  className="h-9 flex-1 rounded border bg-transparent px-2 text-xs"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
                <input
                  type="text"
                  placeholder="Value (e.g., Sony E-mount)"
                  value={specVal}
                  onChange={(e) => setSpecVal(e.target.value)}
                  className="h-9 flex-1 rounded border bg-transparent px-2 text-xs"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!specKey.trim() || !specVal.trim()) return;
                    setEditing({
                      ...editing,
                      specs: { ...(editing.specs || {}), [specKey.trim()]: specVal.trim() },
                    });
                    setSpecKey('');
                    setSpecVal('');
                  }}
                  className="h-9 rounded border px-3 text-xs font-medium"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  Add Spec
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(editing.specs || {}).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-2 rounded border px-2 py-1 text-xs" style={{ borderColor: 'var(--rw-border)' }}>
                    {k}: {v}
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...(editing.specs || {}) };
                        delete copy[k];
                        setEditing({ ...editing, specs: copy });
                      }}
                      className="text-red-400"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* What's Included Editor */}
            <div className="space-y-2 rounded-md border p-4" style={{ borderColor: 'var(--rw-border)' }}>
              <span className="text-xs font-semibold">What’s Included</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Included item (e.g., 2x NP-FZ100 Batteries)"
                  value={includedText}
                  onChange={(e) => setIncludedText(e.target.value)}
                  className="h-9 flex-1 rounded border bg-transparent px-2 text-xs"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!includedText.trim()) return;
                    setEditing({
                      ...editing,
                      whatsIncluded: [...(editing.whatsIncluded || []), includedText.trim()],
                    });
                    setIncludedText('');
                  }}
                  className="h-9 rounded border px-3 text-xs font-medium"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  Add Item
                </button>
              </div>
              <ul className="space-y-1 text-xs">
                {(editing.whatsIncluded || []).map((inc, i) => (
                  <li key={`${inc}-${i}`} className="flex items-center justify-between">
                    <span>• {inc}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          whatsIncluded: (editing.whatsIncluded || []).filter((_, idx) => idx !== i),
                        })
                      }
                      className="text-red-400"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 rounded-md border px-4 text-xs"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-md px-5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
              >
                {saving ? 'Saving...' : 'Save Equipment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
