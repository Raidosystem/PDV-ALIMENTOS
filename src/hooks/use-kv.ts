import { useCallback, useEffect, useRef, useState } from 'react';

import {
  KV_STORAGE_EVENT,
  parseKVStorageEventValue,
  readKVValue,
  writeKVValue,
} from '@/lib/kv-storage';

type SetValueAction<T> = T | ((currentValue: T) => T);

type KVStorageEventDetail = {
  key: string;
  rawValue: string | null;
};

export function useKV<T>(key: string, initialValue: T): [T, (value: SetValueAction<T>) => void] {
  const initialValueRef = useRef(initialValue);
  const [value, setValue] = useState<T>(() => readKVValue(key, initialValue));
  initialValueRef.current = initialValue;

  useEffect(() => {
    setValue(readKVValue(key, initialValueRef.current));
  }, [key]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || event.key !== key) {
        return;
      }

      setValue(parseKVStorageEventValue(event.newValue, initialValueRef.current));
    };

    const handleCustomStorageEvent = (event: Event) => {
      const customEvent = event as CustomEvent<KVStorageEventDetail>;
      if (customEvent.detail.key !== key) {
        return;
      }

      setValue(parseKVStorageEventValue(customEvent.detail.rawValue, initialValueRef.current));
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(KV_STORAGE_EVENT, handleCustomStorageEvent as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(KV_STORAGE_EVENT, handleCustomStorageEvent as EventListener);
    };
  }, [key]);

  const setPersistedValue = useCallback(
    (nextValueOrUpdater: SetValueAction<T>) => {
      setValue((currentValue) => {
        const nextValue =
          typeof nextValueOrUpdater === 'function'
            ? (nextValueOrUpdater as (value: T) => T)(currentValue)
            : nextValueOrUpdater;

        writeKVValue(key, nextValue);
        return nextValue;
      });
    },
    [key],
  );

  return [value, setPersistedValue];
}
