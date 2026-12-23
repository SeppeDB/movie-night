import { secureSessionStorage } from './secureSessionStorage.web';

const KEY = 'sb-project-auth-token';
const stored = new Map<string, string>();
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

const fakeLocalStorage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => {
    stored.set(key, value);
  },
  removeItem: (key: string) => {
    stored.delete(key);
  },
};

/** Replaces the global `window` for one test. */
function setWindow(value: unknown): void {
  Object.defineProperty(globalThis, 'window', { value, configurable: true, writable: true });
}

beforeEach(() => {
  stored.clear();
  setWindow({ localStorage: fakeLocalStorage });
});

afterAll(() => {
  if (originalWindow !== undefined) Object.defineProperty(globalThis, 'window', originalWindow);
});

describe('secureSessionStorage in the browser (Story_011, ADR008)', () => {
  it('returns null when nothing is stored', async () => {
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps a login in the browser storage and reads it back', async () => {
    const session = JSON.stringify({ access_token: 'x'.repeat(5000), name: 'Zoë 映画' });
    await secureSessionStorage.setItem(KEY, session);

    expect(stored.get(KEY)).toBe(session);
    expect(await secureSessionStorage.getItem(KEY)).toBe(session);
  });

  it('removes only the requested login', async () => {
    await secureSessionStorage.setItem(KEY, 'login');
    await secureSessionStorage.setItem('other', 'kept');
    await secureSessionStorage.removeItem(KEY);

    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
    expect(stored.get('other')).toBe('kept');
  });

  it('does nothing when there is no browser window, as during the web export', async () => {
    setWindow(undefined);

    await expect(secureSessionStorage.setItem(KEY, 'login')).resolves.toBeUndefined();
    await expect(secureSessionStorage.removeItem(KEY)).resolves.toBeUndefined();
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
    expect(stored.size).toBe(0);
  });

  it('reads as not stored when the browser blocks storage', async () => {
    setWindow({
      get localStorage(): never {
        throw new Error('SecurityError');
      },
    });

    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('reports a login that cannot be stored, e.g. because storage is full (code review R-22)', async () => {
    setWindow({
      localStorage: {
        ...fakeLocalStorage,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    });

    await expect(secureSessionStorage.setItem(KEY, 'login')).rejects.toThrow('QuotaExceededError');
  });
});
