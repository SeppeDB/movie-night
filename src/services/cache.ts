import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'cache:';

const keyOf = (userId: string, name: string) => `${PREFIX}${userId}:${name}`;

/**
 * Keeps the last loaded data on the phone, to read it offline (Story_007, ADR003). Per user, so nobody
 * sees the data of another account (INV-OFFLINE-001). The login itself never goes in here (ADR002).
 *
 * A failure only means that this isn't available offline, so it is never reported to the user.
 */
export async function saveToCache(userId: string, name: string, data: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(keyOf(userId, name), JSON.stringify(data));
  } catch (error) {
    console.warn('Not saved for offline use:', error);
  }
}

/** @returns What was saved last, or `null` when there is nothing. */
export async function readFromCache<T>(userId: string, name: string): Promise<T | null> {
  try {
    const saved = await AsyncStorage.getItem(keyOf(userId, name));
    return saved === null ? null : JSON.parse(saved);
  } catch (error) {
    console.warn('Saved data not read:', error);
    return null;
  }
}

/** Forgets one thing, for example a group that the user is no longer a member of. */
export async function removeFromCache(userId: string, name: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(keyOf(userId, name));
  } catch (error) {
    console.warn('Saved data not removed:', error);
  }
}

/** Removes everything that was saved, for after logging out (Story_008, BR-SESSION-003). */
export async function clearCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((key) => key.startsWith(PREFIX)));
  } catch (error) {
    console.warn('Saved data not removed:', error);
  }
}
