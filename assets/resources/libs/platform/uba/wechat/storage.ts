import { getWx } from './wx-env';

export const DEVICE_ID_KEY = '__uba_device_id__';
export const OFFLINE_QUEUE_KEY = '__uba_offline_queue__';

export function storageGet(key: string): string | undefined {
  try {
    const v = getWx().getStorageSync(key);
    return typeof v === 'string' && v !== '' ? v : undefined;
  } catch {
    return undefined;
  }
}

export function storageSet(key: string, value: string): void {
  try {
    getWx().setStorageSync(key, value);
  } catch {
    // ignore storage quota errors
  }
}

export function storageRemove(key: string): void {
  try {
    getWx().removeStorageSync(key);
  } catch {
    // ignore
  }
}
