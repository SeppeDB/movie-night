import { CHUNK_SIZE, secureSessionStorage, splitIntoChunks } from './secureSessionStorage';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

const KEY = 'sb-project-auth-token';

/** Builds a session-like JSON string of roughly the given length. */
function sessionOfLength(length: number): string {
  return JSON.stringify({ access_token: 'x'.repeat(length), refresh_token: 'r' });
}

/** All keys currently stored for the test key. */
function storedKeys(): string[] {
  return [...mockStore.keys()].filter((k) => k.startsWith(KEY)).sort();
}

beforeEach(() => {
  mockStore.clear();
});

describe('secureSessionStorage (Story_002, ADR002)', () => {
  it('returns null when nothing is stored', async () => {
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('stores and reads back a small value in one chunk', async () => {
    await secureSessionStorage.setItem(KEY, '{"a":1}');

    expect(await secureSessionStorage.getItem(KEY)).toBe('{"a":1}');
    expect(mockStore.get(`${KEY}.count`)).toBe('1');
  });

  it('splits a large session over several chunks that each fit the size limit', async () => {
    const session = sessionOfLength(5000);
    await secureSessionStorage.setItem(KEY, session);

    const count = Number(mockStore.get(`${KEY}.count`));
    expect(count).toBeGreaterThan(1);
    for (let i = 0; i < count; i += 1) {
      expect(mockStore.get(`${KEY}.${i}`)!.length).toBeLessThanOrEqual(CHUNK_SIZE);
    }
    expect(await secureSessionStorage.getItem(KEY)).toBe(session);
  });

  it('keeps non-Latin and accented names intact and within the byte limit', async () => {
    const session = JSON.stringify({ name: 'Zoë 映画の夜 Łukasz', pad: 'é'.repeat(3000) });
    await secureSessionStorage.setItem(KEY, session);

    const count = Number(mockStore.get(`${KEY}.count`));
    for (let i = 0; i < count; i += 1) {
      const chunk = mockStore.get(`${KEY}.${i}`)!;
      expect(new TextEncoder().encode(chunk).length).toBeLessThanOrEqual(2048);
    }
    expect(await secureSessionStorage.getItem(KEY)).toBe(session);
  });

  it('removes leftover chunks when a shorter value replaces a longer one', async () => {
    await secureSessionStorage.setItem(KEY, sessionOfLength(6000));
    await secureSessionStorage.setItem(KEY, '{"short":true}');

    expect(storedKeys()).toEqual([`${KEY}.0`, `${KEY}.count`]);
    expect(await secureSessionStorage.getItem(KEY)).toBe('{"short":true}');
  });

  it('removes every chunk and the count on removeItem', async () => {
    await secureSessionStorage.setItem(KEY, sessionOfLength(5000));
    await secureSessionStorage.removeItem(KEY);

    expect(storedKeys()).toEqual([]);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('treats a value with a missing chunk as not stored', async () => {
    await secureSessionStorage.setItem(KEY, sessionOfLength(5000));
    mockStore.delete(`${KEY}.1`);

    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('reads as not stored when secure storage fails (code review R-06)', async () => {
    const SecureStore = jest.requireMock('expo-secure-store');
    SecureStore.getItemAsync.mockRejectedValueOnce(new Error('Keystore unavailable'));

    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('reads as not stored when the stored value is corrupted (code review R-06)', async () => {
    mockStore.set(`${KEY}.count`, '1');
    mockStore.set(`${KEY}.0`, '%E0%A4%A');

    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('produces one empty chunk for an empty value', () => {
    expect(splitIntoChunks('')).toEqual(['']);
  });
});
