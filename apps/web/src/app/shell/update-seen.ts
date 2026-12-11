import { isNewer, parseVersion } from "@freenary/api/lib/version";
import { Option } from "effect";
import { useEffect, useSyncExternalStore } from "react";

import { safeLocalStorage } from "@/shared/lib/safe-storage";

const STORAGE_KEY = "freenary.update.seen";

const listeners = new Set<() => void>();

const session: { seen: string | null } = { seen: null };

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const UNREADABLE = undefined;

const readSeen = (): string | null | undefined =>
  Option.match(safeLocalStorage.readItem(STORAGE_KEY), {
    onNone: () => UNREADABLE,
    onSome: (stored) => stored ?? session.seen,
  });

export const useSeenVersion = (): string | null | undefined =>
  useSyncExternalStore(subscribe, readSeen, () => UNREADABLE);

export const markVersionSeen = (version: string) => {
  session.seen = version;
  safeLocalStorage.setItem(STORAGE_KEY, version);

  for (const listener of listeners) {
    listener();
  }
};

export const isFirstVisit = (
  current: string | null,
  seen: string | null | undefined
): current is string =>
  current !== null &&
  Option.isSome(parseVersion(current)) &&
  (seen === null || (seen !== undefined && Option.isNone(parseVersion(seen))));

export const isUpdatedNoticeShown = (
  current: string | null,
  seen: string | null | undefined
): current is string => {
  if (current === null || seen === null || seen === undefined) {
    return false;
  }

  const running = parseVersion(current);
  const previous = parseVersion(seen);

  return (
    Option.isSome(running) &&
    Option.isSome(previous) &&
    running.value.prerelease === undefined &&
    isNewer(running.value, previous.value)
  );
};

export const useUpdatedVersion = (current: string | null): string | null => {
  const seen = useSeenVersion();
  const firstVisit = isFirstVisit(current, seen);

  useEffect(() => {
    if (firstVisit && current !== null) {
      markVersionSeen(current);
    }
  }, [current, firstVisit]);

  return isUpdatedNoticeShown(current, seen) ? current : null;
};
