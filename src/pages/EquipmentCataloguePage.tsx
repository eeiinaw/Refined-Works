import React, { useMemo, useState } from 'react';
import { Grid2X2, LayoutGrid, List, Rows3, Search } from 'lucide-react';
import { AVAILABILITY_LABELS, EquipmentCard } from '../components/EquipmentCard';
import { useStore } from '../context/StoreContext';
import type { CatalogueLayoutMode } from '../types/index';

export function EquipmentCataloguePage() {
  const { equipment, categories, activeTheme, navigate, addToCart } = useStore();

  const initialCategory =
    new URLSearchParams(window.location.search).get('category') || 'all';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedAvailability, setSelectedAvailability] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'order' | 'price_asc' | 'price_desc' | 'name'>('order');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [layout, setLayout] = useState<CatalogueLayoutMode>(activeTheme.catalogueLayout);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const brands = useMemo(() => {
    const set = new Set<string>();
    equipment.forEach((e) => {
      if (e.brand) set.add(e.brand);
    });
    return Array.from(set).sort();
  }, [equipment]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = equipment.filter((item) => {
      if (featuredOnly && !item.featured) return false;
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (selectedBrand !== 'all' && item.brand !== selectedBrand) return false;
      if (selectedAvailability !== 'all' && item.availabilityStatus !== selectedAvailability) return false;
      if (q) {
        const haystack = `${item.name} ${item.brand} ${item.model} ${item.categoryName} ${item.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.dailyRate ?? Number.MAX_SAFE_INTEGER) - (b.dailyRate ?? Number.MAX_SAFE_INTEGER));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.dailyRate ?? -1) - (a.dailyRate ?? -1));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [equipment, search, selectedCategory, selectedBrand, selectedAvailability, sortBy, featuredOnly]);

  const handleAddToCart = (item: (typeof equipment)[number]) => {
    const today = new Date().toISOString().slice(0, 10);
    addToCart({
      equipmentId: item.id,
      slug: item.slug,
      name: item.name,
      brand: item.brand,
      model: item.model,
      dailyRate: item.dailyRate,
      mainImageUrl: item.mainImageUrl,
      quantity: 1,
      startDate: today,
      returnDate: today,
    });
    setAddedBanner(`${item.name} added to your rental cart.`);
    setTimeout(() => setAddedBanner(null), 3000);
  };

  const gridClass =
    layout === 'list_view'
      ? 'grid grid-cols-1 gap-4'
      : layout === 'compact_grid'
        ? 'grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
        : layout === 'editorial_cards'
          ? 'grid gap-8 md:grid-cols-2'
          : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b pb-8 lg:flex-row lg:items-end" style={{ borderColor: 'var(--rw-border)' }}>
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--rw-primary)' }}>
            Rental Catalogue
          </p>
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">
            Production Equipment
          </h1>
          <p className="max-w-2xl text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            Browse our full inventory across {categories.length} departments. Daily rates and availability are managed live by the administrator.
          </p>
        </div>

        {/* 4 Layout Modes */}
        <div
          role="group"
          aria-label="Catalogue Layout Switcher"
          className="rw-surface-sheen flex items-center gap-1 self-start rounded-md border p-1"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          {(
            [
              { id: 'standard_grid', label: 'Standard', icon: LayoutGrid },
              { id: 'editorial_cards', label: 'Editorial', icon: Rows3 },
              { id: 'compact_grid', label: 'Compact', icon: Grid2X2 },
              { id: 'list_view', label: 'List', icon: List },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = layout === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setLayout(mode.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded px-3 text-xs font-medium whitespace-nowrap transition-all ${
                  active ? 'rw-gold-btn font-semibold' : 'hover:text-zinc-200'
                }`}
                style={
                  active
                    ? undefined
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--rw-text-muted)',
                      }
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div
        className="rw-surface-sheen mt-6 grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-6"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4" style={{ color: 'var(--rw-text-muted)' }} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cameras, lenses, audio..."
            aria-label="Search equipment"
            className="h-10 w-full rounded-md border bg-transparent pl-9 pr-3 text-sm"
            style={{ borderColor: 'var(--rw-border)' }}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
          className="h-10 rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          aria-label="Filter by brand"
          className="h-10 rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={selectedAvailability}
          onChange={(e) => setSelectedAvailability(e.target.value)}
          aria-label="Filter by availability"
          className="h-10 rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <option value="all">All Statuses</option>
          {Object.entries(AVAILABILITY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          aria-label="Sort equipment"
          className="h-10 rounded-md border bg-[#111115] px-3 text-sm text-zinc-100"
          style={{ borderColor: 'var(--rw-border)' }}
        >
          <option value="order">Sort: Featured Order</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="price_asc">Sort: Rate (Low to High)</option>
          <option value="price_desc">Sort: Rate (High to Low)</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
        <div className="flex items-center gap-4">
          <span className="tabular-nums">Showing {filtered.length} of {equipment.length} items</span>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) => setFeaturedOnly(e.target.checked)}
              className="h-4 w-4 accent-[#D9A74A]"
            />
            <span>Featured only</span>
          </label>
        </div>

        {addedBanner && (
          <div className="flex items-center gap-3 font-medium" style={{ color: 'var(--rw-primary)' }}>
            <span>{addedBanner}</span>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="underline"
            >
              View Cart
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div
          className="mt-10 rounded-lg border p-12 text-center space-y-3"
          style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
        >
          <p className="text-lg font-semibold">No matching equipment found</p>
          <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
            Try clearing one or more filters, or contact us via WhatsApp for custom equipment sourcing.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setSelectedBrand('all');
              setSelectedAvailability('all');
              setFeaturedOnly(false);
            }}
            className="rw-gold-btn h-10 rounded-md px-4 text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className={`mt-8 ${gridClass}`}>
          {filtered.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              layout={layout}
              cardStyle={activeTheme.cardStyle}
              onOpen={(slug) => navigate(`/equipment/${slug}`)}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
