import React, { useState } from 'react';
import { Camera, Plus } from 'lucide-react';
import type { CatalogueLayoutMode, EquipmentRecord, WebsiteThemeSettings } from '../types/index';
import { resolveAssetUrl } from '../utils/assetUrl';
import { RentalRatePrice } from './RentalRatePrice';

export const AVAILABILITY_LABELS: Record<EquipmentRecord['availabilityStatus'], string> = {
  available: 'Available',
  limited: 'Limited Availability',
  reserved: 'Reserved',
  on_rental: 'On Rental',
  maintenance: 'Maintenance',
  unavailable: 'Unavailable',
  contact_admin: 'Contact Admin',
};

interface EquipmentCardProps {
  item: EquipmentRecord;
  layout: CatalogueLayoutMode;
  cardStyle: WebsiteThemeSettings['cardStyle'];
  onOpen: (slug: string) => void;
  onAddToCart: (item: EquipmentRecord) => void;
}

export function EquipmentCard({
  item,
  layout,
  cardStyle,
  onOpen,
  onAddToCart,
}: EquipmentCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const stageBg =
    cardStyle === 'obsidian_frame' ? 'bg-[#141418]' : 'bg-white';

  const statusText = AVAILABILITY_LABELS[item.availabilityStatus] || 'Contact Admin';

  if (layout === 'list_view') {
    return (
      <article
        className="rw-surface-sheen rw-surface-interactive flex flex-col gap-5 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
        style={{
          backgroundColor: 'var(--rw-surface)',
          borderColor: 'var(--rw-border)',
        }}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onOpen(item.slug)}
            aria-label={`View details for ${item.name}`}
            className={`h-24 w-28 shrink-0 overflow-hidden rounded-md p-2 ${stageBg}`}
          >
            {!imgFailed && item.mainImageUrl ? (
              <img
                src={resolveAssetUrl(item.mainImageUrl)}
                alt={item.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-zinc-500">
                <Camera className="h-6 w-6" />
              </div>
            )}
          </button>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
              <span>{item.brand || 'Equipment'}</span>
              <span aria-hidden="true">·</span>
              <span>{item.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{statusText}</span>
            </div>
            <h3 className="text-lg font-semibold leading-snug" style={{ color: 'var(--rw-text)' }}>
              <button
                type="button"
                onClick={() => onOpen(item.slug)}
                className="text-left hover:underline"
              >
                {item.name}
              </button>
            </h3>
            <p className="line-clamp-1 text-sm" style={{ color: 'var(--rw-text-muted)' }}>
              {item.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
          <RentalRatePrice dailyRate={item.dailyRate} size="md" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpen(item.slug)}
              className="h-10 rounded-md border px-3 text-xs font-medium whitespace-nowrap transition-colors hover:opacity-90"
              style={{ borderColor: 'var(--rw-border)', color: 'var(--rw-text)' }}
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => onAddToCart(item)}
              aria-label={`Add ${item.name} to cart`}
              className="rw-gold-btn inline-flex h-10 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  const imageHeight =
    layout === 'editorial_cards'
      ? 'aspect-[4/3]'
      : layout === 'compact_grid'
        ? 'aspect-square'
        : 'aspect-[4/3]';

  return (
    <article
      className={`rw-surface-sheen rw-surface-interactive group flex flex-col justify-between overflow-hidden rounded-lg ${
        cardStyle === 'editorial_borderless' ? '' : 'border'
      }`}
      style={{
        backgroundColor: 'var(--rw-surface)',
        borderColor: 'var(--rw-border)',
      }}
    >
      <div>
        <button
          type="button"
          onClick={() => onOpen(item.slug)}
          aria-label={`Inspect ${item.name}`}
          className={`relative block w-full overflow-hidden p-5 ${imageHeight} ${stageBg}`}
        >
          {!imgFailed && item.mainImageUrl ? (
            <img
              src={resolveAssetUrl(item.mainImageUrl)}
              alt={`${item.brand} ${item.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-500">
              <Camera className="h-8 w-8" />
              <span className="text-xs font-medium">{item.name}</span>
            </div>
          )}
        </button>

        <div className={layout === 'compact_grid' ? 'p-4 space-y-1.5' : 'p-5 space-y-2'}>
          <div className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
            <span>{item.brand || 'Production'}</span>
            <span aria-hidden="true">·</span>
            <span>{item.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{statusText}</span>
          </div>

          <h3
            className={`font-semibold leading-snug ${
              layout === 'editorial_cards' ? 'text-xl font-display' : 'text-base'
            }`}
            style={{ color: 'var(--rw-text)' }}
          >
            <button
              type="button"
              onClick={() => onOpen(item.slug)}
              className="text-left hover:underline"
            >
              {item.name}
            </button>
          </h3>

          {layout !== 'compact_grid' && (
            <p className="line-clamp-2 text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
              {item.description}
            </p>
          )}
        </div>
      </div>

      <div
        className={`flex items-center justify-between gap-3 border-t ${
          layout === 'compact_grid' ? 'px-4 py-3' : 'px-5 py-3.5'
        }`}
        style={{ borderColor: 'var(--rw-border)' }}
      >
        <RentalRatePrice dailyRate={item.dailyRate} size="md" />
        <button
          type="button"
          onClick={() => onAddToCart(item)}
          aria-label={`Add ${item.name} to cart`}
          className="rw-gold-btn inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add to Cart</span>
        </button>
      </div>
    </article>
  );
}
