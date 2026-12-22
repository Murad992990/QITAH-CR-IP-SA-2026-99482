export const DEFAULT_SHARED_APP_URL =
  'https://remix-remix-remix-qitah-parts-compass-8459.ai.studio';

/**
 * Resolves the canonical public URL for sharing, PWA store packaging, and deep links.
 * Rewrites workspace-locked `ais-dev-*` preview hosts and localhost to the official
 * published `.ai.studio` URL so external users and app stores always receive the live domain.
 */
export function getPublicAppUrl(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_SHARED_APP_URL;
  }

  try {
    const { hostname, origin } = window.location;
    if (hostname.startsWith('ais-dev-') || hostname === 'localhost' || hostname === '127.0.0.1') {
      return DEFAULT_SHARED_APP_URL;
    }
    return origin;
  } catch {
    return DEFAULT_SHARED_APP_URL;
  }
}

/**
 * Normalizes URLs if a Google redirect wrapper (`google.com/url?q=...`) or
 * private `ais-dev-` host is encountered.
 */
export function unwrapRedirectUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      (parsed.hostname === 'www.google.com' || parsed.hostname === 'google.com') &&
      parsed.pathname === '/url'
    ) {
      const target = parsed.searchParams.get('q') || parsed.searchParams.get('url');
      if (target) {
        return unwrapRedirectUrl(target);
      }
    }
    if (parsed.hostname.startsWith('ais-dev-')) {
      parsed.hostname = parsed.hostname.replace(/^ais-dev-/, 'ais-pre-');
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
