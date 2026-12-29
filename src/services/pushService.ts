import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { isRunningInExpoGo } from 'expo';
import type { DevicePushToken, NotificationResponse } from 'expo-notifications';
import { REQUEST_TIMEOUT_MS, supabase } from './api';
import { toUserError } from './errors';
import { requireOnline } from './requireConnection';
import { colors } from '../theme';

const ASKED_KEY = 'notifications-asked';
const TURNED_OFF_KEY = 'notifications-off';
// The address that may be on the list in the database, kept to take it off again
const ADDRESS_KEY = 'notifications-address';
const TAPPED_KEY = 'notifications-tapped';
const MAX_REMEMBERED_TAPS = 10;
// The same name as in `010_notifications.sql`: Android doesn't show messages for an unknown channel
const VOTING_CHANNEL = 'voting';

/**
 * Loads Expo's notification library, and makes notifications also appear while the app is open.
 *
 * @returns `null` where notifications aren't supported: iOS, and Expo Go, where only loading the
 *   library already gives errors (Story_023, AC5).
 */
function loadNotifications() {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return null;
  // `require` instead of `import`, which would already load it in Expo Go
  const Notifications: typeof import('expo-notifications') = require('expo-notifications');
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  return Notifications;
}

type NotificationLibrary = NonNullable<ReturnType<typeof loadNotifications>>;

let lastChange: Promise<unknown> = Promise.resolve();

/**
 * Adds this phone to the list or takes it off, one after the other. Otherwise a slow request could
 * undo a later one, for example when somebody logs out while the phone is being registered (Story_025).
 */
function inOrder<T>(change: () => Promise<T>): Promise<T> {
  const result = lastChange.then(change);
  lastChange = result.catch(() => {});
  return result;
}

/** Gives up on a request that gets no answer, so it can't block the changes that wait for it (R-70). */
async function withTimeLimit<T>(request: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('No answer in time.')), REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([request, limit]);
  } finally {
    clearTimeout(timer);
  }
}

/** Makes the "Voting" category in Android's settings. Android 13+ only shows its question when there is one. */
async function createChannel(Notifications: NotificationLibrary): Promise<void> {
  await Notifications.setNotificationChannelAsync(VOTING_CHANNEL, {
    name: 'Voting',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: colors.primary,
  });
}

/**
 * Whether the app should explain notifications and ask for them (Story_023, BR-NOTIFY-005).
 *
 * Only once per phone, and not when they are already allowed, as on Android 12 and older.
 */
export async function shouldAskForNotifications(): Promise<boolean> {
  const Notifications = loadNotifications();
  if (Notifications === null) return false;
  if ((await SecureStore.getItemAsync(ASKED_KEY)) !== null) return false;
  return !(await Notifications.getPermissionsAsync()).granted;
}

/**
 * Remembers on this phone that the user has answered, so the app never asks again (Story_023, AC3).
 * Using the switch in Settings counts as an answer too (R-73).
 */
export async function rememberAsked(): Promise<void> {
  await SecureStore.setItemAsync(ASKED_KEY, 'yes');
}

/** Shows Android's own question, and registers the phone when the user allows notifications (Story_023). */
export async function askForNotifications(): Promise<void> {
  const Notifications = loadNotifications();
  if (Notifications === null) return;
  await createChannel(Notifications);
  await Notifications.requestPermissionsAsync();
  await registerPushDevice();
}

/**
 * Links this phone to the logged-in user, so it gets their notifications (Story_023, ADR011 §2).
 * Does nothing when notifications aren't allowed or supported. When the user turned them off, it makes
 * sure that the phone is off the list (Story_030).
 *
 * @param newAddress The address that `watchPushAddress` gave. Without it, the phone is asked for its
 *   address, which also calls that listener: leaving it out there would never end (R-64).
 * @throws When the phone's address can't be found or saved, for example without a connection.
 */
export async function registerPushDevice(newAddress?: DevicePushToken): Promise<void> {
  const Notifications = loadNotifications();
  if (Notifications === null) return;
  await inOrder(async () => {
    if (await isTurnedOff()) {
      await removeAddress();
      return;
    }
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await createChannel(Notifications);
    const { data: token } = await withTimeLimit(
      Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
        devicePushToken: newAddress,
      })
    );
    // Before the request: when its answer gets lost, the phone may still be on the list
    await SecureStore.setItemAsync(ADDRESS_KEY, token);
    const { error } = await supabase.rpc('register_push_device', { device_token: token });
    if (error !== null) throw toUserError(error);
  });
}

async function isTurnedOff(): Promise<boolean> {
  return (await SecureStore.getItemAsync(TURNED_OFF_KEY)) !== null;
}

/**
 * Takes this phone off the list in the database, when it was ever on it. The app keeps the address and
 * does this on every return, because a very late registration can put the phone back (D-18).
 */
