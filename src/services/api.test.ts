import { createClient } from '@supabase/supabase-js';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));
jest.mock('./secureSessionStorage', () => ({ secureSessionStorage: {} }));

describe('Supabase client', () => {
  it('gives up on a database request after 15 seconds (R-70)', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.test';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'fake-key';
    // `require`, because the file reads these values as soon as it is loaded
    require('./api');

    expect(jest.mocked(createClient).mock.calls[0][2]).toMatchObject({ db: { timeout: 15_000 } });
  });
});
