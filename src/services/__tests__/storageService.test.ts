import { storageDB, subscribeStorage, getStorageSnapshot, persistFestivals, persistUsers } from '@/services/storageService';

describe('storageService', () => {
  beforeEach(() => {
    localStorage.clear();
    storageDB.festivals = null;
    storageDB.users = null;
  });

  it('persists festivals and updates the in-memory db', () => {
    const festivals = [{ id: 'f1' }];
    persistFestivals(festivals);
    expect(storageDB.festivals).toBe(festivals);
    expect(localStorage.getItem('conserid.festivals')).toBe(JSON.stringify(festivals));
  });

  it('persists users and updates the in-memory db', () => {
    const users = [{ id: 'u1' }];
    persistUsers(users);
    expect(storageDB.users).toBe(users);
    expect(localStorage.getItem('conserid.users')).toBe(JSON.stringify(users));
  });

  it('subscribes a listener, notifies on persist and unsubscribes', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeStorage(listener);
    persistFestivals([{ id: 'f1' }]);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    persistUsers([{ id: 'u1' }]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('returns fallback festivals from getStorageSnapshot', () => {
    const snapshot = getStorageSnapshot();
    expect(snapshot.festivals).toEqual([]);
  });

  it('returns persisted festivals from getStorageSnapshot', () => {
    persistFestivals([{ id: 'f1' }]);
    expect(getStorageSnapshot().festivals).toEqual([{ id: 'f1' }]);
  });
});