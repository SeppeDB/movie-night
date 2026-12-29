/**
 * Web version of `pushService.ts`: the browser gets no notifications, so it never asks for them and
 * registers nothing (Story_023, AC5, AF-NOTIFY-004), there is nothing to tap (Story_024),
 * and Settings shows no switch (Story_030). The bundler picks the right file per platform.
 */
export async function shouldAskForNotifications(): Promise<boolean> {
  return false;
}

export async function rememberAsked(): Promise<void> {}

export async function askForNotifications(): Promise<void> {}

export async function registerPushDevice(): Promise<void> {}

export async function removePushDevice(): Promise<void> {}

export async function areNotificationsOn(): Promise<boolean | null> {
  return null;
}

export async function turnOffNotifications(): Promise<void> {}

export async function turnOnNotifications(): Promise<void> {}

export async function watchPushAddress(): Promise<() => void> {
  return () => {};
}

export function watchNotificationTaps(): () => void {
  return () => {};
}
