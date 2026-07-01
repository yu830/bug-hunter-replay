import type { Page } from 'playwright';

import type { RawCapturedEvent } from '../types/event.js';

export interface PageErrorCaptureOptions {
  nextEventId(): string;
  currentUrl(): string;
  timestamp?(): string;
  metadata?(): Record<string, unknown> | undefined;
}

export function attachPageErrorCapture(page: Page, events: RawCapturedEvent[], options: PageErrorCaptureOptions): void {
  page.on('pageerror', (error) => {
    events.push(
      createPageErrorEvent(error.message, {
        id: options.nextEventId(),
        url: options.currentUrl(),
        timestamp: options.timestamp?.() ?? new Date().toISOString(),
        metadata: options.metadata?.()
      })
    );
  });
}

export function createPageErrorEvent(
  message: string,
  options: { id: string; url: string; timestamp?: string; metadata?: Record<string, unknown> }
): RawCapturedEvent {
  return {
    id: options.id,
    type: 'page_error',
    message,
    url: options.url,
    timestamp: options.timestamp ?? new Date().toISOString(),
    ...(options.metadata && Object.keys(options.metadata).length > 0 ? { metadata: options.metadata } : {})
  };
}
