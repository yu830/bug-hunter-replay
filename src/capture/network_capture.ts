import { performance } from 'node:perf_hooks';

import type { Page, Request } from 'playwright';

import type { NetworkEvent, RawCapturedEventType } from '../types/event.js';

interface TrackedRequest {
  event: NetworkEvent;
  startedAtMs: number;
}

export type NetworkIssueEventType = Extract<RawCapturedEventType, 'http_error' | 'request_failed'>;

export interface NetworkCaptureOptions {
  nextNetworkId(): string;
  pushEvent(type: NetworkIssueEventType, message: string, url: string, metadata?: Record<string, unknown>): void;
  actionContext(): Pick<NetworkEvent, 'stepId' | 'actionPath'>;
  timestamp?(): string;
  nowMs?(): number;
}

export function attachNetworkCapture(page: Page, options: NetworkCaptureOptions): NetworkEvent[] {
  const networkEvents: NetworkEvent[] = [];
  const requests = new Map<Request, TrackedRequest>();
  const timestamp = options.timestamp ?? (() => new Date().toISOString());
  const nowMs = options.nowMs ?? (() => performance.now());

  page.on('request', (request) => {
    requests.set(request, {
      event: {
        id: options.nextNetworkId(),
        requestUrl: request.url(),
        method: request.method(),
        resourceType: request.resourceType(),
        startedAt: timestamp(),
        ...options.actionContext()
      },
      startedAtMs: nowMs()
    });
  });

  page.on('response', (response) => {
    const request = response.request();
    const tracked = requests.get(request);
    if (!tracked) {
      return;
    }

    const endedAtMs = nowMs();
    tracked.event.status = response.status();
    tracked.event.statusText = response.statusText();
    tracked.event.endedAt = timestamp();
    tracked.event.durationMs = Math.round(endedAtMs - tracked.startedAtMs);
    networkEvents.push(tracked.event);
    requests.delete(request);

    if (isHttpErrorStatus(response.status())) {
      options.pushEvent('http_error', `${response.status()} ${response.statusText()}`, response.url(), {
        status: response.status(),
        statusText: response.statusText()
      });
    }
  });

  page.on('requestfailed', (request) => {
    const tracked = requests.get(request);
    const endedAtMs = nowMs();
    const event = tracked?.event ?? {
      id: options.nextNetworkId(),
      requestUrl: request.url(),
      method: request.method(),
      resourceType: request.resourceType(),
      startedAt: timestamp(),
      ...options.actionContext()
    };
    const failedText = request.failure()?.errorText ?? 'Request failed';

    event.failedText = failedText;
    event.endedAt = timestamp();
    event.durationMs = tracked ? Math.round(endedAtMs - tracked.startedAtMs) : 0;
    networkEvents.push(event);
    requests.delete(request);
    options.pushEvent('request_failed', failedText, request.url());
  });

  return networkEvents;
}

export function isHttpErrorStatus(status: number): boolean {
  return status >= 400;
}
