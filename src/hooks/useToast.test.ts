import { act, renderHook } from '@testing-library/react-native';
import { useToast } from './useToast';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useToast (REF-001)', () => {
  it('shows a message and hides it after 2.5 seconds', async () => {
    const { result } = await renderHook(() => useToast());

    await act(async () => result.current.showToast('Name saved'));
    expect(result.current.toast).toBe('Name saved');

    await act(async () => jest.advanceTimersByTime(2500));
    expect(result.current.toast).toBe('');
  });

  it('restarts the timer when a new message replaces the current one', async () => {
    const { result } = await renderHook(() => useToast());

    await act(async () => result.current.showToast('First'));
    await act(async () => jest.advanceTimersByTime(2000));
    await act(async () => result.current.showToast('Second'));
    await act(async () => jest.advanceTimersByTime(2000));
    expect(result.current.toast).toBe('Second');

    await act(async () => jest.advanceTimersByTime(500));
    expect(result.current.toast).toBe('');
  });
});
