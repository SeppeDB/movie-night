/**
 * Web version: uses the browser's own signal (Story_006, ADR008). NetInfo would check the root of the
 * website's domain, which on GitHub Pages isn't this app, and could wrongly say "offline".
 *
 * @returns A function that stops watching.
 */
export function watchConnection(onChange: (isOnline: boolean) => void): () => void {
  const update = () => onChange(navigator.onLine);
  update();
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  return () => {
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
  };
}
