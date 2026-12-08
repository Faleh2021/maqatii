import type { HistoryItem } from '../types/downloader';

const STORAGE_KEY = 'maqatie_download_history_v1';
const MAX_HISTORY_ITEMS = 8;

export function loadHistory(storage?: Storage): HistoryItem[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return [];

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.sourceUrl === 'string' &&
        (item.platform === 'tiktok' || item.platform === 'x')
    );
  } catch {
    return [];
  }
}

export function upsertHistoryItem(
  item: HistoryItem,
  storage?: Storage
): HistoryItem[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  const current = loadHistory(store);
  const filtered = current.filter(
    (entry) => entry.sourceUrl.toLowerCase() !== item.sourceUrl.toLowerCase()
  );
  const updated = [item, ...filtered].slice(0, MAX_HISTORY_ITEMS);

  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  return updated;
}

export function clearHistory(storage?: Storage): HistoryItem[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}

export function removeHistoryItem(
  id: string,
  storage?: Storage
): HistoryItem[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  const current = loadHistory(store);
  const updated = current.filter((item) => item.id !== id);
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }
  return updated;
}
