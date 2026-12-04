import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { AVAILABILITY_LABELS } from '../EquipmentCard';
import type {
  AvailabilityBlockRecord,
  AvailabilityStatus,
  BookingRecord,
  EquipmentRecord,
} from '../../types/index';

interface AdminAvailabilityTabProps {
  equipment: EquipmentRecord[];
  bookings: BookingRecord[];
  blocks: AvailabilityBlockRecord[];
  token: string;
  onRefresh: () => Promise<void>;
}

export function AdminAvailabilityTab({
  equipment,
  bookings,
  blocks,
  token,
  onRefresh,
}: AdminAvailabilityTabProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [anchorDate, setAnchorDate] = useState(today);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState(equipment[0]?.id || '');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [status, setStatus] = useState<AvailabilityStatus>('maintenance');
  const [quantityBlocked, setQuantityBlocked] = useState(1);
  const [reason, setReason] = useState('');

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const dayColumns = useMemo(() => {
    const count = viewMode === 'daily' ? 1 : viewMode === 'weekly' ? 7 : 14;
    const base = new Date(`${anchorDate}T00:00:00Z`);
    const list: string[] = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(base.getTime() + i * 24 * 60 * 60 * 1000);
      list.push(d.toISOString().slice(0, 10));
    }
    return list;
  }, [viewMode, anchorDate]);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEquipmentId) return;
    await fetch('/api/admin/availability-blocks', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        equipmentId: selectedEquipmentId,
        startDate,
        endDate,
        status,
        quantityBlocked,
        reason,
      }),
    });
    setReason('');
    await onRefresh();
  };

  const getCellState = (eq: EquipmentRecord, dateStr: string) => {
    const activeBooking = bookings.find(
      (b) =>
        (b.status === 'reserved' || b.status === 'on_rental' || b.status === 'internal_block') &&
        dateStr >= b.startDate &&
        dateStr <= b.returnDate &&
        b.items.some((i) => i.equipmentId === eq.id)
    );
    if (activeBooking) {
      return activeBooking.status === 'on_rental' ? 'On Rental' : 'Reserved';
    }
    const block = blocks.find(
      (bl) => bl.equipmentId === eq.id && dateStr >= bl.startDate && dateStr <= bl.endDate
    );
    if (block) {
      return AVAILABILITY_LABELS[block.status];
    }
    return AVAILABILITY_LABELS[eq.availabilityStatus];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className="h-9 rounded-md border px-3 text-xs font-medium capitalize"
              style={{
                borderColor: viewMode === m ? 'var(--rw-primary)' : 'var(--rw-border)',
                color: viewMode === m ? 'var(--rw-primary)' : 'var(--rw-text-muted)',
              }}
            >
              {m} View
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Calendar className="h-4 w-4" style={{ color: 'var(--rw-primary)' }} />
          <label htmlFor="cal-anchor">Start Window:</label>
          <input
            id="cal-anchor"
            type="date"
            value={anchorDate}
            onChange={(e) => setAnchorDate(e.target.value)}
            className="h-9 rounded border bg-transparent px-2 text-xs"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </div>
      </div>

      {/* Add Manual Block / Maintenance / Internal Use */}
      <form
        onSubmit={handleAddBlock}
        className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-6"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <select
          aria-label="Equipment to schedule"
          value={selectedEquipmentId}
          onChange={(e) => setSelectedEquipmentId(e.target.value)}
          className="h-10 rounded border bg-[#111115] px-2 text-xs text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          {equipment.map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Block start date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-10 rounded border bg-transparent px-2 text-xs"
          style={{ borderColor: 'var(--rw-border)' }}
        />

        <input
          type="date"
          aria-label="Block end date"
          value={endDate}
          min={startDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-10 rounded border bg-transparent px-2 text-xs"
          style={{ borderColor: 'var(--rw-border)' }}
        />

        <select
          aria-label="Availability status"
          value={status}
          onChange={(e) => setStatus(e.target.value as AvailabilityStatus)}
          className="h-10 rounded border bg-[#111115] px-2 text-xs text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          {Object.entries(AVAILABILITY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Reason (e.g., Internal Shoot / Calibration)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-10 rounded border bg-transparent px-2 text-xs"
          style={{ borderColor: 'var(--rw-border)' }}
        />

        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded px-4 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Update Schedule</span>
        </button>
      </form>

      {/* Calendar Matrix */}
      <div
        className="overflow-x-auto rounded-lg border"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <table className="w-full text-left text-xs">
          <thead className="border-b" style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text-muted)' }}>
            <tr>
              <th className="sticky left-0 bg-[#111115] px-4 py-3 font-semibold">Equipment</th>
              {dayColumns.map((d) => (
                <th key={d} className="px-3 py-3 font-mono-tabular whitespace-nowrap">
                  {d.slice(5)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--rw-border)' }}>
            {equipment.map((eq) => (
              <tr key={eq.id}>
                <td className="sticky left-0 bg-[#111115] px-4 py-2.5 font-medium whitespace-nowrap">
                  {eq.name}
                </td>
                {dayColumns.map((d) => {
                  const state = getCellState(eq, d);
                  const blocked = state === 'Reserved' || state === 'On Rental' || state === 'Maintenance' || state === 'Unavailable';
                  return (
                    <td
                      key={d}
                      className="px-3 py-2.5 whitespace-nowrap"
                      style={{
                        color: blocked ? '#FCA5A5' : state === 'Available' ? '#86EFAC' : 'var(--rw-text-muted)',
                      }}
                    >
                      {state}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Active Manual Schedule Blocks */}
      {blocks.length > 0 && (
        <div
          className="divide-y rounded-lg border"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--rw-primary)' }}>
            Manual Availability & Maintenance Blocks
          </div>
          {blocks.map((blk) => (
            <div key={blk.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
              <div>
                <p className="font-semibold">{blk.equipmentName}</p>
                <p style={{ color: 'var(--rw-text-muted)' }}>
                  {blk.startDate} to {blk.endDate} · {AVAILABILITY_LABELS[blk.status]} · {blk.reason || 'Manual update'}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Delete schedule block for ${blk.equipmentName}`}
                onClick={async () => {
                  await fetch(`/api/admin/availability-blocks/${blk.id}`, {
                    method: 'DELETE',
                    headers: authHeaders,
                  });
                  await onRefresh();
                }}
                className="p-1.5 text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
