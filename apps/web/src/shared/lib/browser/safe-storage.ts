import { Option } from "effect";

export interface SafeStorageArea {
  readItem: (key: string) => Option.Option<string | null>;
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

const safeRead = Option.liftThrowable((storage: Storage, key: string) =>
  storage.getItem(key)
);

const safeWrite = Option.liftThrowable(
  (storage: Storage, key: string, value: string) => {
    storage.setItem(key, value);
  }
);

const safeRemove = Option.liftThrowable((storage: Storage, key: string) => {
  storage.removeItem(key);
});

export const createSafeStorage = (
  getStorage: () => Storage
): SafeStorageArea => {
  const readItem = (key: string): Option.Option<string | null> =>
    Option.flatMap(Option.liftThrowable(getStorage)(), (storage) =>
      safeRead(storage, key)
    );

  return {
    getItem: (key) => Option.getOrElse(readItem(key), () => null),
    readItem,
    removeItem: (key) => {
      Option.flatMap(Option.liftThrowable(getStorage)(), (storage) =>
        safeRemove(storage, key)
      );
    },
    setItem: (key, value) => {
      Option.flatMap(Option.liftThrowable(getStorage)(), (storage) =>
        safeWrite(storage, key, value)
      );
    },
  };
};

export const safeLocalStorage = createSafeStorage(() => localStorage);
export const safeSessionStorage = createSafeStorage(() => sessionStorage);
