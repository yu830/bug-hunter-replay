import { describe, expect, test } from 'vitest';

import { evaluateUrlForExploration } from '../src/crawler/url_filter.js';
import { isSameOrigin } from '../src/crawler/same_origin.js';

describe('URL filter', () => {
  const startUrl = 'https://example.com/app/index.html';

  test('resolves same-origin HTTP URLs', () => {
    expect(evaluateUrlForExploration('/settings', { startUrl })).toMatchObject({
      allowed: true,
      url: 'https://example.com/settings'
    });
  });

  test('skips cross-origin URLs by default', () => {
    expect(evaluateUrlForExploration('https://example.org/offsite', { startUrl })).toMatchObject({
      allowed: false,
      reason: 'Cross-origin URL skipped'
    });
  });

  test.each(['mailto:test@example.com', 'tel:+15555555555', 'javascript:alert(1)', 'data:text/plain,hello', 'blob:https://example.com/id'])(
    'skips non-HTTP(S) URL %s',
    (url) => {
      expect(evaluateUrlForExploration(url, { startUrl, sameOriginOnly: false })).toMatchObject({
        allowed: false,
        reason: 'Non-HTTP(S) URL skipped'
      });
    }
  );

  test.each(['#section', 'https://example.com/app/index.html#section'])('skips hash-only navigation %s', (url) => {
    expect(evaluateUrlForExploration(url, { startUrl, currentUrl: startUrl })).toMatchObject({
      allowed: false,
      reason: 'Hash-only URL skipped'
    });
  });

  test('same-origin comparison includes protocol, host, and port', () => {
    expect(isSameOrigin('https://example.com/path', 'https://example.com/app')).toBe(true);
    expect(isSameOrigin('http://example.com/path', 'https://example.com/app')).toBe(false);
    expect(isSameOrigin('https://example.com:8443/path', 'https://example.com/app')).toBe(false);
  });
});
