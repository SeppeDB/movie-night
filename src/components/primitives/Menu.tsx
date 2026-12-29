import { Modal, View, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { colors, layout, radius, spacing } from '../../theme';

interface MenuItem {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'danger';
  testID?: string;
}

interface MenuProps {
  items: MenuItem[];
  visible: boolean;
  onClose: () => void;
}

/**
 * Overflow (⋮) menu that drops down from the right side of the app bar.
 *
 * Draws edge-to-edge on Android, so the menu is offset by the top safe-area inset
 * to stay directly below the app bar (Story_001, AC5).
 */
export function Menu({ items, visible, onClose }: MenuProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      aria-label="Menu"
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable onPress={onClose} style={styles.overlay} accessibilityRole="button" accessibilityLabel="Close menu" />
      <View style={[styles.anchor, { top: MENU_TOP + insets.top }]}>
        <View style={styles.menu} accessibilityRole="menu">
          {items.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => {
                onClose();
                item.onPress();
              }}
              accessibilityRole="menuitem"
              testID={item.testID}
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
            >
              <Text size="md" weight="medium" color={item.variant === 'danger' ? colors.danger : colors.text}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const MENU_TOP = layout.appBarHeight - 4;

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  anchor: {
    position: 'absolute',
    top: MENU_TOP,
    left: 0,
    right: 0,
    width: '100%',
    maxWidth: layout.maxBarWidth,
    alignSelf: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.sm,
    pointerEvents: 'box-none',
  },
  menu: {
    minWidth: 200,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
  },
  menuItem: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md },
  menuItemPressed: { backgroundColor: colors.surface },
});
