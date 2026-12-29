import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Text } from './primitives/Text';
import { useNotificationSetting } from '../hooks/useNotificationSetting';
import { colors, spacing } from '../theme';

/**
 * Turns notifications on this phone on or off (Story_030). Shows nothing where they aren't
 * supported, such as in the browser (BR-SETTINGS-007).
 *
 * The whole row is the switch, so it is easy to tap and a screen reader reads it as one.
 */
export function NotificationSetting() {
  const { isOn, isBusy, error, toggle } = useNotificationSetting();
  if (isOn === null) return null;

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => { toggle(); }}
        disabled={isBusy}
        accessibilityRole="switch"
        accessibilityLabel="Notifications"
        accessibilityHint="When the voting in your group starts."
        accessibilityState={{ checked: isOn, busy: isBusy, disabled: isBusy }}
        testID="notification-switch"
        style={styles.row}
      >
        <View style={styles.text}>
          <Text weight="medium">Notifications</Text>
          <Text size="sm" color={colors.textMuted}>When the voting in your group starts.</Text>
        </View>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Switch
            value={isOn}
            trackColor={{ false: colors.border, true: colors.primaryPressed }}
            thumbColor={isOn ? colors.primary : colors.textMuted}
          />
        </View>
      </Pressable>
      <View accessibilityLiveRegion="polite">
        {error !== '' && <Text size="sm" color={colors.danger}>{error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  text: { flex: 1, gap: 4 },
});
