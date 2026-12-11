import { useSyncExternalStore } from "react";

import { safeLocalStorage } from "@/shared/lib/safe-storage";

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
    () => safeLocalStorage.getItem(key),
    unknownUntilHydrated
  );

export const remember = (key: string, value: string) => {
  safeLocalStorage.setItem(key, value);

  for (const listener of listeners) {
    listener();
  }
};
