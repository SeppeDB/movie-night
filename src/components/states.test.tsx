import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoadingState } from './LoadingState';
import { ErrorState } from './ErrorState';
import { EmptyState } from './primitives/EmptyState';
import { colors } from '../theme';

describe('LoadingState (REF-001)', () => {
  it('shows a large spinner in the accent colour', async () => {
    await render(<LoadingState />);

    const spinner = screen.getByTestId('loading-spinner');
    expect(spinner.props.size).toBe('large');
    expect(spinner.props.color).toBe(colors.primary);
  });
});

describe('ErrorState (REF-001)', () => {
  it('shows the message and a Try again button that retries', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState message="Could not load your groups." onRetry={onRetry} />);

    expect(screen.getByText('Could not load your groups.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('retry-button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows no button when retrying is not possible', async () => {
    await render(<ErrorState message="This group does not exist." />);

    expect(screen.queryByTestId('retry-button')).toBeNull();
  });
});

describe('EmptyState (REF-001)', () => {
  it('shows the title, the explanation and an optional action', async () => {
    await render(
      <EmptyState title="No groups yet." description="Tap + to start one." action={<Text>Action</Text>} />
    );

    expect(screen.getByText('No groups yet.')).toBeTruthy();
    expect(screen.getByText('Tap + to start one.')).toBeTruthy();
    expect(screen.getByText('Action')).toBeTruthy();
  });
});
