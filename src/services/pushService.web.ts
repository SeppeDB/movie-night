/**
 * Web version of `pushService.ts`: the browser gets no notifications, so it never asks for them and
 * registers nothing (Story_023, AC5, AF-NOTIFY-004), and there is nothing to tap (Story_024). The bundler picks the right file per platform.
 */
export async function shouldAskForNotifications(): Promise<boolean> {
  return false;
}

export async function rememberAsked(): Promise<void> {}

export async function askForNotifications(): Promise<void> {}

export async function registerPushDevice(): Promise<boolean> {
  return false;
}

export async function watchPushAddress(): Promise<() => void> {
  return () => {};
}

export function watchNotificationTaps(): () => void {
  return () => {};
}
