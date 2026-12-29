import { useAuthStore } from './useAuthStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser, onAuthChange } from '../services/authService';
import { readFromCache, saveToCache } from '../services/cache';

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

describe('Saved data after logging out (Story_008, AC3)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await saveToCache('u1', 'groups', ['Roommates']);
    useAuthStore.setState({ user: { id: 'u1', email: 'a@b.c', name: 'Demo' }, isAuthenticated: true });
  });

  it('is removed when the user logs out', async () => {
    await useAuthStore.getState().logout();

    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthenticated: false });
    expect(await readFromCache('u1', 'groups')).toBeNull();
  });

  it('is removed when the server ended the login, and not when the login was only renewed', async () => {
    jest.mocked(getCurrentUser).mockResolvedValue({ id: 'u1', email: 'a@b.c', name: 'Demo' });
    useAuthStore.getState().init();
    const onChange = jest.mocked(onAuthChange).mock.lastCall?.[0];

    onChange?.({ id: 'u1', email: 'a@b.c', name: 'Demo' });
    await flushPromises();
    expect(await readFromCache('u1', 'groups')).toEqual(['Roommates']);

    onChange?.(null);
    await flushPromises();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(await readFromCache('u1', 'groups')).toBeNull();
  });

  it('is removed when the app starts and finds no login (R-83)', async () => {
    jest.mocked(getCurrentUser).mockResolvedValue(null);
    useAuthStore.getState().init();
    await flushPromises();

    expect(await readFromCache('u1', 'groups')).toBeNull();
  });
});
