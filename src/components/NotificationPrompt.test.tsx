import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { NotificationPrompt } from './NotificationPrompt';
import { askForNotifications, rememberAsked, shouldAskForNotifications } from '../services/pushService';

jest.mock('../services/pushService', () => ({
  shouldAskForNotifications: jest.fn(),
  rememberAsked: jest.fn(),
  askForNotifications: jest.fn(),
}));

const shouldAsk = jest.mocked(shouldAskForNotifications);
const remember = jest.mocked(rememberAsked);
const ask = jest.mocked(askForNotifications);
const show = async () => {
  await render(<NotificationPrompt />);
  await act(async () => {});
};

describe('NotificationPrompt (Story_023)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    shouldAsk.mockReset().mockResolvedValue(true);
    remember.mockReset().mockResolvedValue(undefined);
    ask.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("explains first, and only then shows Android's question (BR-NOTIFY-005)", async () => {
    await show();
    expect(screen.getByText('Movie Night tells you when the voting in your group starts.')).toBeTruthy();
    expect(ask).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('dialog-confirm'));

    expect(remember).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('remembers "Not now" and does not ask Android (AC3)', async () => {
    await show();
    await fireEvent.press(screen.getByTestId('dialog-cancel'));

    expect(remember).toHaveBeenCalledTimes(1);
    expect(ask).not.toHaveBeenCalled();
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('shows nothing when it should not ask, or cannot find out', async () => {
    shouldAsk.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('Keystore unavailable'));

    await show();
    expect(screen.queryByTestId('dialog')).toBeNull();
    await show();
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('closes when turning on fails', async () => {
    ask.mockRejectedValue(new Error('No connection'));
    await show();

    await fireEvent.press(screen.getByTestId('dialog-confirm'));

    expect(screen.queryByTestId('dialog')).toBeNull();
  });
});
