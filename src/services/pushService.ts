import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { isRunningInExpoGo } from 'expo';
import type { DevicePushToken, NotificationResponse } from 'expo-notifications';
import { supabase } from './api';
import { toUserError } from './errors';
import { colors } from '../theme';

const ASKED_KEY = 'notifications-asked';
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

/** Remembers on this phone that the user has answered, so the app never asks again (Story_023, AC3). */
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
 * Does nothing when notifications aren't allowed or supported.
 *
 * @param newAddress The address that `watchPushAddress` gave. Without it, the phone is asked for its
 *   address, which also calls that listener: leaving it out there would never end (R-64).
 * @returns Whether the phone is registered now.
 * @throws When the phone's address can't be found or saved, for example without a connection.
 */
export async function registerPushDevice(newAddress?: DevicePushToken): Promise<boolean> {
  const Notifications = loadNotifications();
  if (Notifications === null || !(await Notifications.getPermissionsAsync()).granted) return false;
  await createChannel(Notifications);
  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId: Constants.expoConfig?.extra?.eas?.projectId,
    devicePushToken: newAddress,
  });
  const { error } = await supabase.rpc('register_push_device', { device_token: token });
  if (error !== null) throw toUserError(error);
  return true;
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
