import { Text } from 'react-native';
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import AppLayout from '../../app/(app)/_layout';
import TabsLayout from '../../app/(app)/(tabs)/_layout';
import { watchNotificationTaps } from '../../src/services/pushService';
import { useAuthStore } from '../../src/state/useAuthStore';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/hooks/usePushRegistration', () => ({ usePushRegistration: jest.fn() }));
jest.mock('../../src/services/pushService', () => ({ watchNotificationTaps: jest.fn() }));

const watch = jest.mocked(watchNotificationTaps);
const stop = jest.fn();
const page = (name: string) => () => <Text>{name}</Text>;
// The real layouts and router with simple pages
const openApp = (initialUrl: string) =>
  renderRouter(
    {
      '(app)/_layout': AppLayout,
      '(app)/(tabs)/_layout': TabsLayout,
      '(app)/(tabs)/index': page('groups'),
      '(app)/(tabs)/profile': page('profile'),
      '(app)/group/[id]': page('group'),
      '(app)/group/[id]/suggest': page('suggest'),
      login: page('login'),
    },
    { initialUrl }
  );
const tap = (groupId: string) => act(async () => watch.mock.lastCall?.[0](groupId));
const setAuth = (isInitialized: boolean, isAuthenticated: boolean) =>
  act(async () => useAuthStore.setState({ isInitialized, isAuthenticated }));

describe('Tapping a notification (Story_024)', () => {
  beforeEach(async () => {
    watch.mockReset().mockReturnValue(stop);
    stop.mockClear();
    await setAuth(true, true);
  });

  it.each(['/', '/profile', '/group/g1', '/group/g2', '/group/g1/suggest'])(
    'opens the group from %s, and back goes to the groups (AC1, AC4)',
    async (start) => {
      await openApp('/');
      if (start !== '/') await act(async () => router.push(start as never));

      await tap('g2');
      expect(screen).toHavePathname('/group/g2');

      await act(async () => router.back());
      expect(screen).toHavePathname('/');
      expect(router.canGoBack()).toBe(false);
    }
  );

  it('opens the group when the tap started the app (AC1)', async () => {
    watch.mockImplementation((onTap) => {
      onTap('g2');
      return stop;
    });
    await setAuth(false, false);
    await openApp('/');
    await setAuth(true, true);

    expect(screen).toHavePathname('/group/g2');
    await act(async () => router.back());
    expect(screen).toHavePathname('/');
  });

  it('does not listen while logged out', async () => {
    await setAuth(true, false);
    await openApp('/');

    expect(screen).toHavePathname('/login');
    expect(watch).not.toHaveBeenCalled();
  });

  it('waits for the login, and stops after logging out', async () => {
    await setAuth(false, true);
    await openApp('/');
    expect(watch).not.toHaveBeenCalled();

    await setAuth(true, true);
    expect(watch).toHaveBeenCalledTimes(1);

    await setAuth(true, false);
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
