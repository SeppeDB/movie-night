import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { createGroup, getMyGroups, joinGroup } from '../../../src/services/groupService';
import { useCachedData } from '../../../src/hooks/useCachedData';
import { useToast } from '../../../src/hooks/useToast';
import { Stack } from '../../../src/components/primitives/Stack';
import { Icon } from '../../../src/components/primitives/Icon';
import { InputField } from '../../../src/components/primitives/InputField';
import { Toast } from '../../../src/components/primitives/Toast';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { StyledButton } from '../../../src/components/StyledButton';
import { PosterTitle } from '../../../src/components/PosterTitle';
import { PageContent } from '../../../src/components/PageContent';
import { memberCountLabel } from '../../../src/utils/format';
import { whenOnline } from '../../../src/utils/whenOnline';
import { LoadingState } from '../../../src/components/LoadingState';
import { ErrorState } from '../../../src/components/ErrorState';
import { List } from '../../../src/components/List';
import { ListRow } from '../../../src/components/ListRow';
import { AppBar } from '../../../src/components/AppBar';
import { Fab } from '../../../src/components/Fab';
import { BottomSheet } from '../../../src/components/BottomSheet';
import { SheetOption } from '../../../src/components/SheetOption';
import { colors, spacing } from '../../../src/theme';

type Sheet = 'choose' | 'create' | 'join';

const sheetTitles: Record<Sheet, string> = {
  choose: 'New group',
  create: 'Start a group',
  join: 'Join with a code',
};

/**
 * Groups tab: lists the user's groups and opens the "+" sheet to start or join one.
 * Built from the shared components (REF-001). Offline it shows the groups that were loaded last
 * (Story_007), and "+" says that it needs a connection (Story_006).
 *
 * Closing the sheet leaves its content as it is, so nothing changes while it slides away
 * (test defect D-4). Opening it again starts with an empty form.
 */
export default function GroupsScreen() {
  const { data: groups, error: loadError, reload } = useCachedData('groups', getMyGroups);
  const { toast, showToast } = useToast();
  const [sheet, setSheet] = useState<Sheet>('choose');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [value, setValue] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // A tapped notification can open a group while the sheet is open (R-68)
  useFocusEffect(useCallback(() => () => setIsSheetOpen(false), []));

  const openSheet = (next: Sheet) => {
    setSheet(next);
    setIsSheetOpen(true);
    setValue('');
    setFormError('');
  };

  const closeSheet = () => setIsSheetOpen(false);

  const handleSubmit = async () => {
    const trimmed = value.trim();
    if (trimmed === '') {
      setFormError(sheet === 'create' ? 'Give your group a name.' : 'Enter an invite code.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    try {
      const group = sheet === 'create' ? await createGroup(trimmed) : await joinGroup(trimmed);
      closeSheet();
      router.push({ pathname: '/group/[id]', params: { id: group.id } });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.page}>
      <AppBar title="Movie Night" />
      <PageContent bottomSpace={FAB_CLEARANCE}>
        <PosterTitle lines={['Your', 'groups']} />

        {loadError !== '' && <ErrorState message={loadError} onRetry={reload} />}
        {groups === null ? (
          loadError === '' && <LoadingState />
        ) : groups.length === 0 ? (
          <EmptyState title="No groups yet." description="Tap + to start one, or join a friend's with their invite code." />
        ) : (
          <List>
            {groups.map((group) => (
              <ListRow
                key={group.id}
                title={group.name}
                titleFont="display"
                subtitle={memberCountLabel(group.memberCount)}
                trailing={<Icon name="chevron-forward" size={20} color={colors.textMuted} />}
                size="large"
                onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}
                testID={`group-${group.id}`}
              />
            ))}
          </List>
        )}
      </PageContent>

      <Fab
        icon="add"
        onPress={() => whenOnline(() => openSheet('choose'), showToast)}
        accessibilityLabel="Start or join a group"
        testID="fab"
      />
      <Toast visible={toast !== ''} message={toast} variant="error" bottomInset={FAB_CLEARANCE - spacing.lg} />

      <BottomSheet visible={isSheetOpen} onClose={closeSheet} title={sheetTitles[sheet]}>
        {sheet === 'choose' ? (
          <List>
            <SheetOption
              icon={<Icon name="add-circle-outline" size={28} color={colors.primary} />}
              title="Start a group"
              subtitle="Create a group and invite your friends"
              onPress={() => openSheet('create')}
              testID="start-group-option"
            />
            <SheetOption
              icon={<Icon name="enter-outline" size={28} color={colors.primary} />}
              title="Join with a code"
              subtitle="Got an invite code from a friend?"
              onPress={() => openSheet('join')}
              testID="join-group-option"
            />
          </List>
        ) : (
          <Stack gap="lg">
            <InputField
              label={sheet === 'create' ? 'Group name' : 'Invite code'}
              value={value}
              onChangeText={setValue}
              placeholder={sheet === 'create' ? 'Friday film club' : 'KX7P2Q'}
              error={formError !== '' ? formError : undefined}
              testID="group-input"
            />
            <Stack gap="sm">
              <StyledButton
                label={sheet === 'create' ? 'Create group' : 'Join group'}
                onPress={handleSubmit}
                isLoading={isSubmitting}
                testID="group-submit-button"
              />
              <StyledButton label="Back" variant="ghost" onPress={() => openSheet('choose')} testID="sheet-back-button" />
            </Stack>
          </Stack>
        )}
      </BottomSheet>
    </View>
  );
}

const FAB_CLEARANCE = 96;

const styles = StyleSheet.create({
  page: { flex: 1 },
});
