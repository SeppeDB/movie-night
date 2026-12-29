import { StyleSheet, View } from 'react-native';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';
import { useConnectivityStore } from '../state/useConnectivityStore';
import { colors, spacing } from '../theme';

/**
 * Says that the phone is offline, as long as that lasts (Story_006, BR-OFFLINE-001). Part of the app
 * bar, so it is on every screen; the login screen has its own.
 *
 * The outer view is always there: a screen reader only reads out text that appears inside it.
 */
export function OfflineBanner() {
  const isOnline = useConnectivityStore((state) => state.isOnline);

  return (
    <View accessibilityLiveRegion="polite">
      {!isOnline && (
        <View style={styles.banner} testID="offline-banner">
          <Icon name="cloud-offline-outline" size={18} color={colors.primary} />
          <Text size="sm" weight="medium">You&apos;re offline</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceAlt,
  },
});
