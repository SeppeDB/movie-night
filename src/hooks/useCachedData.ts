import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { readFromCache, removeFromCache, saveToCache } from '../services/cache';
import { ConnectionError, GENERAL_ERROR, RefusedError } from '../services/errors';
import { useAuthStore } from '../state/useAuthStore';
import { useConnectivityStore } from '../state/useConnectivityStore';

const SLOW_AFTER_MS = 2_000;

/**
 * Data from the server that can still be read offline (Story_007, ADR003).
 *
 * Loads when the screen gets focus, when the app returns to the foreground, and when the connection
 * changes. What was loaded stays while loading, and also when that fails. When the server can't be
 * reached and there is nothing on the screen yet, it shows what was loaded last time; when the answer is
 * slow, already after 2 seconds (R-81). Only the answer to the last request counts, so a slow older one never replaces it.
 *
 * @param name Under which the data is saved, unique per user.
 * @param load Gets the data from the server. Must stay the same between renders (`useCallback`).
 * @returns The data (`null` until loaded), an error message or an empty string, `reload`, which gives
 *   the loaded data or `null` when loading failed, and `show`, for data that the user just changed.
 */
export function useCachedData<T>(name: string, load: () => Promise<T>) {
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const isOnline = useConnectivityStore((state) => state.isOnline);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const lastRequest = useRef(0);
  const hasFailed = useRef(false);

  const show = useCallback(
    (latest: T) => {
      setData(latest);
      // Not after logging out: the saved data has just been removed
      const isStillLoggedIn = useAuthStore.getState().user?.id === userId;
      if (userId !== undefined && isStillLoggedIn) saveToCache(userId, name, latest);
    },
    [userId, name]
  );

  const reload = useCallback(async () => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    setError('');
    let isAnswered = false;
    const readSaved = async () => (userId === undefined ? null : readFromCache<T>(userId, name));
    const timer = setTimeout(async () => {
      const saved = await readSaved();
      if (!isAnswered && request === lastRequest.current) setData((current) => current ?? saved);
    }, SLOW_AFTER_MS);
    try {
      const latest = await load();
      hasFailed.current = false;
      if (request === lastRequest.current) show(latest);
      return latest;
    } catch (e) {
      hasFailed.current = true;
      isAnswered = true;
      const saved = e instanceof ConnectionError ? await readSaved() : null;
      if (userId !== undefined && e instanceof RefusedError) removeFromCache(userId, name);
      if (request === lastRequest.current) {
        setData((current) => current ?? saved);
        // While offline, the banner already explains why this isn't the latest data
        const isExplained = saved !== null && !useConnectivityStore.getState().isOnline;
        if (!isExplained) setError(e instanceof Error ? e.message : GENERAL_ERROR);
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  }, [userId, name, load, show]);

  useFocusEffect(
    useCallback(() => {
      reload();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') reload();
      });
      return () => subscription.remove();
      // `isOnline`: loads again when the connection returns
    }, [reload, isOnline])
  );

  // After a long time offline, the login is only renewed up to a minute after the connection returns.
  // The user then comes in again from Supabase.
  useEffect(() => {
    if (hasFailed.current) reload();
  }, [user, reload]);

  return { data, error, reload, show };
}
