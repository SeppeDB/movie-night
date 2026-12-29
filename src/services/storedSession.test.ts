import { readStoredUser, removeStoredSession } from './storedSession';
import { secureSessionStorage } from './secureSessionStorage';

jest.mock('./api', () => ({ SESSION_KEY: 'login' }));
jest.mock('./secureSessionStorage', () => ({ secureSessionStorage: { getItem: jest.fn(), removeItem: jest.fn() } }));

const stored = jest.mocked(secureSessionStorage.getItem);

describe('The login stored on the phone (Story_007, Story_008)', () => {
  it('gives the user, also when the login has expired', async () => {
    stored.mockResolvedValue(JSON.stringify({ expires_at: 1, user: { id: 'u1' } }));

    expect(await readStoredUser()).toEqual({ id: 'u1' });
    expect(stored).toHaveBeenCalledWith('login');
  });

  it.each([null, 'not json', '{}'])('gives nobody for %j', async (value) => {
    stored.mockResolvedValue(value);

    expect(await readStoredUser()).toBeNull();
  });

  it('removes it', async () => {
    await removeStoredSession();

    expect(secureSessionStorage.removeItem).toHaveBeenCalledWith('login');
  });
});
