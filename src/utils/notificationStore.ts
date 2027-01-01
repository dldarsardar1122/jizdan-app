import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'jizdan.notificationState.v1';
const MAX_STORED_IDS = 300;

export interface NotificationState {
  readIds: string[];
  dismissedIds: string[];
  browserEnabled: boolean;
  browserSentIds: string[];
}

function emptyState(): NotificationState {
  return {
    readIds: [],
    dismissedIds: [],
    browserEnabled: false,
    browserSentIds: [],
  };
}

function sanitizeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is string => typeof id === 'string').slice(-MAX_STORED_IDS);
}

function readState(): NotificationState {
  if (typeof localStorage === 'undefined') return emptyState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<NotificationState>;
    return {
      readIds: sanitizeIds(parsed.readIds),
      dismissedIds: sanitizeIds(parsed.dismissedIds),
      browserEnabled: parsed.browserEnabled === true,
      browserSentIds: sanitizeIds(parsed.browserSentIds),
    };
  } catch {
    return emptyState();
  }
}

let state: NotificationState = readState();
const listeners = new Set<() => void>();

function emit(next: NotificationState) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or a full quota should not break the in-app panel.
  }
  listeners.forEach((listener) => listener());
}

function update(patch: Partial<NotificationState>) {
  emit({ ...state, ...patch });
}

export function getNotificationState(): NotificationState {
  return state;
}

export function subscribeNotificationState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useNotificationState(): NotificationState {
  return useSyncExternalStore(subscribeNotificationState, getNotificationState, getNotificationState);
}

export function markAlertsRead(ids: string[]) {
  if (ids.length === 0) return;
  const merged = sanitizeIds([...state.readIds, ...ids]);
  update({ readIds: merged });
}

export function dismissAlerts(ids: string[]) {
  if (ids.length === 0) return;
  update({ dismissedIds: sanitizeIds([...state.dismissedIds, ...ids]) });
}

export function setBrowserNotificationsEnabled(enabled: boolean) {
  update({ browserEnabled: enabled });
}

export type BrowserPermissionResult = 'granted' | 'denied' | 'unsupported';

export async function requestBrowserNotificationPermission(): Promise<BrowserPermissionResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const result = await Notification.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export function dispatchBrowserNotifications(
  items: Array<{ id: string; title: string; body: string }>
) {
  if (!state.browserEnabled) return;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const alreadySent = new Set(state.browserSentIds);
  const pending = items.filter((item) => !alreadySent.has(item.id));
  if (pending.length === 0) return;

  try {
    for (const item of pending.slice(0, 3)) {
      new Notification(item.title, {
        body: item.body,
        tag: item.id,
        icon: '/pwa-192x192.png',
      });
    }
  } catch {
    return;
  }

  update({
    browserSentIds: sanitizeIds([...state.browserSentIds, ...pending.map((item) => item.id)]),
  });
}
