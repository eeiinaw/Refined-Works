import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Camera, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { AVAILABILITY_LABELS } from '../components/EquipmentCard';
import { RentalRatePrice } from '../components/RentalRatePrice';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { useStore } from '../context/StoreContext';
import { calculateLineTotal, calculateRentalDays, checkAvailabilityConflict, formatRmAmount } from '../utils/rentalMath';

export function EquipmentDetailPage({ slug }: { slug: string }) {
  const { equipment, availabilityBlocks, navigate, addToCart } = useStore();
  const item = equipment.find((e) => e.slug === slug);

  const today = new Date().toISOString().slice(0, 10);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [imgFailed, setImgFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [startDate, setStartDate] = useState(today);
  const [returnDate, setReturnDate] = useState(today);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const gallery = useMemo(() => {
    if (!item) return [];
    const urls = [item.mainImageUrl, ...item.galleryImages].filter(Boolean);
    return Array.from(new Set(urls));
  }, [item]);

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Equipment Not Found</h1>
        <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
          The requested equipment item may have been archived or removed.
        </p>
        <button
          type="button"
          onClick={() => navigate('/equipment')}
          className="h-10 rounded-md px-5 text-xs font-semibold"
          style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
        >
          Back to Equipment Catalogue
        </button>
      </div>
    );
  }

  const activePhoto = selectedImage || gallery[0] || item.mainImageUrl;
  const rentalDays = calculateRentalDays(startDate, returnDate);
  const lineEstimate = calculateLineTotal(item.dailyRate, quantity, rentalDays);
  const conflict = checkAvailabilityConflict(
    item.id,
    item.stockQty,
    [],
    availabilityBlocks,
    startDate,
    returnDate,
    quantity
  );

  const handleAdd = () => {
    addToCart({
      equipmentId: item.id,
      slug: item.slug,
      name: item.name,
      brand: item.brand,
      model: item.model,
      dailyRate: item.dailyRate,
      mainImageUrl: item.mainImageUrl,
      quantity,
      startDate,
      returnDate,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2500);
  };

  const specEntries = Object.entries(item.specs || {});

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-10 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/equipment')}
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium hover:underline"
        style={{ color: 'var(--rw-text-muted)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Equipment Catalogue</span>
      </button>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Sticky Studio Gallery */}
        <div className="space-y-4 lg:col-span-7">
          <div
            className="rw-surface-sheen aspect-[4/3] overflow-hidden rounded-lg border bg-white p-8"
            style={{ borderColor: 'var(--rw-border)' }}
          >
            {!imgFailed && activePhoto ? (
              <img
                src={activePhoto}
                alt={item.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-contain transition-transform duration-300"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-500">
                <Camera className="h-10 w-10" />
                <span className="text-sm font-medium">{item.name}</span>
              </div>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {gallery.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelectedImage(url)}
                  aria-label={`View image ${index + 1} of ${item.name}`}
                  className="aspect-square overflow-hidden rounded-md border bg-white p-2 transition-all"
                  style={{
                    borderColor:
                      activePhoto === url ? 'var(--rw-primary)' : 'var(--rw-border)',
                  }}
                >
                  <img
                    src={url}
                    alt={`${item.name} view ${index + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Specs & What's Included */}
          <div className="grid gap-6 pt-4 md:grid-cols-2">
            <div
              className="rw-surface-sheen rounded-lg border p-6 space-y-4"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <h2 className="text-sm font-semibold tracking-wide uppercase" style={{ color: 'var(--rw-primary)' }}>
                Technical Specifications
              </h2>
              {specEntries.length > 0 ? (
                <dl className="space-y-2.5 text-sm">
                  {specEntries.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b pb-2" style={{ borderColor: 'var(--rw-border)' }}>
                      <dt style={{ color: 'var(--rw-text-muted)' }}>{k}</dt>
                      <dd className="font-medium text-right">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                  Detailed specifications can be confirmed with our technical team or edited in Admin.
                </p>
              )}
            </div>

            <div
              className="rw-surface-sheen rounded-lg border p-6 space-y-4"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <h2 className="text-sm font-semibold tracking-wide uppercase" style={{ color: 'var(--rw-primary)' }}>
                What’s Included
              </h2>
              {item.whatsIncluded.length > 0 ? (
                <ul className="space-y-2 text-sm">
                  {item.whatsIncluded.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--rw-primary)' }} />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                  Standard kit inclusions will be confirmed on your official quotation.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase / Rental Module */}
        <div className="lg:col-span-5">
          <div
            className="rw-surface-sheen sticky top-24 rounded-lg border p-6 space-y-6"
            style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
          >
            <div className="space-y-2 border-b pb-5" style={{ borderColor: 'var(--rw-border)' }}>
              <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                <span>{item.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{item.model || item.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>{AVAILABILITY_LABELS[item.availabilityStatus]}</span>
              </div>
              <h1 className="font-display text-3xl font-semibold sm:text-4xl">{item.name}</h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                {item.description}
              </p>
            </div>

            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Daily Rental Rate</p>
                <div className="mt-1">
                  <RentalRatePrice dailyRate={item.dailyRate} size="xl" />
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Inventory</p>
                <p className="mt-1 text-sm font-medium tabular-nums">
                  {item.stockQty !== null
                    ? `${conflict.remainingQty} of ${item.stockQty} available`
                    : 'Admin confirmation'}
                </p>
              </div>
            </div>

            {/* Rental Dates & Quantity */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Start Date</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  min={today}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (returnDate < e.target.value) setReturnDate(e.target.value);
                  }}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Return Date</span>
                </label>
                <input
                  type="date"
                  value={returnDate}
                  min={startDate || today}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium">Quantity</span>
              <div
                className="inline-flex items-center rounded-md border"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center hover:bg-white/5"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-mono-tabular text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-10 w-10 items-center justify-center hover:bg-white/5"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {conflict.hasConflict && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                Requested quantity exceeds remaining confirmed inventory for these dates. Submit an enquiry or contact Admin to confirm alternatives.
              </p>
            )}

            <div
              className="space-y-1.5 rounded-md border px-4 py-3 text-sm"
              style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: 'var(--rw-text-muted)' }}>
                  Estimated ({rentalDays} day{rentalDays > 1 ? 's' : ''})
                </span>
                <span className="font-mono-tabular font-semibold" style={{ color: 'var(--rw-primary)' }}>
                  {rentalDays >= 7
                    ? 'Contact for Custom Rates'
                    : lineEstimate !== null
                      ? formatRmAmount(lineEstimate)
                      : 'Quotation Required'}
                </span>
              </div>
              <p className="text-[11px]" style={{ color: 'var(--rw-text-muted)' }}>
                Weekly, monthly or long-term rentals: Contact for Custom Rates.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleAdd}
                className="rw-gold-btn flex h-11 w-full items-center justify-center gap-2 rounded-md text-sm font-semibold"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{addedFeedback ? 'Added to Rental Cart' : 'Add to Cart'}</span>
              </button>

              {addedFeedback && (
                <button
                  type="button"
                  onClick={() => navigate('/cart')}
                  className="flex h-10 w-full items-center justify-center rounded-md border text-xs font-semibold"
                  style={{ borderColor: 'var(--rw-primary)', color: 'var(--rw-primary)' }}
                >
                  Open Shopping Cart & Proceed
                </button>
              )}

              <WhatsAppButton
                label="WhatsApp Enquiry for This Item"
                defaultType="Standard Rental"
                items={[{ name: item.name, quantity }]}
                startDate={startDate}
                returnDate={returnDate}
                estimatedTotal={lineEstimate}
                className="w-full"
              />
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
              Adding items or submitting an enquiry does not automatically confirm a booking. Availability is verified manually by REFINED WORKS FILM SYSTEMS.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
