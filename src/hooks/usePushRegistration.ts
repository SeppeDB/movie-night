import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { DevicePushToken } from 'expo-notifications';
import { registerPushDevice, removePushDevice, watchPushAddress } from '../services/pushService';
import { useAuthStore } from '../state/useAuthStore';

/**
 * Keeps this phone registered for the notifications of the logged-in user (Story_023, ADR011 §2):
 * when the app starts, after logging in, and when the phone gets a new address. While nobody is logged
 * in, it takes the phone off the list instead (Story_025).
 *
 * The user doesn't see a failure, because the app works without notifications. It does the
 * same each time the user returns to the app: there may be a connection now, or notifications were
 * allowed in Android's settings (R-65, R-71).
 */
export function usePushRegistration() {
  const userId = useAuthStore((state) => state.user?.id);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  useEffect(() => {
    // Until the stored login is read, it isn't known whether somebody is logged in
    if (!isInitialized) return undefined;
    const isLoggedIn = userId !== undefined;
    let isActive = true;
    let stopWatching = () => {};
    const update = async (newAddress?: DevicePushToken) => {
      try {
        await (isLoggedIn ? registerPushDevice(newAddress) : removePushDevice());
      } catch (error) {
        console.warn('Notifications of this phone not updated:', error);
      }
    };
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });

    update();
    if (isLoggedIn) {
      watchPushAddress(update)
        .then((stop) => {
          if (isActive) stopWatching = stop;
          else stop();
        })
        .catch((error) => console.warn('Not watching the address of this phone:', error));
    }

    return () => {
      isActive = false;
      appState.remove();
      stopWatching();
    };
  }, [userId, isInitialized]);
}
