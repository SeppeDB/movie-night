import { AppState } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { NotificationSetting } from './NotificationSetting';
import { areNotificationsOn, turnOffNotifications, turnOnNotifications } from '../services/pushService';

jest.mock('../services/pushService', () => ({
  areNotificationsOn: jest.fn(),
  turnOffNotifications: jest.fn(),
  turnOnNotifications: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const isOn = jest.mocked(areNotificationsOn);
const turnOff = jest.mocked(turnOffNotifications);
const turnOn = jest.mocked(turnOnNotifications);
const setting = () => screen.getByRole('switch', { name: 'Notifications' });
const show = async (on: boolean | null) => {
  isOn.mockResolvedValue(on);
  await render(<NotificationSetting />);
  await act(async () => {});
};

describe('NotificationSetting (Story_030)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    isOn.mockReset();
    turnOff.mockReset().mockResolvedValue(undefined);
    turnOn.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('turns notifications off and on again (AC2, AC3)', async () => {
    await show(true);
    expect(setting()).toBeChecked();

    isOn.mockResolvedValue(false);
    await fireEvent.press(setting());
    expect(turnOff).toHaveBeenCalledTimes(1);
    expect(setting()).not.toBeChecked();

    isOn.mockResolvedValue(true);
    await fireEvent.press(setting());
    expect(turnOn).toHaveBeenCalledTimes(1);
    expect(setting()).toBeChecked();
  });

  it('shows the new position at once, and ignores taps while busy', async () => {
    let finish: () => void = () => {};
    turnOff.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await show(true);

    await fireEvent.press(setting());
    expect(setting()).not.toBeChecked();
    expect(setting()).toBeDisabled();
    await fireEvent.press(setting());
    expect(turnOff).toHaveBeenCalledTimes(1);
    expect(turnOn).not.toHaveBeenCalled();

    isOn.mockResolvedValue(false);
    await act(async () => finish());
    expect(setting()).toBeEnabled();
  });

  it('goes back with a message when it fails (AC6), and clears the message on the next try', async () => {
    turnOff.mockRejectedValueOnce(new Error('No connection'));
    await show(true);

    await fireEvent.press(setting());
    expect(setting()).toBeChecked();
    expect(screen.getByText(/Check your connection/)).toBeTruthy();

    await fireEvent.press(setting());
    expect(screen.queryByText(/Check your connection/)).toBeNull();
  });

  it("stays off after refusing Android's question (AC4)", async () => {
    await show(false);
    await fireEvent.press(setting());

    expect(setting()).not.toBeChecked();
    expect(screen.queryByText(/Check your connection/)).toBeNull();
  });

  it('looks again when the user returns to the app (AC5)', async () => {
    const remove = jest.fn();
    // Only `remove` of the subscription is used
    const listen = jest.spyOn(AppState, 'addEventListener').mockClear().mockReturnValue({ remove } as never);
    await show(false);

    isOn.mockResolvedValue(true);
    await act(async () => listen.mock.calls[0][1]('active'));
    expect(setting()).toBeChecked();

    await screen.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('shows nothing where notifications are not supported (AC7)', async () => {
    await show(null);

    expect(screen.queryByText('Notifications')).toBeNull();
  });
});
