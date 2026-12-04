// Captures the deployment base URL at initial script evaluation so relative assets
// work cleanly on root hosting (localhost / custom domains) AND subpath hosting (GitHub Pages).

function detectAppBaseUrl(): string {
  if (typeof window === 'undefined') return '/';

  // 1. In production Vite builds with base: './', scripts live under <base>/assets/...
  try {
    const moduleUrl = import.meta.url;
    const assetsIdx = moduleUrl.indexOf('/assets/');
    if (assetsIdx !== -1) {
      return moduleUrl.slice(0, assetsIdx + 1);
    }
  } catch {
    // Fallback below
  }

  // 2. Check existing <script type="module" src="..."> in DOM
  if (typeof document !== 'undefined') {
    const scripts = Array.from(document.querySelectorAll('script[type="module"]'));
    for (const script of scripts) {
      const src = script.getAttribute('src') || '';
      if (src.includes('/assets/')) {
        try {
          const abs = new URL(src, window.location.href).href;
          return abs.slice(0, abs.indexOf('/assets/') + 1);
        } catch {
          // ignore
        }
      }
    }
  }

  return `${window.location.origin}/`;
}

const CAPTURED_BASE_URL = detectAppBaseUrl();

export function getAppBasePathname(): string {
  if (typeof window === 'undefined') return '/';
  try {
    const pathname = new URL(CAPTURED_BASE_URL, window.location.href).pathname;
    return pathname.endsWith('/') ? pathname : `${pathname}/`;
  } catch {
    return '/';
  }
}

export function isSubpathOrStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  const basePath = getAppBasePathname();
  if (basePath !== '/') return true;
  return window.location.hostname.endsWith('github.io');
}

/**
 * Resolves static asset URLs (e.g. /assets/aistudio/...) relative to the deployment base path
 * while leaving external URLs, data/blob URLs, and server upload routes intact.
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/api/')
  ) {
    return trimmed;
  }

  const basePath = getAppBasePathname();
  const cleanRelative = trimmed.replace(/^\/+/, '');
  return `${basePath}${cleanRelative}`;
}
