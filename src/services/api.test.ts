import { createClient } from '@supabase/supabase-js';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));
jest.mock('./secureSessionStorage', () => ({ secureSessionStorage: {} }));

describe('Supabase client', () => {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.test';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'fake-key';
    // `require`, because the file reads these values as soon as it is loaded
    require('./api');
  });

  it('gives up on every request after 15 seconds, and does not repeat it (R-70, D-12)', () => {
    jest.useFakeTimers();
    const send = jest.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));
    const options = jest.mocked(createClient).mock.calls[0][2];
    options?.global?.fetch?.('https://example.test/auth/v1/user', { method: 'GET' });
    const request = send.mock.calls[0][1];

    expect(request).toMatchObject({ method: 'GET', signal: { aborted: false } });
    jest.advanceTimersByTime(15_000);
    expect(request?.signal?.aborted).toBe(true);
    expect(options).toMatchObject({ db: { retry: false } });
    jest.useRealTimers();
  });

  it("stores the login under Supabase's own name, so an update of the app logs nobody out", () => {
    expect(jest.mocked(createClient).mock.calls[0][2]).toMatchObject({ auth: { storageKey: 'sb-example-auth-token' } });
  });
});
