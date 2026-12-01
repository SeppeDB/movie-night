import { useCallback, useEffect, useRef, useState } from 'react';

const TOAST_DURATION_MS = 2500;

/**
 * Shows a short toast message that disappears by itself after 2.5 seconds
 * (REF-001, reusable logic in a hook).
 *
 * Showing a new message replaces the current one and restarts the timer. The timer is cleared
 * when the screen unmounts, so no state is updated afterwards.
 *
 * @returns `toast`: the message to show (empty string when hidden), and `showToast(message)`.
 */
export function useToast() {
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  const showToast = useCallback((message: string) => {
    if (timer.current !== null) clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(''), TOAST_DURATION_MS);
  }, []);

  return { toast, showToast };
}
