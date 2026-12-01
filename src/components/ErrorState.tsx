import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';
import { colors } from '../theme';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

/**
 * Error message for a screen whose data could not be loaded, with an optional
 * "Try again" button (REF-001, reusable component convention).
 *
 * @param onRetry When given, a secondary "Try again" button calls it.
 */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <Stack gap="md">
      <Text color={colors.danger} testID="error-message">{message}</Text>
      {onRetry !== undefined && (
        <StyledButton label="Try again" variant="secondary" onPress={onRetry} testID="retry-button" />
      )}
    </Stack>
  );
}
