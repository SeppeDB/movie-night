import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { getGroup, removeMember, transferOwnership } from '../../../../src/services/groupService';
import { useAuthStore } from '../../../../src/state/useAuthStore';
import { useCachedData } from '../../../../src/hooks/useCachedData';
import { useToast } from '../../../../src/hooks/useToast';
import type { GroupMember } from '../../../../src/types/Group';
import { AnnouncedText } from '../../../../src/components/primitives/AnnouncedText';
import { Avatar } from '../../../../src/components/primitives/Avatar';
import { Icon } from '../../../../src/components/primitives/Icon';
import { Text } from '../../../../src/components/primitives/Text';
import { Toast } from '../../../../src/components/primitives/Toast';
import { AppBar } from '../../../../src/components/AppBar';
import { BottomSheet } from '../../../../src/components/BottomSheet';
import { Dialog } from '../../../../src/components/Dialog';
import { ErrorState } from '../../../../src/components/ErrorState';
import { List } from '../../../../src/components/List';
import { ListRow } from '../../../../src/components/ListRow';
import { LoadingState } from '../../../../src/components/LoadingState';
import { PageContent } from '../../../../src/components/PageContent';
import { SheetOption } from '../../../../src/components/SheetOption';
import { whenOnline } from '../../../../src/utils/whenOnline';
import { colors, spacing } from '../../../../src/theme';

type Action = 'transfer' | 'remove';

/**
 * Members of a group, with the owner's crown (REF-002). The owner taps a member to make them owner or to
 * remove them. The sheet and dialog keep their content while they close (as in D-4). Shares its saved data with the group page, so it can be read offline too (Story_007).
 */
export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const insets = useSafeAreaInsets();
  const loadGroup = useCallback(() => getGroup(id), [id]);
  const { data: group, error, reload } = useCachedData(`group:${id}`, loadGroup);
  const [selectedMember, setSelectedMember] = useState<GroupMember | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [action, setAction] = useState<Action>('transfer');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { toast, showToast } = useToast();

  const isTransfer = action === 'transfer';
  const isOwner = group !== null && group.ownerId === currentUserId;
  const memberName = selectedMember?.name ?? 'this member';

  const openMember = (member: GroupMember) => {
    setSelectedMember(member);
    setIsSheetOpen(true);
  };

  const askConfirm = (next: Action) => {
    setIsSheetOpen(false);
    setAction(next);
    setIsDialogOpen(true);
  };

  const handleConfirm = async () => {
    if (selectedMember === null) return;
    setIsBusy(true);
    try {
      if (isTransfer) {
        await transferOwnership(id, selectedMember.id);
        showToast(`${memberName} is now the owner`);
      } else {
        await removeMember(id, selectedMember.id);
        showToast(`${memberName} was removed`);
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setIsDialogOpen(false);
      setIsBusy(false);
      // Also after a refusal, because the list was out of date then (R-92). Not awaited: a dialog opened
      // meanwhile would stay locked until the group is loaded (D-10)
      reload();
    }
  };

  // Closing while busy would look like cancelling, but the action goes on (R-42)
  const handleCancel = () => {
    if (!isBusy) setIsDialogOpen(false);
  };

  return (
    <View style={styles.page}>
      <AppBar title="Members" showBack />
      <PageContent bottomSpace={spacing.xl + insets.bottom} onRefresh={async () => { await reload(); }}>
        {group === null ? (
          error !== '' ? <ErrorState message={error} onRetry={reload} /> : <LoadingState />
        ) : (
          <>
            {error !== '' && <AnnouncedText color={colors.danger}>{error}</AnnouncedText>}
            <List>
              {group.members.map((member) => {
                const canManage = isOwner && member.id !== currentUserId;
                return (
                  <ListRow
                    key={member.id}
                    title={member.name}
                    leading={<Avatar name={member.name} size="sm" />}
                    titleAccessory={
                      <>
                        {member.id === group.ownerId && (
                          <MaterialCommunityIcons
                            name="crown"
                            size={18}
                            color={colors.primary}
                            accessibilityRole="image"
                            accessibilityLabel="Owner"
                            testID="owner-crown"
                          />
                        )}
                        {member.id === currentUserId && (
                          <Text size="sm" color={colors.textMuted} style={styles.you}>you</Text>
                        )}
                      </>
                    }
                    trailing={canManage ? <Icon name="chevron-forward" size={20} color={colors.textMuted} /> : undefined}
                    onPress={canManage ? () => whenOnline(() => openMember(member), showToast) : undefined}
                    testID={`member-${member.id}`}
                  />
                );
              })}
            </List>
          </>
        )}
      </PageContent>

      <BottomSheet visible={isSheetOpen} onClose={() => setIsSheetOpen(false)} title={memberName}>
        <List>
          <SheetOption
            icon={<MaterialCommunityIcons name="crown-outline" size={26} color={colors.primary} />}
            title="Make owner"
            onPress={() => askConfirm('transfer')}
            testID="make-owner-option"
          />
          <SheetOption
            icon={<Icon name="person-remove-outline" size={26} color={colors.danger} />}
            title="Remove from group"
            variant="danger"
            onPress={() => askConfirm('remove')}
            testID="remove-member-option"
          />
        </List>
      </BottomSheet>

      <Dialog
        visible={isDialogOpen}
        title={isTransfer ? `Make ${memberName} the owner?` : `Remove ${memberName}?`}
        message={isTransfer ? "You won't be able to manage this group anymore." : 'They can rejoin with the invite code.'}
        confirmLabel={isTransfer ? 'Make owner' : 'Remove'}
        variant={isTransfer ? 'default' : 'danger'}
        isLoading={isBusy}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />

      <Toast visible={toast !== ''} message={toast} bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  you: { marginLeft: 'auto' },
});
