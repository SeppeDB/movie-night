import { StyleSheet, View } from 'react-native';
import { Spinner } from './primitives/Spinner';
import { colors, spacing } from '../theme';

/**
 * Centred loading spinner shown while a screen's data loads (REF-001, reusable component convention).
 * Screen readers call it "Loading" (Story_029).
 */
export function LoadingState() {
  return (
    <View
      style={styles.centered}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      testID="loading-state"
    >
      <Spinner size="large" color={colors.primary} testID="loading-spinner" />
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { paddingVertical: spacing.xl, alignItems: 'center' },
});
