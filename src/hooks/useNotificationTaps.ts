import { useEffect } from 'react';
import { router } from 'expo-router';
import { watchNotificationTaps } from '../services/pushService';
import { useAuthStore } from '../state/useAuthStore';

/**
 * Opens the group of a tapped notification, with the list of groups behind it (Story_024, ADR011 §3).
 *
 * Waits until the user is logged in and the screens are there. Tapping while logged out therefore
 * opens the group after logging in. The group page itself checks whether the user is a member.
 */
export function useNotificationTaps() {
  const isReady = useAuthStore((state) => state.isInitialized && state.isAuthenticated);

  useEffect(() => {
    if (!isReady) return undefined;
    return watchNotificationTaps((groupId) => {
      // First back to the groups, so that is where the back button goes, whatever was open:
      // `dismissTo` closes the open pages, `navigate` leaves the settings tab
      router.dismissTo('/');
      router.navigate('/');
      router.push({ pathname: '/group/[id]', params: { id: groupId } });
    });
  }, [isReady]);
}
