import { useEffect, useState } from 'react';
import {
  InAppMessageEventType,
  InboxEventType,
  Zixflow,
} from 'zixflow-reactnative';

/**
 * Shared log for the In-app messaging and Inbox demo screens. The listeners are
 * attached once, right after `Zixflow.initialize`, so lifecycle events are
 * captured even while the demo screens are not open.
 */
const MAX_LINES = 100;
let lines: string[] = [];
const subscribers = new Set<(next: string[]) => void>();
let subscriptions: { remove: () => void }[] = [];

export function addInAppLog(message: string): void {
  const stamp = new Date().toLocaleTimeString();
  lines = [...lines, `[${stamp}] ${message}`].slice(-MAX_LINES);
  console.log(`[ZixflowDemo] ${message}`);
  subscribers.forEach((notify) => notify(lines));
}

export function useInAppLog(): string[] {
  const [value, setValue] = useState(lines);
  useEffect(() => {
    subscribers.add(setValue);
    setValue(lines);
    return () => {
      subscribers.delete(setValue);
    };
  }, []);
  return value;
}

/** Subscribes to in-app lifecycle events and inbox events. Call after initialize. */
export function startInAppListeners(): void {
  subscriptions.forEach((subscription) => subscription.remove());

  const inApp = Zixflow.inAppMessaging.registerEventsListener((event) => {
    switch (event.eventType) {
      case InAppMessageEventType.messageShown:
        addInAppLog(`in-app shown: ${event.messageId}`);
        break;
      case InAppMessageEventType.messageDismissed:
        addInAppLog(`in-app dismissed: ${event.messageId}`);
        break;
      case InAppMessageEventType.errorWithMessage:
        addInAppLog(`in-app error: ${event.messageId}`);
        break;
      case InAppMessageEventType.messageActionTaken:
        addInAppLog(
          `in-app action: ${event.messageId} name="${event.actionName}" value="${event.actionValue}"`,
        );
        break;
    }
  });

  const inbox = Zixflow.inAppMessaging.registerInboxEventListener((event) => {
    const id = event.message.queueId;
    if (event.eventType === InboxEventType.messageActionTaken) {
      addInAppLog(
        `inbox action: ${id} name="${event.actionName}" value="${event.actionValue}"`,
      );
    } else {
      addInAppLog(`inbox ${event.eventType}: ${id}`);
    }
  });

  subscriptions = [inApp, inbox];
}
