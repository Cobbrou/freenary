import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const unknownUntilHydrated = () => null;

export const useRemembered = (key: string): string | null =>
  useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    unknownUntilHydrated
  );

export const remember = (key: string, value: string) => {
  localStorage.setItem(key, value);

  for (const listener of listeners) {
    listener();
  }
};
