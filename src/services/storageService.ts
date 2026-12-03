import { StorageKeys, getItem, setItem } from '@/lib/storage';

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeStorage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStorageSnapshot() {
  return {
    festivals:
      storageDB.festivals && storageDB.festivals.length
        ? storageDB.festivals
        : [],
  };
}

export const storageDB = {
  festivals: getItem(StorageKeys.FESTIVALS),
  users: getItem(StorageKeys.USERS),
};

export function persistFestivals(festivals) {
  storageDB.festivals = festivals;
  setItem(StorageKeys.FESTIVALS, festivals);
  notify();
}

export function persistUsers(users) {
  storageDB.users = users;
  setItem(StorageKeys.USERS, users);
  notify();
}