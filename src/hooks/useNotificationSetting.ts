import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { GENERAL_ERROR } from '../services/errors';
import { areNotificationsOn, turnOffNotifications, turnOnNotifications } from '../services/pushService';

/**
 * The switch for notifications on this phone (Story_030, BR-SETTINGS-003 to 006).
 *
 * Looks again when the page opens and when the user returns to the app, because notifications can
 * also change in Android's settings. While switching, it already shows the new position; afterwards
 * it shows what is really true, so it goes back when it didn't work.
 *
 * @returns `isOn` (`null` when unknown or not supported, such as in the browser), whether it is busy,
 *   an error message or an empty string, and `toggle`.
 */
export function useNotificationSetting() {
  const [isOn, setIsOn] = useState<boolean | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setIsOn(await areNotificationsOn());
    } catch (e) {
      console.warn('Could not look up the notification setting:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => subscription.remove();
    }, [refresh])
  );

  const toggle = async () => {
    setError('');
    setIsBusy(true);
    setIsOn(!isOn);
    try {
      await (isOn ? turnOffNotifications() : turnOnNotifications());
    } catch (e) {
      console.warn('Notifications not changed:', e);
      setError(GENERAL_ERROR);
    }
    await refresh();
    setIsBusy(false);
  };

  return { isOn, isBusy, error, toggle };
}
