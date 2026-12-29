import { Stack } from './primitives/Stack';
import { AnnouncedText } from './primitives/AnnouncedText';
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
      <AnnouncedText color={colors.danger} testID="error-message">{message}</AnnouncedText>
      {onRetry !== undefined && (
        <StyledButton label="Try again" variant="secondary" onPress={onRetry} testID="retry-button" />
      )}
    </Stack>
  );
}
