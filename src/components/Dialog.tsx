import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { StyledButton } from './StyledButton';
import { Text } from './primitives/Text';
import { colors, radius, spacing } from '../theme';

interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation dialog over a dimmed backdrop, with a confirm button above Cancel.
 *
 * Draws edge-to-edge on Android so the backdrop also covers the status and navigation
 * bars (Story_001, AC5).
 */
export function Dialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'default',
  isLoading = false,
  onConfirm,
  onCancel,
}: DialogProps) {
  return (
    <Modal
      visible={visible}
      aria-label={title}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.container}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={styles.card} accessibilityRole="alert" testID="dialog">
          <Text font="display" style={styles.title} accessibilityRole="header">{title}</Text>
          {message !== undefined && <Text color={colors.textMuted}>{message}</Text>}
          <View style={styles.actions}>
            <StyledButton
              label={confirmLabel}
              variant={variant === 'danger' ? 'danger' : 'primary'}
              onPress={onConfirm}
              isLoading={isLoading}
              arrow={false}
              testID="dialog-confirm"
            />
            <StyledButton label={cancelLabel} variant="ghost" onPress={onCancel} testID="dialog-cancel" />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.overlay },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { fontSize: 26, lineHeight: 32 },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
