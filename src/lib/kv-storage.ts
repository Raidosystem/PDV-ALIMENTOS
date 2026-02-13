export const KV_STORAGE_EVENT = 'kv-storage-update';

type KVStorageEventDetail = {
  key: string;
  rawValue: string | null;
};

function parseStoredValue<T>(rawValue: string | null, fallbackValue: T): T {
  if (rawValue === null) {
    return fallbackValue;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch (error) {
    console.warn('Failed to parse localStorage value', error);
    return fallbackValue;
  }
}

export function readKVValue<T>(key: string, fallbackValue: T): T {
  if (typeof window === 'undefined') {
    return fallbackValue;
  }

  return parseStoredValue(window.localStorage.getItem(key), fallbackValue);
}

export function writeKVValue<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    return;
  }

  const rawValue = JSON.stringify(value);
  window.localStorage.setItem(key, rawValue);
  window.dispatchEvent(
    new CustomEvent<KVStorageEventDetail>(KV_STORAGE_EVENT, {
      detail: { key, rawValue },
    }),
  );
}

export function removeKVValue(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(key);
  window.dispatchEvent(
    new CustomEvent<KVStorageEventDetail>(KV_STORAGE_EVENT, {
      detail: { key, rawValue: null },
    }),
  );
}

export function parseKVStorageEventValue<T>(
  rawValue: string | null,
  fallbackValue: T,
): T {
  return parseStoredValue(rawValue, fallbackValue);
}
