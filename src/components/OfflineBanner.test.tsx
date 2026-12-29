import { act, render, screen } from '@testing-library/react-native';
import { AppBar } from './AppBar';
import { useConnectivityStore } from '../state/useConnectivityStore';

const goOnline = (isOnline: boolean) => act(async () => useConnectivityStore.setState({ isOnline }));

describe('Offline banner (Story_006)', () => {
  it('is in the app bar while offline, and disappears by itself (AC1, AC2)', async () => {
    await render(<AppBar title="Movie Night" />);
    expect(screen.queryByText("You're offline")).toBeNull();

    await goOnline(false);
    expect(screen.getByText("You're offline")).toBeTruthy();

    await goOnline(true);
    expect(screen.queryByText("You're offline")).toBeNull();
  });
});
