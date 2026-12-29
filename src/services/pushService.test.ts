import { Platform } from 'react-native';
import * as Expo from 'expo';
import * as Notifications from 'expo-notifications';
import type { DevicePushToken } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {
  askForNotifications,
  registerPushDevice,
  rememberAsked,
  shouldAskForNotifications,
  watchNotificationTaps,
  watchPushAddress,
} from './pushService';
import * as webVersion from './pushService.web';
import { supabase } from './api';

jest.mock('./api', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));
jest.mock('expo-constants', () => ({ expoConfig: { extra: { eas: { projectId: 'project-1' } } } }));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  addPushTokenListener: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
}));

const TOKEN = 'ExponentPushToken[abc]';
const library = jest.mocked(Notifications);
const isExpoGo = jest.mocked(Expo.isRunningInExpoGo);
const stored = jest.mocked(SecureStore.getItemAsync);
// The real `rpc` returns a query builder; the service only awaits its result
const rpc = supabase.rpc as unknown as jest.Mock;
// Only `granted` of the permission is used
const permission = (granted: boolean) => ({ granted }) as never;

describe('pushService (Story_023)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
    isExpoGo.mockReturnValue(false);
    stored.mockResolvedValue(null);
    library.getPermissionsAsync.mockResolvedValue(permission(true));
    library.requestPermissionsAsync.mockResolvedValue(permission(true));
    library.getExpoPushTokenAsync.mockResolvedValue({ type: 'expo', data: TOKEN });
    rpc.mockResolvedValue({ error: null });
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['not answered yet', null, false, true],
    ['answered before (AC3)', 'yes', false, false],
    ['already allowed', null, true, false],
  ])('asks only when needed: %s', async (_case, answer, granted, expected) => {
    stored.mockResolvedValue(answer);
    library.getPermissionsAsync.mockResolvedValue(permission(granted));

    expect(await shouldAskForNotifications()).toBe(expected);
  });

  it('remembers the answer under the name it looks for', async () => {
    await rememberAsked();
    await shouldAskForNotifications();

    expect(jest.mocked(SecureStore.setItemAsync).mock.calls[0][0]).toBe(stored.mock.calls[0][0]);
  });

  it('registers the phone after the user allows it, with the channel made before the question', async () => {
    await askForNotifications();

    expect(library.setNotificationChannelAsync.mock.calls[0][0]).toBe('voting');
    expect(library.setNotificationChannelAsync.mock.invocationCallOrder[0])
      .toBeLessThan(library.requestPermissionsAsync.mock.invocationCallOrder[0]);
    expect(library.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'project-1', devicePushToken: undefined });
    expect(rpc.mock.calls).toEqual([['register_push_device', { device_token: TOKEN }]]);
  });

  it('makes the channel when registering: Android 12 and older never ask the question', async () => {
    await registerPushDevice();

    // 6 is HIGH in the imitated library: the notification also appears at the top of the screen
    expect(library.setNotificationChannelAsync)
      .toHaveBeenCalledWith('voting', expect.objectContaining({ importance: 6 }));
  });

  it('registers nothing after a refusal (AC3)', async () => {
    library.requestPermissionsAsync.mockResolvedValue(permission(false));
    library.getPermissionsAsync.mockResolvedValue(permission(false));

    await askForNotifications();
    expect(await registerPushDevice()).toBe(false);

    expect(library.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('also shows notifications while the app is open (AC1)', async () => {
    await registerPushDevice();

    const handler = library.setNotificationHandler.mock.calls[0][0];
    // The handler doesn't look at the notification
    expect(await handler?.handleNotification({} as never)).toMatchObject({ shouldShowBanner: true, shouldShowList: true });
  });

  it('fails when the address is not saved', async () => {
    rpc.mockResolvedValue({ error: { code: 'P0001', message: 'You need to be logged in.' } });

    await expect(registerPushDevice()).rejects.toThrow('You need to be logged in.');
  });

  it('watches for a new address until told to stop', async () => {
    const remove = jest.fn();
    // Only `remove` of the subscription is used
    library.addPushTokenListener.mockReturnValue({ remove } as never);
    const onChange = jest.fn();

    const stop = await watchPushAddress(onChange);
    expect(library.addPushTokenListener).toHaveBeenCalledWith(onChange);
    stop();

    expect(remove).toHaveBeenCalled();
  });

  it('does not keep registering when asking for the address calls the listener (R-64)', async () => {
    const address: DevicePushToken = { type: 'android', data: 'phone' };
    let listener: (value: DevicePushToken) => void = () => {};
    library.addPushTokenListener.mockImplementation((onChange) => {
      listener = onChange;
      // Only `remove` of the subscription is used
      return { remove: jest.fn() } as never;
    });
    // Like the real library: without an address it asks the phone, and that calls the listener
    library.getExpoPushTokenAsync.mockImplementation(async (options) => {
      if (options?.devicePushToken === undefined) setTimeout(() => listener(address), 0);
      return { type: 'expo', data: TOKEN };
    });
    await watchPushAddress(registerPushDevice);

    expect(await registerPushDevice()).toBe(true);
    await new Promise((resolve) => { setTimeout(resolve, 100); });

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(library.getExpoPushTokenAsync).toHaveBeenLastCalledWith({ projectId: 'project-1', devicePushToken: address });
  });

  it.each([
    ['Expo Go', 'android', true],
    ['iOS', 'ios', false],
  ] as const)('does nothing in %s (AC5)', async (_name, os, isGo) => {
    jest.replaceProperty(Platform, 'OS', os);
    isExpoGo.mockReturnValue(isGo);
    library.getPermissionsAsync.mockResolvedValue(permission(false));

    expect(await shouldAskForNotifications()).toBe(false);
    await askForNotifications();
    await registerPushDevice();
    (await watchPushAddress(jest.fn()))();
    watchNotificationTaps(jest.fn())();

    for (const name of ['setNotificationHandler', 'getPermissionsAsync', 'requestPermissionsAsync', 'addPushTokenListener', 'getLastNotificationResponse'] as const) {
      expect(library[name]).not.toHaveBeenCalled();
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it('has the same functions in the browser, where it never asks (AC5)', async () => {
    expect(Object.keys(webVersion).sort()).toEqual(Object.keys(jest.requireActual('./pushService')).sort());
    expect(await webVersion.shouldAskForNotifications()).toBe(false);
  });
});

describe('watchNotificationTaps (Story_024)', () => {
  const onTap = jest.fn();
  const remove = jest.fn();
  // Only these fields of a tapped notification are used
  const tapped = (identifier: string, data: unknown) =>
    ({ notification: { request: { identifier, content: { data } } } }) as never;
  const tapWhileOpen = async (response: never) => {
    library.addNotificationResponseReceivedListener.mock.lastCall?.[0](response);
    await settle();
  };
  const settle = () => new Promise((resolve) => { setTimeout(resolve, 0); });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
    isExpoGo.mockReturnValue(false);
    // Remembers like the real storage
    let saved: string | null = null;
    stored.mockImplementation(async () => saved);
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (_key, value) => { saved = value; });
    library.getLastNotificationResponse.mockReturnValue(null);
    library.addNotificationResponseReceivedListener.mockReturnValue({ remove } as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it('gives the group when the app is open or in the background (AC1)', async () => {
    watchNotificationTaps(onTap);
    expect(onTap).not.toHaveBeenCalled();

    await tapWhileOpen(tapped('n1', { groupId: 'g1' }));
    await tapWhileOpen(tapped('n2', { groupId: 'g2' }));

    expect(onTap.mock.calls).toEqual([['g1'], ['g2']]);
  });

  it('gives the group when the tap started the app, only once (AC1, AC5)', async () => {
    library.getLastNotificationResponse.mockReturnValue(tapped('n1', { groupId: 'g1' }));
    watchNotificationTaps(onTap);
    await settle();
    expect(onTap.mock.calls).toEqual([['g1']]);
    expect(library.clearLastNotificationResponse).toHaveBeenCalledTimes(1);

    // Android gives the same tap again, for example when opened from the recent apps
    watchNotificationTaps(onTap);
    await settle();
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it('also recognises an older notification, and remembers the last ten (R-69)', async () => {
    watchNotificationTaps(onTap);
    for (let i = 1; i <= 10; i += 1) await tapWhileOpen(tapped(`n${i}`, { groupId: `g${i}` }));
    onTap.mockClear();

    await tapWhileOpen(tapped('n1', { groupId: 'g1' }));
    expect(onTap).not.toHaveBeenCalled();

    await tapWhileOpen(tapped('n11', { groupId: 'g11' }));
    await tapWhileOpen(tapped('n11', { groupId: 'g11' }));
    expect(onTap.mock.calls).toEqual([['g11']]);
    expect(JSON.parse(jest.mocked(SecureStore.setItemAsync).mock.lastCall?.[1] ?? '')).toHaveLength(10);
  });

  it.each([[null], [{}], [{ groupId: 7 }], [{ groupId: '' }]])('ignores a message without a valid group: %j', async (data) => {
    watchNotificationTaps(onTap);
    await tapWhileOpen(tapped('n1', data));

    expect(onTap).not.toHaveBeenCalled();
  });

  it('still opens the group when the tap can not be remembered', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    stored.mockRejectedValue(new Error('Storage'));
    watchNotificationTaps(onTap);
    await tapWhileOpen(tapped('n1', { groupId: 'g1' }));

    expect(onTap).toHaveBeenCalledWith('g1');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('stops, also for a tap that is still being handled', async () => {
    library.getLastNotificationResponse.mockReturnValue(tapped('n1', { groupId: 'g1' }));
    watchNotificationTaps(onTap)();
    await settle();

    expect(remove).toHaveBeenCalledTimes(1);
    expect(onTap).not.toHaveBeenCalled();
  });
});