async function removeAddress(): Promise<void> {
  const token = await SecureStore.getItemAsync(ADDRESS_KEY);
  if (token === null) return;
  const { error } = await supabase.rpc('remove_push_device', { device_token: token });
  if (error !== null) throw toUserError(error);
}

/**
 * Stops the notifications on this phone, for after logging out (Story_025, ADR011 §2). Needs no login.
 *
 * @throws When there is no connection. The address is kept, so it can be tried again later.
 */
export async function removePushDevice(): Promise<void> {
  if (loadNotifications() === null) return;
  await inOrder(removeAddress);
}

/**
 * Whether this phone shows notifications: Android allows them, and the user didn't turn them off in
 * the app (Story_030, BR-SETTINGS-003).
 *
 * Known limit (R-72): it doesn't notice when only the category "Voting" is off in Android's settings.
 *
 * @returns `null` where notifications aren't supported.
 */
export async function areNotificationsOn(): Promise<boolean | null> {
  const Notifications = loadNotifications();
  if (Notifications === null) return null;
  return (await Notifications.getPermissionsAsync()).granted && !(await isTurnedOff());
}

/**
 * Turns notifications off on this phone (Story_030, BR-SETTINGS-004).
 *
 * @throws When the phone can't be taken off the list. Notifications then stay on, so the app never says
 *   "off" while they can still arrive.
 */
export async function turnOffNotifications(): Promise<void> {
  requireOnline();
  await rememberAsked();
  await SecureStore.setItemAsync(TURNED_OFF_KEY, 'yes');
  try {
    await removePushDevice();
  } catch (error) {
    await SecureStore.deleteItemAsync(TURNED_OFF_KEY);
    throw error;
  }
}

/**
 * Turns notifications on (Story_030, BR-SETTINGS-006). Opens Android's settings when Android no longer
 * shows its question; the phone is then registered when the user returns to the app.
 *
 * @throws When the phone can't be registered. Notifications then stay off.
 */
export async function turnOnNotifications(): Promise<void> {
  const Notifications = loadNotifications();
  if (Notifications === null) return;
  requireOnline();
  await rememberAsked();
  await SecureStore.deleteItemAsync(TURNED_OFF_KEY);
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (!granted && !canAskAgain) {
    await Linking.openSettings();
    return;
  }
  try {
    await askForNotifications();
  } catch (error) {
    await SecureStore.setItemAsync(TURNED_OFF_KEY, 'yes');
    throw error;
  }
}

/**
 * Calls `onChange` when the phone gets a new address while the app is running, and also each time the
 * app asks for the address (Story_023, ADR011 §2).
 *
 * @returns A function that stops listening.
 */
export async function watchPushAddress(onChange: (address: DevicePushToken) => void): Promise<() => void> {
  const Notifications = loadNotifications();
  if (Notifications === null) return () => {};
  const subscription = Notifications.addPushTokenListener(onChange);
  return () => subscription.remove();
}

/**
 * Whether this notification was already opened on this phone. Android can give the app the same tap
 * again when it is opened from the recent apps after being closed. That can be an older one than the
 * last, so the app remembers a few (Story_024, AC5, R-69).
 */
async function isTappedBefore(notificationId: string): Promise<boolean> {
  try {
    const tapped: string[] = JSON.parse((await SecureStore.getItemAsync(TAPPED_KEY)) ?? '[]');
    if (tapped.includes(notificationId)) return true;
    await SecureStore.setItemAsync(TAPPED_KEY, JSON.stringify([notificationId, ...tapped].slice(0, MAX_REMEMBERED_TAPS)));
  } catch (error) {
    // Opening the group matters more than remembering the tap
    console.warn('Tapped notification not remembered:', error);
  }
  return false;
}

/**
 * Calls `onTap` with the group of a tapped notification: the tap that opened the app, and every tap
 * after that. Each notification counts once (Story_024, ADR011 §3).
 *
 * @returns A function that stops listening.
 */
export function watchNotificationTaps(onTap: (groupId: string) => void): () => void {
  const Notifications = loadNotifications();
  if (Notifications === null) return () => {};
  let isActive = true;

  const handleTap = async ({ notification }: NotificationResponse) => {
    Notifications.clearLastNotificationResponse();
    const { identifier, content } = notification.request;
    const groupId = content.data?.groupId;
    if (typeof groupId !== 'string' || groupId === '') return;
    if (!(await isTappedBefore(identifier)) && isActive) onTap(groupId);
  };

  const openedWith = Notifications.getLastNotificationResponse();
  if (openedWith !== null) handleTap(openedWith);
  const subscription = Notifications.addNotificationResponseReceivedListener(handleTap);
  return () => {
    isActive = false;
    subscription.remove();
  };
}
