import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './primitives/Text';
import { colors, spacing } from '../theme';

interface ListRowProps {
  title: string;
  titleFont?: 'display' | 'body';
  titleLines?: number;
  titleAccessory?: ReactNode;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  size?: 'large' | 'regular';
  onPress?: () => void;
  testID?: string;
}

/**
 * One row of a `List`: optional leading element (e.g. an avatar), a title with an
 * optional accessory next to it (e.g. the owner's crown), an optional subtitle, and optional
 * trailing content (e.g. a chevron) (REF-001, reusable component convention).
 *
 * The row is tappable only when `onPress` is given; otherwise it is plain content.
 *
 * @param titleFont `display` for serif titles such as group names, `body` for names in a list.
 * @param titleLines Number of lines before a long title is cut off; 1 by default.
 * @param size `large` for roomy rows (group list), `regular` for compact rows (member list).
 */
export function ListRow({
  title,
  titleFont = 'body',
  titleLines = 1,
  titleAccessory,
  subtitle,
  leading,
  trailing,
  size = 'regular',
  onPress,
  testID,
}: ListRowProps) {
  const isTappable = onPress !== undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={!isTappable}
      accessibilityRole={isTappable ? 'button' : undefined}
      style={({ pressed }) => [styles.row, styles[size], pressed && styles.pressed]}
      testID={testID}
    >
      {leading}
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text
            font={titleFont}
            size={titleFont === 'body' ? 'lg' : undefined}
            style={[styles.titleText, titleFont === 'display' && styles.displayTitle]}
            numberOfLines={titleLines}
          >
            {title}
          </Text>
          {titleAccessory}
        </View>
        {subtitle !== undefined && <Text size="sm" color={colors.textMuted}>{subtitle}</Text>}
      </View>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  large: { paddingVertical: spacing.md + 4 },
  regular: { minHeight: 56, paddingVertical: spacing.sm },
  pressed: { backgroundColor: colors.surfaceAlt },
  text: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  titleText: { flexShrink: 1 },
  displayTitle: { fontSize: 26, lineHeight: 32 },
});
