import { useAuthStore } from './useAuthStore';
import { getCurrentUser } from '../services/authService';

jest.mock('../services/authService', () => ({
  getCurrentUser: jest.fn(),
  onAuthChange: jest.fn(() => jest.fn()),
  watchAppStateForTokenRefresh: jest.fn(() => jest.fn()),
  login: jest.fn(),
  logout: jest.fn(),
  signUp: jest.fn(),
  updateName: jest.fn(),
}));

/** Lets pending promise callbacks run. */
function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  useAuthStore.setState({ user: null, isAuthenticated: false, isInitialized: false });
});

describe('useAuthStore.init (Story_002; code review R-06)', () => {
  it('marks the app as initialised with the restored user', async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue({ id: 'u1', email: 'a@b.c', name: 'Demo' });

    useAuthStore.getState().init();
    await flushPromises();

    expect(useAuthStore.getState()).toMatchObject({ isInitialized: true, isAuthenticated: true });
  });

  it('still finishes starting up, logged out, when restoring the login fails', async () => {
    (getCurrentUser as jest.Mock).mockRejectedValue(new Error('Keystore unavailable'));

    useAuthStore.getState().init();
    await flushPromises();

    expect(useAuthStore.getState()).toMatchObject({ isInitialized: true, isAuthenticated: false, user: null });
  });
});
