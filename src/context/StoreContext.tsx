import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_SITE_CONFIG } from '../data/seedCatalog';
import type {
  AvailabilityBlockRecord,
  CartItem,
  CategoryRecord,
  EquipmentRecord,
  PublicBootstrapPayload,
  SiteConfigRecord,
  WebsiteThemeSettings,
} from '../types/index';

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  loading: boolean;
  error: string | null;
  categories: CategoryRecord[];
  equipment: EquipmentRecord[];
  siteConfig: SiteConfigRecord;
  activeTheme: WebsiteThemeSettings;
  setPreviewTheme: (theme: WebsiteThemeSettings | null) => void;
  availabilityBlocks: AvailabilityBlockRecord[];
  refreshPublicData: () => Promise<void>;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  updateCartItem: (equipmentId: string, patch: Partial<CartItem>) => void;
  removeFromCart: (equipmentId: string) => void;
  clearCart: () => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function normalizeRoute(pathname: string): string {
  if (!pathname || pathname === '') return '/';
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => normalizeRoute(window.location.pathname));
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [equipment, setEquipment] = useState<EquipmentRecord[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfigRecord>(INITIAL_SITE_CONFIG);
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AvailabilityBlockRecord[]>([]);
  const [previewTheme, setPreviewTheme] = useState<WebsiteThemeSettings | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('rw_rental_cart_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  // Security rule: keep admin Bearer token exclusively in JS/React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('rw_rental_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const navigate = useCallback((to: string) => {
    const next = normalizeRoute(to);
    if (next !== normalizeRoute(window.location.pathname)) {
      window.history.pushState({}, '', next);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(normalizeRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const hasLoadedRef = useRef(false);

  const refreshPublicData = useCallback(async () => {
    try {
      if (!hasLoadedRef.current) {
        setLoading(true);
      }
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load equipment catalogue from server.');
      const data = (await res.json()) as PublicBootstrapPayload;
      setCategories(data.categories);
      setEquipment(data.equipment);
      setSiteConfig(data.siteConfig);
      setAvailabilityBlocks(data.availabilityBlocks);
      hasLoadedRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to backend server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  const activeTheme = useMemo(() => {
    return previewTheme ?? siteConfig.publishedTheme;
  }, [previewTheme, siteConfig.publishedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--rw-bg', activeTheme.backgroundColor);
    root.style.setProperty('--rw-surface', activeTheme.surfaceColor);
    root.style.setProperty('--rw-text', activeTheme.textColor);
    root.style.setProperty('--rw-primary', activeTheme.primaryColor);
    root.style.setProperty('--rw-secondary', activeTheme.secondaryColor);
    root.style.setProperty(
      '--rw-font-display',
      `'${activeTheme.displayFont}', Georgia, serif`
    );
    root.style.setProperty(
      '--rw-font-body',
      `'${activeTheme.bodyFont}', system-ui, sans-serif`
    );

    const isLight =
      activeTheme.backgroundColor.toLowerCase().startsWith('#f') ||
      activeTheme.backgroundColor.toLowerCase().startsWith('#e');
    root.classList.toggle('dark', !isLight);
    root.style.setProperty(
      '--rw-border',
      isLight ? 'rgba(17, 17, 21, 0.10)' : 'rgba(255, 255, 255, 0.09)'
    );
    root.style.setProperty(
      '--rw-text-muted',
      isLight ? '#52525B' : '#A1A1AA'
    );
  }, [activeTheme]);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.equipmentId === item.equipmentId);
      if (existing) {
        return prev.map((c) =>
          c.equipmentId === item.equipmentId
            ? {
                ...c,
                quantity: c.quantity + item.quantity,
                startDate: item.startDate || c.startDate,
                returnDate: item.returnDate || c.returnDate,
              }
            : c
        );
      }
      return [...prev, item];
    });
  }, []);

  const updateCartItem = useCallback((equipmentId: string, patch: Partial<CartItem>) => {
    setCart((prev) =>
      prev.map((c) => (c.equipmentId === equipmentId ? { ...c, ...patch } : c))
    );
  }, []);

  const removeFromCart = useCallback((equipmentId: string) => {
    setCart((prev) => prev.filter((c) => c.equipmentId !== equipmentId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      loading,
      error,
      categories,
      equipment,
      siteConfig,
      activeTheme,
      setPreviewTheme,
      availabilityBlocks,
      refreshPublicData,
      cart,
      addToCart,
      updateCartItem,
      removeFromCart,
      clearCart,
      adminToken,
      setAdminToken,
    }),
    [
      route,
      navigate,
      loading,
      error,
      categories,
      equipment,
      siteConfig,
      activeTheme,
      availabilityBlocks,
      refreshPublicData,
      cart,
      addToCart,
      updateCartItem,
      removeFromCart,
      clearCart,
      adminToken,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
