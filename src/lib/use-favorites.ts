'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'jiaodian-favorites';
const FAVORITES_EVENT = 'jiaodian-favorites-change';

interface FavoriteSnapshot {
  ids: number[];
  available: boolean;
}

const SERVER_SNAPSHOT: FavoriteSnapshot = { ids: [], available: true };
let snapshot: FavoriteSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function readSnapshot(): FavoriteSnapshot {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    const ids = Array.isArray(parsed) ? parsed.filter((id): id is number => Number.isInteger(id)) : [];
    return { ids, available: true };
  } catch {
    return { ids: [], available: false };
  }
}

function getSnapshot(): FavoriteSnapshot {
  if (typeof window !== 'undefined' && snapshot === SERVER_SNAPSHOT) snapshot = readSnapshot();
  return snapshot;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window === 'undefined') return () => listeners.delete(listener);
  const onStorage = () => {
    snapshot = readSnapshot();
    notify();
  };
  const onLocalChange = () => onStorage();
  window.addEventListener('storage', onStorage);
  window.addEventListener(FAVORITES_EVENT, onLocalChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(FAVORITES_EVENT, onLocalChange);
  };
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

export function useFavorites() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const isFavorited = (id: number) => state.ids.includes(id);

  const toggleFavorite = (id: number) => {
    const ids = state.ids.includes(id)
      ? state.ids.filter((favoriteId) => favoriteId !== id)
      : [...state.ids, id];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      snapshot = { ids, available: true };
    } catch {
      snapshot = { ...snapshot, available: false };
    }
    notify();
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(FAVORITES_EVENT));
  };

  return { favorites: state.ids, storageAvailable: state.available, isFavorited, toggleFavorite };
}
