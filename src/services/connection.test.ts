import NetInfo from '@react-native-community/netinfo';
import { watchConnection } from './connection';
import { watchConnection as watchInBrowser } from './connection.web';

describe('watchConnection (Story_006)', () => {
  it.each([
    ['wifi', true, true, true],
    ['wifi', true, null, true],
    ['wifi', true, false, false],
    ['none', false, false, false],
    ['unknown', false, false, true],
  ])('type: %s, connected: %s, internet: %s → online: %s', (type, isConnected, isInternetReachable, expected) => {
    const onChange = jest.fn();
    watchConnection(onChange);
    // `never`: only the fields that are used are imitated
    jest.mocked(NetInfo.addEventListener).mock.lastCall?.[0]({ type, isConnected, isInternetReachable } as never);

    expect(onChange).toHaveBeenLastCalledWith(expected);
  });

  it("follows the browser's own signal on the web, until it is stopped", () => {
    const listeners = new Map<string, () => void>();
    const browser = {
      addEventListener: (type: string, listener: () => void) => { listeners.set(type, listener); },
      removeEventListener: (type: string) => { listeners.delete(type); },
    };
    Object.assign(globalThis.window, browser);
    const setOnline = (value: boolean) =>
      Object.defineProperty(globalThis.navigator, 'onLine', { value, configurable: true });
    const onChange = jest.fn();

    setOnline(true);
    const stop = watchInBrowser(onChange);
    expect(onChange).toHaveBeenLastCalledWith(true);
    setOnline(false);
    listeners.get('offline')?.();
    expect(onChange).toHaveBeenLastCalledWith(false);
    setOnline(true);
    listeners.get('online')?.();
    expect(onChange).toHaveBeenLastCalledWith(true);

    stop();
    expect(listeners.size).toBe(0);
  });
});
