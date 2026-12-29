import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { useToast } from '../../../src/hooks/useToast';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { Avatar } from '../../../src/components/primitives/Avatar';
import { InputField } from '../../../src/components/primitives/InputField';
import { Toast } from '../../../src/components/primitives/Toast';
import { StyledButton } from '../../../src/components/StyledButton';
import { AppBar } from '../../../src/components/AppBar';
import { NotificationSetting } from '../../../src/components/NotificationSetting';
import { FilmSourceNotice } from '../../../src/components/FilmSourceNotice';
import { PageContent } from '../../../src/components/PageContent';
import { colors, spacing } from '../../../src/theme';

const MAX_NAME_LENGTH = 40;

/**
 * Settings tab: the user's profile, where they can change their display name, notifications on this
 * phone, and logging out (Story_030). Uses the shared toast hook (REF-001).
 */
export default function SettingsScreen() {
  const { user, logout, updateName } = useAuthStore();
  const [name, setName] = useState(user?.name ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { toast, showToast } = useToast();

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  const trimmed = name.trim();
  const hasChanges = trimmed !== (user?.name ?? '');

  const handleSave = async () => {
    if (trimmed === '') {
      setError('Your name cannot be empty.');
      return;
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      setError(`Keep it under ${MAX_NAME_LENGTH} characters.`);
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      await updateName(trimmed);
      showToast('Name saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your name.');
    } finally {
      setIsSaving(false);
    }
  };

  // Not while the name is being saved: the answer to that would store the login again (R-79)
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <View style={styles.page}>
      <AppBar title="Movie Night" />
      <PageContent>
        <View style={styles.header}>
          <Avatar name={user?.name} size="lg" />
          <View style={styles.headerText}>
            <Text font="display" style={styles.name} numberOfLines={2}>{user?.name ?? ''}</Text>
            <Text color={colors.textMuted} numberOfLines={1}>{user?.email ?? ''}</Text>
          </View>
        </View>

        <Stack gap="md">
          <InputField
            label="Display name"
            value={name}
            onChangeText={setName}
            error={error !== '' ? error : undefined}
            testID="name-input"
          />
          <Text size="sm" color={colors.textMuted}>This is the name the other members of your groups see.</Text>
          {hasChanges && (
            <StyledButton label="Save name" onPress={handleSave} isLoading={isSaving} testID="save-name-button" />
          )}
        </Stack>

        <NotificationSetting />

        <StyledButton
          label="Log out"
          variant="secondary"
          onPress={() => { handleLogout(); }}
          isLoading={isLoggingOut || isSaving}
          testID="logout-button"
        />

        <Stack gap="sm">
          <Text size="sm" weight="medium" color={colors.textMuted}>about</Text>
          <FilmSourceNotice />
        </Stack>
      </PageContent>

      <Toast visible={toast !== ''} message={toast} variant="success" />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md + 4 },
  headerText: { flex: 1, gap: 4 },
  name: { fontSize: 32, lineHeight: 40 },
});
