import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { colors, fonts, spacing } from '../../theme';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

/**
 * Message for a screen or list with nothing to show yet, in the poster style: italic serif
 * title, muted explanation, optional action below (REF-001, reusable component convention).
 */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <View style={styles.base} testID="empty-state">
      <Text size="lg" style={styles.title}>{title}</Text>
      {description !== undefined && <Text color={colors.textMuted}>{description}</Text>}
      {action !== undefined && <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { gap: spacing.sm },
  title: { fontFamily: fonts.displayItalic },
  action: { marginTop: spacing.sm },
});
