import NetInfo from '@react-native-community/netinfo';

/**
 * Calls `onChange` with whether the phone has internet: right away, and at every change (Story_006,
 * ADR003). Wi-Fi without internet counts as offline. What isn't known yet counts as online: at the start,
 * Android says "not connected" with the type "unknown" (R-82).
 *
 * Known limit: Android checks this at Google, so on Wi-Fi that blocks Google the app thinks it's offline.
 *
 * @returns A function that stops watching.
 */
export function watchConnection(onChange: (isOnline: boolean) => void): () => void {
  return NetInfo.addEventListener(({ type, isConnected, isInternetReachable }) => {
    onChange(type === 'unknown' || (isConnected !== false && isInternetReachable !== false));
  });
}
