import React from 'react';
import { ArrowRight, CheckCircle2, Film, Layers, ShieldCheck } from 'lucide-react';
import { EquipmentCard } from '../components/EquipmentCard';
import { RentalRatePrice } from '../components/RentalRatePrice';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/assetUrl';

export function HomePage() {
  const { categories, equipment, siteConfig, activeTheme, navigate, addToCart } = useStore();
  const profile = siteConfig.companyProfile;

  const featuredItems = equipment.filter((e) => e.featured).slice(0, 6);
  const heroShowcase = featuredItems.slice(0, 3);

  const handleQuickAdd = (item: (typeof equipment)[number]) => {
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
  };

  const renderSection = (key: (typeof activeTheme.sectionOrder)[number]) => {
    if (!activeTheme.homepageSections[key]) return null;

    switch (key) {
      case 'hero':
        return (
          <section key="hero" className="rw-hero-ambient relative overflow-hidden">
            <div className="mx-auto grid max-w-[1400px] items-stretch gap-12 px-5 py-16 lg:grid-cols-12 lg:px-8 lg:py-24">
              <div className="rw-fade-up flex flex-col justify-center space-y-6 lg:col-span-6">
                <img
                  src={resolveAssetUrl(activeTheme.logoUrl)}
                  alt="REFINED WORKS FILM SYSTEMS"
                  referrerPolicy="no-referrer"
                  className="h-16 w-auto self-start object-contain"
                />

                <div className="space-y-4">
                  <p
                    className="text-xs font-semibold tracking-[0.22em] uppercase"
                    style={{ color: 'var(--rw-primary)' }}
                  >
                    {profile.brandName} · {profile.tagline}
                  </p>
                  <h1
                    className="font-display text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl"
                    style={{ textWrap: 'balance', color: 'var(--rw-text)' }}
                  >
                    Precision cinema systems prepared for demanding sets.
                  </h1>
                  <p
                    className="max-w-xl text-base leading-relaxed"
                    style={{ color: 'var(--rw-text-muted)' }}
                  >
                    {profile.aboutSummary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/equipment')}
                    className="rw-gold-btn inline-flex h-11 items-center gap-2 rounded-md px-6 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>Browse Equipment</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/categories')}
                    className="inline-flex h-11 items-center gap-2 rounded-md border px-5 text-sm font-semibold whitespace-nowrap transition-colors hover:border-[#D9A74A]/45"
                    style={{
                      borderColor: 'var(--rw-border)',
                      color: 'var(--rw-text)',
                      backgroundColor: 'var(--rw-surface)',
                    }}
                  >
                    <span>Explore Categories</span>
                  </button>
                </div>
              </div>

              <div className="rw-fade-up-delay grid grid-cols-2 gap-4 lg:col-span-6 lg:h-full">
                {heroShowcase.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/equipment/${item.slug}`)}
                    className={`rw-surface-sheen rw-surface-interactive group flex flex-col overflow-hidden rounded-lg border text-left ${
                      idx === 0 ? 'col-span-2' : ''
                    }`}
                    style={{
                      backgroundColor: '#111115',
                      borderColor: 'var(--rw-border)',
                    }}
                  >
                    <div
                      className={`w-full overflow-hidden bg-white p-5 ${
                        idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                      }`}
                    >
                      <img
                        src={resolveAssetUrl(item.mainImageUrl)}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    <div
                      className="flex items-center justify-between gap-3 border-t px-4 py-3"
                      style={{ borderColor: 'rgba(255, 255, 255, 0.09)' }}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs text-zinc-400">
                          {item.brand} · {item.categoryName}
                        </p>
                        <p className="truncate text-sm font-semibold text-white transition-colors group-hover:text-[#E8C067]">
                          {item.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <RentalRatePrice dailyRate={item.dailyRate} size="sm" />
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#D9A74A]"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="rw-gold-divider w-full" aria-hidden="true" />
          </section>
        );

      case 'featuredEquipment':
        return (
          <section
            key="featuredEquipment"
            className="mx-auto max-w-[1400px] px-5 py-18 lg:px-8"
          >
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p
                  className="text-xs font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  Curated Inventory
                </p>
                <h2
                  className="mt-1 font-display text-3xl font-semibold sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Featured Equipment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/equipment')}
                className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
                style={{ color: 'var(--rw-primary)' }}
              >
                <span>View All {equipment.length} Items</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredItems.map((item) => (
                <EquipmentCard
                  key={item.id}
                  item={item}
                  layout="standard_grid"
                  cardStyle={activeTheme.cardStyle}
                  onOpen={(slug) => navigate(`/equipment/${slug}`)}
                  onAddToCart={handleQuickAdd}
                />
              ))}
            </div>
          </section>
        );

      case 'categories':
        return (
          <section
            key="categories"
            className="border-y py-18"
            style={{
              backgroundColor: 'var(--rw-surface)',
              borderColor: 'var(--rw-border)',
            }}
          >
            <div className="mx-auto max-w-[1400px] px-5 lg:px-8">
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p
                    className="text-xs font-semibold tracking-[0.16em] uppercase"
                    style={{ color: 'var(--rw-primary)' }}
                  >
                    Production Departments
                  </p>
                  <h2
                    className="mt-1 font-display text-3xl font-semibold sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Equipment Categories
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  <span>Explore All Categories</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((cat) => {
                  const count = equipment.filter((e) => e.categoryId === cat.id).length;
                  const sample = equipment.find((e) => e.categoryId === cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => navigate(`/equipment?category=${encodeURIComponent(cat.id)}`)}
                      className="rw-surface-sheen rw-surface-interactive group flex items-center gap-4 rounded-lg border p-4 text-left"
                      style={{
                        backgroundColor: 'var(--rw-bg)',
                        borderColor: 'var(--rw-border)',
                      }}
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-white p-1.5">
                        {sample?.mainImageUrl ? (
                          <img
                            src={resolveAssetUrl(sample.mainImageUrl)}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-500">
                            <Layers className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold transition-colors group-hover:text-[#E8C067]">
                          {cat.name}
                        </h3>
                        <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--rw-text-muted)' }}>
                          {count} {count === 1 ? 'unit' : 'units'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'whyChooseUs':
        return (
          <section
            key="whyChooseUs"
            className="mx-auto max-w-[1400px] px-5 py-18 lg:px-8"
          >
            <div className="mb-10 max-w-2xl">
              <p
                className="text-xs font-semibold tracking-[0.16em] uppercase"
                style={{ color: 'var(--rw-primary)' }}
              >
                Production Standards
              </p>
              <h2
                className="mt-1 font-display text-3xl font-semibold sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Why Productions Choose REFINED WORKS
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Film,
                  title: 'Cinema-Ready Maintenance',
                  body: 'Every camera body, prime lens, wireless transmitter, and audio recorder is inspected and tested before handover.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Verified Scheduling & Privacy',
                  body: 'Confirmed bookings are tracked against real inventory calendars, while customer identity records stay strictly private.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Direct Production Support',
                  body: 'Connect directly with our equipment specialists on WhatsApp for custom packages, multi-day shoots, and long-term rates.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rw-surface-sheen rounded-lg border p-6 space-y-4"
                    style={{
                      backgroundColor: 'var(--rw-surface)',
                      borderColor: 'var(--rw-border)',
                    }}
                  >
                    <div
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border"
                      style={{
                        borderColor: 'color-mix(in srgb, var(--rw-primary) 28%, transparent)',
                        backgroundColor: 'color-mix(in srgb, var(--rw-primary) 10%, transparent)',
                      }}
                    >
                      <Icon className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
                    </div>
                    <h3 className="text-lg font-semibold">{card.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                      {card.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'rentalProcess':
        return (
          <section
            key="rentalProcess"
            className="border-y py-18"
            style={{
              backgroundColor: 'var(--rw-surface)',
              borderColor: 'var(--rw-border)',
            }}
          >
            <div className="mx-auto max-w-[1400px] px-5 lg:px-8">
              <div className="mb-10 max-w-2xl">
                <p
                  className="text-xs font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  Workflow
                </p>
                <h2
                  className="mt-1 font-display text-3xl font-semibold sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Rental Process
                </h2>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    step: '01. Select Gear',
                    detail: 'Browse cameras, lenses, lighting, audio, and wireless systems and add your shoot dates to the cart.',
                  },
                  {
                    step: '02. Submit Enquiry',
                    detail: 'Complete the Rental Enquiry form with your IC/Passport verification and shoot details.',
                  },
                  {
                    step: '03. Bank Transfer & Confirmation',
                    detail: 'Review payment details on the Payment Information page, complete your bank transfer, and confirm payment submission.',
                  },
                  {
                    step: '04. WhatsApp & Admin Verification',
                    detail: 'Continue to WhatsApp with your payment summary for administrator verification and final booking confirmation.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rw-surface-sheen rounded-lg border p-5 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--rw-bg)',
                      borderColor: 'var(--rw-border)',
                    }}
                  >
                    <h3 className="text-base font-semibold" style={{ color: 'var(--rw-primary)' }}>
                      {item.step}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'aboutIntro':
        return (
          <section
            key="aboutIntro"
            className="mx-auto max-w-[1400px] px-5 py-18 lg:px-8"
          >
            <div
              className="rw-surface-sheen grid gap-10 rounded-lg border p-8 lg:grid-cols-12 lg:p-12"
              style={{
                backgroundColor: 'var(--rw-surface)',
                borderColor: 'var(--rw-border)',
              }}
            >
              <div className="space-y-4 lg:col-span-7">
                <p
                  className="text-xs font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--rw-primary)' }}
                >
                  About Us
                </p>
                <h2
                  className="font-display text-3xl font-semibold sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Built for Commercial, Narrative & Documentary Crews
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                  {profile.aboutSummary}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
                  {profile.mission}
                </p>
              </div>
              <div
                className="flex flex-col justify-between gap-6 border-t pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                <div className="space-y-3">
                  <p
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--rw-primary)' }}
                  >
                    Direct Contact
                  </p>
                  <p className="text-lg font-semibold tabular-nums">
                    WhatsApp: {profile.whatsappNumber}
                  </p>
                  {profile.email && (
                    <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                      Email: {profile.email}
                    </p>
                  )}
                  {profile.address && (
                    <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                      {profile.address}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="h-10 rounded-md border px-4 text-xs font-semibold transition-colors hover:border-[#D9A74A]/45"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Read More About Us
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/company-profile')}
                    className="h-10 rounded-md border px-4 text-xs font-semibold transition-colors hover:border-[#D9A74A]/45"
                    style={{ borderColor: 'var(--rw-border)' }}
                  >
                    Company Profile
                  </button>
                </div>
              </div>
            </div>
          </section>
        );

      case 'contactBand':
        return (
          <section key="contactBand" className="mx-auto max-w-[1400px] px-5 pb-6 lg:px-8">
            <div
              className="rw-hero-ambient rw-surface-sheen flex flex-col items-start justify-between gap-6 rounded-lg border p-8 sm:flex-row sm:items-center lg:p-10"
              style={{
                backgroundColor: 'var(--rw-surface)',
                borderColor: 'color-mix(in srgb, var(--rw-primary) 24%, var(--rw-border))',
              }}
            >
              <div className="space-y-2">
                <h2
                  className="font-display text-2xl font-semibold sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Planning a shoot or need a custom package?
                </h2>
                <p className="text-sm" style={{ color: 'var(--rw-text-muted)' }}>
                  Reach us directly via WhatsApp or submit your gear list for availability confirmation.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/enquiry')}
                  className="rw-gold-btn inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Start Rental Enquiry</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="h-11 rounded-md border px-5 text-sm font-semibold whitespace-nowrap transition-colors hover:border-[#D9A74A]/45"
                  style={{ borderColor: 'var(--rw-border)' }}
                >
                  Contact Us
                </button>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div>{activeTheme.sectionOrder.map((key) => renderSection(key))}</div>;
}
