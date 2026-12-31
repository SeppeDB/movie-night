import { Pressable, StyleSheet } from 'react-native';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';
import { memberCountLabel } from '../utils/format';
import { colors, radius, spacing } from '../theme';

interface MembersButtonProps {
  count: number;
  onPress: () => void;
}

/** The number of members under a group's name, which opens the member list (REF-002). */
export function MembersButton({ count, onPress }: MembersButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
      testID="members-button"
    >
      <Text weight="medium" color={colors.textMuted}>{memberCountLabel(count)}</Text>
      <Icon name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    minHeight: 48,
    // The tap area is higher than the text, which would make the space below it look too big
    marginBottom: -spacing.lg,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
});
