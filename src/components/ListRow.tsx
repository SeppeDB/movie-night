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
  isBusy?: boolean;
  testID?: string;
}

/**
 * One row of a `List`: optional leading element (e.g. an avatar), a title with an
 * optional accessory next to it (e.g. the owner's crown), an optional subtitle, and optional
 * trailing content (e.g. a chevron) (REF-001, reusable component convention).
 *
 * The row is tappable only when `onPress` is given; otherwise it is plain content, so that a
 * button in `trailing` is not announced as part of a disabled button (Story_026). Screen readers
 * then read the title, accessory and subtitle as one item. They always skip `leading`, which is
 * decoration (code review R-43).
 *
 * @param titleFont `display` for serif titles such as group names, `body` for names in a list.
 * @param titleLines Number of lines before a long title is cut off; 1 by default.
 * @param size `large` for roomy rows (group list), `regular` for compact rows (member list).
 * @param isBusy Tells screen readers that a tapped row is being handled (R-88).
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
  isBusy = false,
  testID,
}: ListRowProps) {
  const content = (
    <>
      {leading !== undefined && <View aria-hidden>{leading}</View>}
      <View style={styles.text} accessible={onPress === undefined}>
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
    </>
  );

  if (onPress === undefined) {
    return <View style={[styles.row, styles[size]]} testID={testID}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      aria-busy={isBusy}
      style={({ pressed }) => [styles.row, styles[size], pressed && styles.pressed]}
      testID={testID}
    >
      {content}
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
