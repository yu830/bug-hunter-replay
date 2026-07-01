import type { ConsoleMessage, Page } from 'playwright';

import type { RawCapturedEvent } from '../types/event.js';

export interface ConsoleCaptureOptions {
  nextEventId(): string;
  currentUrl(): string;
  timestamp?(): string;
  metadata?(): Record<string, unknown> | undefined;
}

export function attachConsoleCapture(page: Page, events: RawCapturedEvent[], options: ConsoleCaptureOptions): void {
  page.on('console', (message: ConsoleMessage) => {
    if (!isConsoleError(message)) {
      return;
    }

    events.push(
      createConsoleErrorEvent(message.text(), {
        id: options.nextEventId(),
        url: options.currentUrl(),
        timestamp: options.timestamp?.() ?? new Date().toISOString(),
        metadata: options.metadata?.()
      })
    );
  });
}

export function createConsoleErrorEvent(
  message: string,
  options: { id: string; url: string; timestamp?: string; metadata?: Record<string, unknown> }
): RawCapturedEvent {
  return {
    id: options.id,
    type: 'console_error',
    message,
    url: options.url,
    timestamp: options.timestamp ?? new Date().toISOString(),
    ...(options.metadata && Object.keys(options.metadata).length > 0 ? { metadata: options.metadata } : {})
  };
}

export function isConsoleError(message: { type(): string }): boolean {
  return message.type() === 'error';
}
