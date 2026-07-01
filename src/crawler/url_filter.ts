import { isHttpUrl, isSameOrigin } from './same_origin.js';

export interface UrlFilterOptions {
  startUrl: string;
  currentUrl?: string;
  sameOriginOnly?: boolean;
}

export interface UrlFilterDecision {
  allowed: boolean;
  url?: string;
  reason?: string;
}

export function evaluateUrlForExploration(rawUrl: string | undefined, options: UrlFilterOptions): UrlFilterDecision {
  const candidate = rawUrl?.trim();

  if (!candidate) {
    return blocked('Empty URL skipped');
  }

  const baseUrl = options.currentUrl ?? options.startUrl;
  let resolvedUrl: URL;

  try {
    resolvedUrl = new URL(candidate, baseUrl);
  } catch {
    return blocked('Invalid URL skipped');
  }

  if (!isHttpUrl(resolvedUrl)) {
    return blocked('Non-HTTP(S) URL skipped');
  }

  if (isHashOnlyNavigation(candidate, resolvedUrl, baseUrl)) {
    return blocked('Hash-only URL skipped');
  }

  if ((options.sameOriginOnly ?? true) && !isSameOrigin(resolvedUrl.href, options.startUrl)) {
    return blocked('Cross-origin URL skipped');
  }

  return {
    allowed: true,
    url: resolvedUrl.href
  };
}

function isHashOnlyNavigation(rawUrl: string, resolvedUrl: URL, baseUrl: string): boolean {
  if (rawUrl.startsWith('#')) {
    return true;
  }

  if (!resolvedUrl.hash) {
    return false;
  }

  const resolvedWithoutHash = withoutHash(resolvedUrl);
  const baseWithoutHash = withoutHash(new URL(baseUrl));

  return resolvedWithoutHash === baseWithoutHash;
}

function withoutHash(url: URL): string {
  const copy = new URL(url.href);
  copy.hash = '';
  return copy.href;
}

function blocked(reason: string): UrlFilterDecision {
  return {
    allowed: false,
    reason
  };
}
