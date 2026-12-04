import React from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/assetUrl';

export function CategoriesPage() {
  const { categories, equipment, navigate } = useStore();

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-12 lg:px-8">
      <div className="border-b pb-8 space-y-2" style={{ borderColor: 'var(--rw-border)' }}>
        <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--rw-primary)' }}>
          Departments
        </p>
        <h1 className="font-display text-4xl font-semibold sm:text-5xl">
          Equipment Categories
        </h1>
        <p className="max-w-2xl text-sm" style={{ color: 'var(--rw-text-muted)' }}>
          Select a production department to filter available cameras, optics, lighting, audio, monitoring, wireless systems, stabilization, and support gear.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const items = equipment.filter((e) => e.categoryId === cat.id);
          const preview = items[0];
          return (
            <article
              key={cat.id}
              className="rw-surface-sheen rw-surface-interactive group flex flex-col justify-between overflow-hidden rounded-lg border"
              style={{
                backgroundColor: 'var(--rw-surface)',
                borderColor: 'var(--rw-border)',
              }}
            >
              <div>
                <div className="aspect-[16/10] overflow-hidden bg-white p-6">
                  {preview?.mainImageUrl ? (
                    <img
                      src={resolveAssetUrl(preview.mainImageUrl)}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-500">
                      <Layers className="h-8 w-8" />
                      <span className="text-xs font-medium">Expandable Category</span>
                    </div>
                  )}
                </div>
                <div className="p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--rw-text-muted)' }}>
                    <span>Department</span>
                    <span className="tabular-nums">{items.length} item{items.length === 1 ? '' : 's'}</span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold">{cat.name}</h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                    {cat.description || 'Production equipment category managed by REFINED WORKS FILM SYSTEMS.'}
                  </p>
                </div>
              </div>

              <div className="border-t px-6 py-4" style={{ borderColor: 'var(--rw-border)' }}>
                <button
                  type="button"
                  onClick={() => navigate(`/equipment?category=${encodeURIComponent(cat.id)}`)}
                  className="inline-flex items-center gap-2 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  <span>Browse {cat.name}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
