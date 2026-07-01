import { describe, expect, test } from 'vitest';

import { createConsoleErrorEvent, isConsoleError } from '../src/capture/console_capture.js';
import { isHttpErrorStatus } from '../src/capture/network_capture.js';
import { createPageErrorEvent } from '../src/capture/page_error.js';

describe('Phase 3 capture helpers', () => {
  test('creates console error evidence events with action metadata', () => {
    const event = createConsoleErrorEvent('Cannot read properties of undefined', {
      id: 'event-1',
      url: 'https://example.com/dashboard',
      timestamp: '2026-07-01T00:00:00.000Z',
      metadata: {
        stepId: 'action-1',
        actionPath: ['Open dashboard']
      }
    });

    expect(isConsoleError({ type: () => 'error' })).toBe(true);
    expect(isConsoleError({ type: () => 'warning' })).toBe(false);
    expect(event).toMatchObject({
      id: 'event-1',
      type: 'console_error',
      message: 'Cannot read properties of undefined',
      url: 'https://example.com/dashboard',
      metadata: {
        stepId: 'action-1',
        actionPath: ['Open dashboard']
      }
    });
  });

  test('creates page error evidence events', () => {
    expect(
      createPageErrorEvent('demo page error', {
        id: 'event-2',
        url: 'https://example.com/page-error',
        timestamp: '2026-07-01T00:00:01.000Z'
      })
    ).toMatchObject({
      id: 'event-2',
      type: 'page_error',
      message: 'demo page error',
      url: 'https://example.com/page-error'
    });
  });

  test('classifies HTTP error status codes for network capture', () => {
    expect(isHttpErrorStatus(399)).toBe(false);
    expect(isHttpErrorStatus(400)).toBe(true);
    expect(isHttpErrorStatus(500)).toBe(true);
  });
});
