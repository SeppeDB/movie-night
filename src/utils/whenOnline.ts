import { OFFLINE_ERROR } from '../services/errors';
import { useConnectivityStore } from '../state/useConnectivityStore';

/**
 * Runs an action that needs internet, or tells the user why it can't now (Story_006, AC3). For
 * buttons that open a form, a dialog or another screen, so the user hears it before filling anything in.
 */
export function whenOnline(action: () => void, showMessage: (message: string) => void): void {
  if (useConnectivityStore.getState().isOnline) action();
  else showMessage(OFFLINE_ERROR);
}
