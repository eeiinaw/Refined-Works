import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_CATEGORIES, INITIAL_EQUIPMENT, INITIAL_SITE_CONFIG } from '../data/seedCatalog';
import type {
  AvailabilityBlockRecord,
  CartItem,
  CategoryRecord,
  EquipmentRecord,
  PendingPaymentCheckout,
  PublicBootstrapPayload,
  SiteConfigRecord,
  WebsiteThemeSettings,
} from '../types/index';
import { getAppBasePathname, isSubpathOrStaticHost } from '../utils/assetUrl';

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  loading: boolean;
  error: string | null;
  isStaticHosting: boolean;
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
  pendingPayment: PendingPaymentCheckout | null;
  setPendingPayment: (checkout: PendingPaymentCheckout | null) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const PENDING_PAYMENT_KEY = 'rw_pending_payment_v1';

function normalizeRoute(rawPath: string): string {
  if (!rawPath || rawPath === '') return '/';
  const withoutOrigin = rawPath.startsWith('#') ? rawPath.slice(1) : rawPath;
  const pathPart = withoutOrigin.split('?')[0] || '/';
  const ensured = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return ensured.length > 1 && ensured.endsWith('/') ? ensured.slice(0, -1) : ensured;
}

function readCurrentRoute(): string {
  if (typeof window === 'undefined') return '/';
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    return normalizeRoute(window.location.hash);
  }
  const basePath = getAppBasePathname();
  let pathname = window.location.pathname || '/';
  if (basePath !== '/' && pathname.startsWith(basePath.slice(0, -1))) {
    pathname = pathname.slice(basePath.slice(0, -1).length) || '/';
  }
  return normalizeRoute(pathname);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => readCurrentRoute());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isStaticHosting, setIsStaticHosting] = useState<boolean>(false);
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
  const [pendingPayment, setPendingPaymentState] = useState<PendingPaymentCheckout | null>(() => {
    try {
      const saved = window.sessionStorage.getItem(PENDING_PAYMENT_KEY);
      if (!saved) return null;
      return JSON.parse(saved) as PendingPaymentCheckout;
    } catch {
      return null;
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

  const setPendingPayment = useCallback((checkout: PendingPaymentCheckout | null) => {
    setPendingPaymentState(checkout);
    try {
      if (checkout) {
        window.sessionStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify(checkout));
      } else {
        window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const next = normalizeRoute(to);
      const useHashRouting =
        isStaticHosting ||
        isSubpathOrStaticHost() ||
        window.location.hash.startsWith('#/');

      if (useHashRouting) {
        const targetHash = `#${next}`;
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      } else if (next !== readCurrentRoute()) {
        window.history.pushState({}, '', next);
      }
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isStaticHosting]
  );

  useEffect(() => {
    const syncRoute = () => setRoute(readCurrentRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const hasLoadedRef = useRef(false);

  const refreshPublicData = useCallback(async () => {
    try {
      if (!hasLoadedRef.current) {
        setLoading(true);
      }
      setError(null);
      if (isSubpathOrStaticHost()) {
        throw new Error('STATIC_HOST');
      }
      const res = await fetch('/api/bootstrap');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('STATIC_FALLBACK');
      }
      const data = (await res.json()) as PublicBootstrapPayload;
      setCategories(data.categories);
      setEquipment(data.equipment);
      setSiteConfig(data.siteConfig);
      setAvailabilityBlocks(data.availabilityBlocks);
      setIsStaticHosting(false);
      hasLoadedRef.current = true;
    } catch {
      // Graceful fallback for static hosts (e.g. GitHub Pages) without a Node backend
      setCategories(INITIAL_CATEGORIES);
      setEquipment(INITIAL_EQUIPMENT.filter((e) => e.published && !e.archived));
      setSiteConfig(INITIAL_SITE_CONFIG);
      setAvailabilityBlocks([]);
      setIsStaticHosting(true);
      setError(null);
      hasLoadedRef.current = true;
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
      isStaticHosting,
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
      pendingPayment,
      setPendingPayment,
      adminToken,
      setAdminToken,
    }),
    [
      route,
      navigate,
      loading,
      error,
      isStaticHosting,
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
      pendingPayment,
      setPendingPayment,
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
