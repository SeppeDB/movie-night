import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { DevicePushToken } from 'expo-notifications';
import { registerPushDevice, watchPushAddress } from '../services/pushService';
import { useAuthStore } from '../state/useAuthStore';

/**
 * Keeps this phone registered for the notifications of the logged-in user (Story_023, ADR011 §2):
 * when the app starts, after logging in, and when the phone gets a new address.
 *
 * The user doesn't see a failure, because the app works without notifications. As long as the phone
 * isn't registered, it tries again each time the user returns to the app: there may be a connection
 * now, or notifications were allowed in Android's settings (R-65).
 */
export function usePushRegistration() {
  const userId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    if (userId === undefined) return undefined;
    let isActive = true;
    let isRegistered = false;
    let stopWatching = () => {};
    const register = async (newAddress?: DevicePushToken) => {
      try {
        if (await registerPushDevice(newAddress)) isRegistered = true;
      } catch (error) {
        console.warn('Phone not registered for notifications:', error);
      }
    };
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !isRegistered) register();
    });

    register();
    watchPushAddress(register)
      .then((stop) => {
        if (isActive) stopWatching = stop;
        else stop();
      })
      .catch((error) => console.warn('Not watching the address of this phone:', error));

    return () => {
      isActive = false;
      appState.remove();
      stopWatching();
    };
  }, [userId]);
}
