import React, { useState } from 'react';
import { ArrowRight, Camera, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { RentalRatePrice } from '../components/RentalRatePrice';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/assetUrl';
import { calculateEstimate, calculateLineTotal, calculateRentalDays, formatRmAmount } from '../utils/rentalMath';

export function CartPage() {
  const { cart, updateCartItem, removeFromCart, clearCart, navigate } = useStore();
  const today = new Date().toISOString().slice(0, 10);
  const [globalStart, setGlobalStart] = useState(cart[0]?.startDate || today);
  const [globalReturn, setGlobalReturn] = useState(cart[0]?.returnDate || today);

  const days = calculateRentalDays(globalStart, globalReturn);
  const estimate = calculateEstimate(cart, days);

  const applyDatesToAll = (start: string, end: string) => {
    setGlobalStart(start);
    setGlobalReturn(end);
    cart.forEach((item) => {
      updateCartItem(item.equipmentId, { startDate: start, returnDate: end });
    });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-12 lg:px-8">
      <div className="border-b pb-6 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--rw-primary)' }}>
          Equipment Selection
        </p>
        <h1 className="font-display text-4xl font-semibold">Shopping Cart</h1>
      </div>

      {cart.length === 0 ? (
        <div
          className="mt-10 rounded-lg border p-12 text-center space-y-4"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <ShoppingBag className="mx-auto h-10 w-10" style={{ color: 'var(--rw-primary)' }} />
          <h2 className="font-display text-2xl font-semibold">Your rental cart is empty</h2>
          <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            Explore our cinema cameras, lenses, lighting, audio, and support gear to prepare a rental enquiry.
          </p>
          <button
            type="button"
            onClick={() => navigate('/equipment')}
            className="rw-gold-btn h-10 rounded-md px-5 text-xs font-semibold"
          >
            Browse Equipment
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {/* Shared Rental Period Selector */}
            <div
              className="rw-surface-sheen grid gap-4 rounded-lg border p-5 sm:grid-cols-3"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Rental Start Date
                </label>
                <input
                  type="date"
                  value={globalStart}
                  min={today}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    const nextEnd = globalReturn < nextStart ? nextStart : globalReturn;
                    applyDatesToAll(nextStart, nextEnd);
                  }}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                  Rental Return Date
                </label>
                <input
                  type="date"
                  value={globalReturn}
                  min={globalStart || today}
                  onChange={(e) => applyDatesToAll(globalStart, e.target.value)}
                  className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                  style={{ borderColor: 'var(--rw-border)' }}
                />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Duration</span>
                <span className="mt-1 font-mono-tabular text-base font-semibold" style={{ color: 'var(--rw-primary)' }}>
                  {days} Rental Day{days > 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {cart.map((item) => {
              const lineTotal = calculateLineTotal(item.dailyRate, item.quantity, days);
              return (
                <div
                  key={item.equipmentId}
                  className="rw-surface-sheen flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-md bg-white p-2">
                      {item.mainImageUrl ? (
                        <img
                          src={resolveAssetUrl(item.mainImageUrl)}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-500">
                          <Camera className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                        {item.brand} · {item.model}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/equipment/${item.slug}`)}
                        className="text-left text-base font-semibold hover:underline"
                      >
                        {item.name}
                      </button>
                      <div className="pt-0.5">
                        <RentalRatePrice dailyRate={item.dailyRate} size="sm" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-md border" style={{ borderColor: 'var(--rw-border)' }}>
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() =>
                          updateCartItem(item.equipmentId, {
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center hover:bg-white/5"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono-tabular text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() =>
                          updateCartItem(item.equipmentId, {
                            quantity: Math.min(20, item.quantity + 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center hover:bg-white/5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="min-w-[96px] text-right font-mono-tabular text-sm font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      {lineTotal !== null ? formatRmAmount(lineTotal) : 'Quote'}
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name} from cart`}
                      onClick={() => removeFromCart(item.equipmentId)}
                      className="rounded-md p-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium underline"
                style={{ color: 'var(--rw-text-muted)' }}
              >
                Clear Cart
              </button>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div
              className="rw-surface-sheen sticky top-24 rounded-lg border p-6 space-y-5"
              style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
            >
              <h2 className="font-display text-2xl font-semibold">Estimated Summary</h2>

              <div className="space-y-2.5 border-b pb-4 text-sm" style={{ borderColor: 'var(--rw-border)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--rw-text-muted)' }}>Total Units</span>
                  <span className="font-mono-tabular">
                    {cart.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--rw-text-muted)' }}>Rental Duration</span>
                  <span className="font-mono-tabular">{days} day{days > 1 ? 's' : ''}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Estimated Rental</span>
                  <span className="font-mono-tabular text-right" style={{ color: 'var(--rw-primary)' }}>
                    {days >= 7
                      ? 'Contact for Custom Rates'
                      : estimate.estimatedTotal !== null
                        ? formatRmAmount(estimate.estimatedTotal)
                        : 'Quotation Required'}
                  </span>
                </div>
                <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                  Weekly, monthly or long-term rentals: Contact for Custom Rates.
                </p>
                {estimate.hasUnconfirmedRates && days < 7 && (
                  <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    One or more selected items require administrator rate confirmation on your official quotation.
                  </p>
                )}
              </div>

              <div
                className="rounded-md border p-3.5 text-xs leading-relaxed"
                style={{ borderColor: 'var(--rw-border)', backgroundColor: 'var(--rw-bg)', color: 'var(--rw-text-muted)' }}
              >
                <strong style={{ color: 'var(--rw-text)' }}>Important Notice:</strong> Submitting an enquiry does not automatically confirm a booking or reserve equipment. Confirmation occurs only after availability review and payment verification.
              </div>

              <button
                type="button"
                onClick={() => navigate('/enquiry')}
                className="rw-gold-btn flex h-11 w-full items-center justify-center gap-2 rounded-md text-sm font-semibold"
              >
                <span>Continue to Rental Enquiry</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
