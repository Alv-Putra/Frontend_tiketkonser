import { getItem, setItem, removeItem, clearAll, StorageKeys } from '@/lib/storage';

describe('storage', () => {
  afterEach(() => {
    try {
      localStorage.clear();
    } catch {
      // window.localStorage was swapped for a test double
    }
    jest.restoreAllMocks();
  });

  it('exposes storage keys with the conserid prefix', () => {
    expect(StorageKeys.AUTH_USER).toBe('conserid.auth.user');
    expect(StorageKeys.AUTH_TOKEN).toBe('conserid.auth.token');
    expect(StorageKeys.THEME_LANDING).toBe('conserid.theme.landing');
  });

  it('returns null when no value is stored', () => {
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
  });

  it('stores and retrieves JSON values', () => {
    const value = { id: 1, name: 'Budi' };
    setItem(StorageKeys.AUTH_USER, value);
    expect(getItem(StorageKeys.AUTH_USER)).toEqual(value);
  });

  it('returns null when JSON is corrupt', () => {
    localStorage.setItem(StorageKeys.AUTH_USER, '{broken json');
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
  });

  it('returns null when the raw value is an empty string', () => {
    localStorage.setItem(StorageKeys.AUTH_USER, '');
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
  });

  it('removes a stored value', () => {
    setItem(StorageKeys.AUTH_USER, { id: 1 });
    removeItem(StorageKeys.AUTH_USER);
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
  });

  it('clearAll removes every conserid key', () => {
    setItem(StorageKeys.AUTH_USER, { id: 1 });
    setItem(StorageKeys.AUTH_TOKEN, []);
    localStorage.setItem('unrelated', 'keep');
    clearAll();
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
    expect(getItem(StorageKeys.AUTH_TOKEN)).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });

  it('scopes auth keys separately for /admin and /organizer routes', () => {
    window.history.replaceState(null, '', '/admin/approvals');
    setItem(StorageKeys.AUTH_TOKEN, 'admin-tok');
    expect(localStorage.getItem('conserid.auth.token.admin')).toBe('"admin-tok"');

    window.history.replaceState(null, '', '/organizer/concerts');
    setItem(StorageKeys.AUTH_TOKEN, 'org-tok');
    expect(localStorage.getItem('conserid.auth.token.organizer')).toBe('"org-tok"');
    expect(getItem(StorageKeys.AUTH_TOKEN)).toBe('org-tok');

    window.history.replaceState(null, '', '/admin');
    expect(getItem(StorageKeys.AUTH_TOKEN)).toBe('admin-tok');

    clearAll();
    expect(localStorage.getItem('conserid.auth.token.admin')).toBeNull();
    expect(localStorage.getItem('conserid.auth.token.organizer')).toBeNull();
    window.history.replaceState(null, '', '/');
  });

  it('handles setItem exceptions gracefully', () => {
    const realStorage = window.localStorage;
    window.localStorage = {
      length: 0,
      clear: () => {},
      key: () => null,
      getItem: () => null,
      setItem: () => {
        throw new Error('Quota exceeded');
      },
      removeItem: () => {},
    };
    expect(() => setItem(StorageKeys.AUTH_USER, { id: 1 })).not.toThrow();
    window.localStorage = realStorage;
  });

  it('handles getItem exceptions gracefully', () => {
    const realStorage = window.localStorage;
    window.localStorage = {
      length: 0,
      clear: () => {},
      key: () => null,
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(getItem(StorageKeys.AUTH_USER)).toBeNull();
    window.localStorage = realStorage;
  });

  it('handles removeItem exceptions gracefully', () => {
    const realStorage = window.localStorage;
    window.localStorage = {
      length: 0,
      clear: () => {},
      key: () => null,
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(() => removeItem(StorageKeys.AUTH_USER)).not.toThrow();
    window.localStorage = realStorage;
  });

  it('handles clearAll exceptions gracefully', () => {
    const realStorage = window.localStorage;
    window.localStorage = {
      length: 0,
      clear: () => {},
      key: () => null,
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(() => clearAll()).not.toThrow();
    window.localStorage = realStorage;
  });
});