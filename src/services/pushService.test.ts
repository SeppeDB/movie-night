import { Linking, Platform } from 'react-native';
import * as Expo from 'expo';
import * as Notifications from 'expo-notifications';
import type { DevicePushToken } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {
  areNotificationsOn,
  askForNotifications,
  registerPushDevice,
  rememberAsked,
  removePushDevice,
  shouldAskForNotifications,
  turnOffNotifications,
  turnOnNotifications,
  watchNotificationTaps,
  watchPushAddress,
} from './pushService';
import * as webVersion from './pushService.web';
import { supabase } from './api';
import { useConnectivityStore } from '../state/useConnectivityStore';

jest.mock('./api', () => ({ REQUEST_TIMEOUT_MS: 15_000, supabase: { rpc: jest.fn() } }));
jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));
jest.mock('expo-constants', () => ({ expoConfig: { extra: { eas: { projectId: 'project-1' } } } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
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
    await registerPushDevice();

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

    await registerPushDevice();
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
    await removePushDevice();
    await turnOnNotifications();
    expect(await areNotificationsOn()).toBeNull();

    for (const name of ['setNotificationHandler', 'getPermissionsAsync', 'requestPermissionsAsync', 'addPushTokenListener', 'getLastNotificationResponse'] as const) {
      expect(library[name]).not.toHaveBeenCalled();
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it('has the same functions in the browser, where it never asks (AC5)', async () => {
    expect(Object.keys(webVersion).sort()).toEqual(Object.keys(jest.requireActual('./pushService')).sort());
    expect(await webVersion.shouldAskForNotifications()).toBe(false);
    expect(await webVersion.areNotificationsOn()).toBeNull();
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

describe('Turning notifications off and on (Story_030), and logging out (Story_025)', () => {
  let phone: Map<string, string>;
  // The list in the database: is this phone on it?
  let isListed: boolean;
  // Only these fields of a permission are used
  const allow = (granted: boolean, canAskAgain = true) => ({ granted, canAskAgain }) as never;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    isExpoGo.mockReturnValue(false);
    phone = new Map();
    isListed = false;
    stored.mockImplementation(async (key) => phone.get(key) ?? null);
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => { phone.set(key, value); });
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => { phone.delete(key); });
    library.getPermissionsAsync.mockResolvedValue(allow(true));
    library.requestPermissionsAsync.mockResolvedValue(allow(true));
    library.getExpoPushTokenAsync.mockResolvedValue({ type: 'expo', data: TOKEN });
    rpc.mockReset().mockImplementation(async (name: string) => {
      isListed = name === 'register_push_device';
      return { error: null };
    });
    await registerPushDevice();
  });
  afterEach(() => jest.restoreAllMocks());

  const failOnce = () => rpc.mockResolvedValueOnce({ error: { message: 'Network request failed' } });

  it('stays off, also after opening the app again, until it is turned on (AC2, AC3)', async () => {
    expect(await areNotificationsOn()).toBe(true);

    await turnOffNotifications();
    expect(rpc).toHaveBeenLastCalledWith('remove_push_device', { device_token: TOKEN });
    await registerPushDevice();
    expect(isListed).toBe(false);
    expect(await areNotificationsOn()).toBe(false);

    await turnOnNotifications();
    expect(isListed).toBe(true);
    expect(await areNotificationsOn()).toBe(true);
  });

  it('stays as it was without a connection (AC6)', async () => {
    failOnce();
    await expect(turnOffNotifications()).rejects.toThrow();
    expect(await areNotificationsOn()).toBe(true);

    await turnOffNotifications();
    failOnce();
    await expect(turnOnNotifications()).rejects.toThrow();
    expect(await areNotificationsOn()).toBe(false);
  });

  it('takes the phone off the list later, when the answer to turning on got lost', async () => {
    await turnOffNotifications();
    rpc.mockImplementationOnce(async () => {
      isListed = true;
      return { error: { message: 'Network request failed' } };
    });
    await expect(turnOnNotifications()).rejects.toThrow();
    expect(isListed).toBe(true);

    await registerPushDevice();
    expect(isListed).toBe(false);
  });

  it("shows Android's question, or opens its settings when it no longer asks (AC4)", async () => {
    await turnOffNotifications();
    library.getPermissionsAsync.mockResolvedValue(allow(false));
    await turnOnNotifications();
    expect(library.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Linking.openSettings).not.toHaveBeenCalled();

    library.getPermissionsAsync.mockResolvedValue(allow(false, false));
    await turnOnNotifications();
    expect(library.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Linking.openSettings).toHaveBeenCalledTimes(1);

    // Allowed there: on without another tap, and no explanation in a group any more
    library.getPermissionsAsync.mockResolvedValue(allow(true));
    expect(await areNotificationsOn()).toBe(true);
    await registerPushDevice();
    expect(isListed).toBe(true);
    library.getPermissionsAsync.mockResolvedValue(allow(false));
    expect(await shouldAskForNotifications()).toBe(false);
  });

  it('takes the phone off the list after logging out, and again after a failure (Story_025, AC1, AC2)', async () => {
    failOnce();
    await expect(removePushDevice()).rejects.toThrow();

    await removePushDevice();
    expect(isListed).toBe(false);
    // Not the same as turning them off: the next login registers again
    await registerPushDevice();
    expect(isListed).toBe(true);
  });

  it('takes the phone off the list again when an old registration arrives very late (D-18)', async () => {
    await removePushDevice();
    isListed = true;

    await removePushDevice();
    expect(isListed).toBe(false);
  });

  it('remembers the address before registering, in case the app is closed halfway', async () => {
    phone.clear();
    let addressAtRequest: string[] = [];
    rpc.mockImplementationOnce(async () => {
      addressAtRequest = [...phone.values()];
      return { error: null };
    });
    await registerPushDevice();

    expect(addressAtRequest).toEqual([TOKEN]);
  });

  it('does not wait forever for an address that never comes (R-70)', async () => {
    jest.useFakeTimers();
    library.getExpoPushTokenAsync.mockReturnValueOnce(new Promise(() => {}));
    const registering = expect(registerPushDevice()).rejects.toThrow('No answer in time.');
    const removing = removePushDevice();

    await jest.advanceTimersByTimeAsync(15_000);
    await registering;
    await removing;
    jest.useRealTimers();

    expect(isListed).toBe(false);
  });

  it('changes nothing while offline (Story_006)', async () => {
    useConnectivityStore.setState({ isOnline: false });
    await expect(turnOffNotifications()).rejects.toThrow("You're offline.");
    await expect(turnOnNotifications()).rejects.toThrow("You're offline.");
    useConnectivityStore.setState({ isOnline: true });

    expect(await areNotificationsOn()).toBe(true);
  });

  it('does not explain notifications in a group after turning them off (R-73)', async () => {
    await turnOffNotifications();
    library.getPermissionsAsync.mockResolvedValue(allow(false));

    expect(await shouldAskForNotifications()).toBe(false);
  });

  it('logging out waits for a slow registration, so that can not undo it (Story_025)', async () => {
    let answer: () => void = () => {};
    rpc.mockImplementationOnce(() => new Promise((resolve) => {
      answer = () => {
        isListed = true;
        resolve({ error: null });
      };
    }));
    const registering = registerPushDevice();
    const removing = removePushDevice();
    await new Promise((resolve) => { setTimeout(resolve, 10); });
    answer();
    await Promise.all([registering, removing]);

    expect(isListed).toBe(false);
  });
});
