import type { Page } from 'playwright';

import { attachConsoleCapture } from '../capture/console_capture.js';
import { attachNetworkCapture } from '../capture/network_capture.js';
import { attachPageErrorCapture } from '../capture/page_error.js';
import type { NetworkEvent, RawCapturedEvent, RawCapturedEventType } from '../types/event.js';

export interface RecorderActionContext {
  stepId: string;
  actionPath: string[];
}

export interface BrowserRecorder {
  events: RawCapturedEvent[];
  networkEvents: NetworkEvent[];
  setActionContext(context: RecorderActionContext | undefined): void;
}

export function attachBrowserRecorder(page: Page): BrowserRecorder {
  const events: RawCapturedEvent[] = [];
  let eventCounter = 0;
  let networkCounter = 0;
  let actionContext: RecorderActionContext | undefined;

  function nextEventId(): string {
    eventCounter += 1;
    return `event-${eventCounter}`;
  }

  function nextNetworkId(): string {
    networkCounter += 1;
    return `network-${networkCounter}`;
  }

  function pushEvent(type: RawCapturedEventType, message: string, url: string, metadata?: Record<string, unknown>): void {
    events.push({
      id: nextEventId(),
      type,
      message,
      url,
      timestamp: new Date().toISOString(),
      ...mergedMetadata(metadata)
    });
  }

  function mergedMetadata(metadata?: Record<string, unknown>): { metadata?: Record<string, unknown> } {
    const contextMetadata = actionContext
      ? {
          stepId: actionContext.stepId,
          actionPath: actionContext.actionPath
        }
      : {};
    const merged = { ...metadata, ...contextMetadata };

    return Object.keys(merged).length > 0 ? { metadata: merged } : {};
  }

  function networkActionContext(): Pick<NetworkEvent, 'stepId' | 'actionPath'> {
    return actionContext
      ? {
          stepId: actionContext.stepId,
          actionPath: actionContext.actionPath
        }
      : {};
  }

  attachConsoleCapture(page, events, {
    nextEventId,
    currentUrl: () => page.url(),
    metadata: () => mergedMetadata().metadata
  });

  attachPageErrorCapture(page, events, {
    nextEventId,
    currentUrl: () => page.url(),
    metadata: () => mergedMetadata().metadata
  });

  const networkEvents = attachNetworkCapture(page, {
    nextNetworkId,
    pushEvent,
    actionContext: networkActionContext
  });

  return {
    events,
    networkEvents,
    setActionContext(context: RecorderActionContext | undefined): void {
      actionContext = context;
    }
  };
}

export function createNavigationErrorEvent(message: string, url: string): RawCapturedEvent {
  return {
    id: 'event-navigation-error',
    type: 'navigation_error',
    message,
    url,
    timestamp: new Date().toISOString()
  };
}
