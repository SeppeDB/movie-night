import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  deleteGroup,
  getGroup,
  leaveGroup,
  newInviteCode,
  renameGroup,
} from '../../../src/services/groupService';
import { endVoting, removeSuggestion, startNewNight, startVoting } from '../../../src/services/movieNightService';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { useCachedData } from '../../../src/hooks/useCachedData';
import { useMovieNight } from '../../../src/hooks/useMovieNight';
import { useToast } from '../../../src/hooks/useToast';
import type { Suggestion } from '../../../src/types/MovieNight';
import { Stack } from '../../../src/components/primitives/Stack';
import { AnnouncedText } from '../../../src/components/primitives/AnnouncedText';
import { Text } from '../../../src/components/primitives/Text';
import { InputField } from '../../../src/components/primitives/InputField';
import { Menu } from '../../../src/components/primitives/Menu';
import { Toast } from '../../../src/components/primitives/Toast';
import { AppBar } from '../../../src/components/AppBar';
import { IconButton } from '../../../src/components/IconButton';
import { Dialog } from '../../../src/components/Dialog';
import { BottomSheet } from '../../../src/components/BottomSheet';
import { StyledButton } from '../../../src/components/StyledButton';
import { PosterTitle } from '../../../src/components/PosterTitle';
import { MembersButton } from '../../../src/components/MembersButton';
import { MovieNightSection } from '../../../src/components/MovieNightSection';
import { NotificationPrompt } from '../../../src/components/NotificationPrompt';
import { PageContent } from '../../../src/components/PageContent';
import { inviteMessage, unfinishedVotersLabel } from '../../../src/utils/format';
import { whenOnline } from '../../../src/utils/whenOnline';
import { LoadingState } from '../../../src/components/LoadingState';
import { ErrorState } from '../../../src/components/ErrorState';
import { colors, spacing } from '../../../src/theme';

type Sheet = 'none' | 'invite' | 'rename';
type Confirm = 'none' | 'leave' | 'delete' | 'removeFilm' | 'startVoting' | 'endVoting' | 'newNight';

const NIGHT_DIALOGS: Confirm[] = ['removeFilm', 'startVoting', 'endVoting', 'newNight'];

/**
 * Group page: the group's movie night (Story_016), where the owner starts the voting (Story_017)
 * and can end it early (Story_020), and a new night after the result (Story_021), the ⋮ menu (invite,
 * rename, leave, delete), confirmation dialogs and toasts. The number of members opens the member list,
 * which has its own page, so the films stay within reach (REF-002).
 * The first time a member opens a group, the app asks for notifications (Story_023). Offline it shows what
 * was loaded last (Story_007), and changing something says that it needs a connection (Story_006).
 *
 * Content and toasts keep clear of Android's navigation bar using the bottom safe-area
 * inset, because this screen has no tab bar (Story_001, AC5).
 */
export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const insets = useSafeAreaInsets();
  const loadGroup = useCallback(() => getGroup(id), [id]);
  const { data: group, error, reload: reloadGroup, show: showGroup } = useCachedData(`group:${id}`, loadGroup);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [confirm, setConfirm] = useState<Confirm>('none');
  const [selectedFilm, setSelectedFilm] = useState<Suggestion | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [newName, setNewName] = useState('');
  const [renameError, setRenameError] = useState('');
  const [codeRenewed, setCodeRenewed] = useState(false);
  const { toast, showToast } = useToast();
  const { night, error: nightError, reload: reloadNight } = useMovieNight(id);

  // A dialog about the night no longer applies when another device ended it or started a new one (R-56, R-58)
  const nightId = night?.id;
  const nightPhase = night?.phase;
  useEffect(() => {
    setConfirm((current) => (NIGHT_DIALOGS.includes(current) ? 'none' : current));
  }, [nightId, nightPhase]);

  const refresh = async () => {
    await Promise.all([reloadGroup(), reloadNight()]);
  };

  // What was loaded before stays on the page when a refresh fails (code review R-38)
  const refreshError = night !== null ? error || nightError : '';

  const isOwner = group !== null && group.ownerId === currentUserId;
  const otherMembers = group?.members.filter((member) => member.id !== currentUserId) ?? [];
  const nextOwner = otherMembers[0];

  const ifOnline = (action: () => void) => whenOnline(action, showToast);

  const openInvite = () => {
    setCodeRenewed(false);
    setSheet('invite');
  };

  const openRename = () => {
    setNewName(group?.name ?? '');
    setRenameError('');
    setSheet('rename');
  };

  const openRemoveFilm = (film: Suggestion) => {
    setSelectedFilm(film);
    setConfirm('removeFilm');
  };

  const openEndVoting = () => {
    setConfirm('endVoting');
    // The dialog says how many members haven't finished, which may have changed meanwhile
    reloadNight();
  };

  /**
   * Shares the invite through the phone's own apps (Story_005, ADR007). The sheet stays open, because
   * Android doesn't tell whether the member shared or cancelled.
   */
  const shareInvite = async () => {
    // While a new code is being made, the current one is about to stop working (R-85)
    if (group === null || isBusy) return;
    try {
      await Share.share({ message: inviteMessage(group.name, group.inviteCode) });
    } catch (e) {
      // A browser reports cancelling as AbortError, and a second tap while sharing as InvalidStateError (R-86)
      if (e instanceof Error && ['AbortError', 'InvalidStateError'].includes(e.name)) return;
      setSheet('none');
      showToast(`Invite code: ${group.inviteCode}`);
    }
  };

  const handleNewCode = async () => {
    if (group === null) return;
    setIsBusy(true);
    try {
      const code = await newInviteCode(group.id);
      showGroup({ ...group, inviteCode: code });
      setCodeRenewed(true);
    } catch (e) {
      setSheet('none');
      showToast(e instanceof Error ? e.message : 'Could not make a new code.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRename = async () => {
    if (group === null) return;
    const trimmed = newName.trim();
    if (trimmed === '' || trimmed.length > 60) {
      setRenameError('Group names need 1 to 60 characters.');
      return;
    }
    setIsBusy(true);
    try {
      await renameGroup(group.id, trimmed);
      showGroup({ ...group, name: trimmed });
      setSheet('none');
      showToast('Group renamed');
    } catch (e) {
      setRenameError(e instanceof Error ? e.message : 'Could not rename the group.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirm = async () => {
    if (group === null) return;
    setIsBusy(true);
    try {
      if (confirm === 'leave') {
        await leaveGroup(group.id);
        setConfirm('none');
        router.replace('/');
      } else if (confirm === 'delete') {
        await deleteGroup(group.id);
        setConfirm('none');
        router.replace('/');
      } else if (confirm === 'removeFilm' && selectedFilm !== null) {
        await removeSuggestion(selectedFilm.id);
        // First the list, so the message doesn't appear while the film is still there (R-41)
        await reloadNight();
        setConfirm('none');
        showToast(`${selectedFilm.title} was removed`);
      } else if (confirm === 'startVoting' && night !== null) {
        await startVoting(night.id);
        await reloadNight();
        setConfirm('none');
        showToast('Voting has started');
      } else if (confirm === 'endVoting' && night !== null) {
        await endVoting(night.id);
        await reloadNight();
        setConfirm('none');
        showToast('Voting has ended');
      } else if (confirm === 'newNight' && night !== null) {
        await startNewNight(night.id);
        await reloadNight();
        setConfirm('none');
        showToast('New night started');
      }
    } catch (e) {
      setConfirm('none');
      // The page was out of date: the film is already gone, the voting has already started or ended,
      // there already is a new night, or someone else is the owner now (D-11, Story_017 AC5)
      if (NIGHT_DIALOGS.includes(confirm)) refresh();
      showToast(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setIsBusy(false);
    }
  };

  // Closing while busy would look like cancelling, but the action goes on (R-42)
  const handleCancel = () => {
    if (!isBusy) setConfirm('none');
  };

  const leaveMessage =
    otherMembers.length === 0
      ? "You're the last member. Leaving deletes the group."
      : isOwner && nextOwner !== undefined
        ? `${nextOwner.name} becomes the owner.`
        : 'You can rejoin later with the invite code.';

  const unfinishedVoters = night !== null ? night.memberCount - night.membersDone : 0;
  const endVotingMessage = [
    ...(unfinishedVoters > 0 ? [unfinishedVotersLabel(unfinishedVoters)] : []),
    'Only the votes given so far count.',
  ].join(' ');

  const dialogs: Record<Exclude<Confirm, 'none'>, { title: string; message?: string; label: string; danger: boolean }> = {
    leave: { title: `Leave ${group?.name ?? 'group'}?`, message: leaveMessage, label: 'Leave', danger: true },
    delete: { title: `Delete ${group?.name ?? 'group'}?`, message: "This can't be undone.", label: 'Delete', danger: true },
    removeFilm: {
      title: `Remove ${selectedFilm?.title ?? 'film'}?`,
      message: selectedFilm?.suggestedBy?.id === currentUserId ? 'You can suggest another film instead.' : undefined,
      label: 'Remove',
      danger: true,
    },
    startVoting: {
      title: 'Start voting?',
      message: "After this, films can't be added or removed.",
      label: 'Start voting',
      danger: false,
    },
    endVoting: { title: 'End voting?', message: endVotingMessage, label: 'End voting', danger: true },
    newNight: {
      title: 'Start a new night?',
      message: 'The films and votes of this night will be deleted.',
      label: 'New night',
      danger: false,
    },
  };
  const dialog = confirm !== 'none' ? dialogs[confirm] : null;

  const menuItems = [
    { label: 'Invite friends', onPress: openInvite, testID: 'menu-invite' },
    ...(isOwner ? [{ label: 'Rename group', onPress: () => ifOnline(openRename), testID: 'menu-rename' }] : []),
    { label: 'Leave group', variant: 'danger' as const, onPress: () => ifOnline(() => setConfirm('leave')), testID: 'menu-leave' },
    ...(isOwner ? [{ label: 'Delete group', variant: 'danger' as const, onPress: () => ifOnline(() => setConfirm('delete')), testID: 'menu-delete' }] : []),
  ];

  return (
    <View style={styles.page}>
      <AppBar
        showBack
        actions={
          group !== null ? (
            <IconButton
              icon="ellipsis-vertical"
              onPress={() => setMenuOpen(true)}
              accessibilityLabel="More options"
              testID="group-menu-button"
            />
          ) : undefined
        }
      />
      <PageContent bottomSpace={spacing.xl + insets.bottom} onRefresh={refresh}>
        {group === null ? (
          error !== '' ? <ErrorState message={error} onRetry={refresh} /> : <LoadingState />
        ) : (
          <>
            <Stack gap="sm">
              <PosterTitle lines={[group.name]} size="title" testID="group-title" />
              <MembersButton
                count={group.memberCount}
                onPress={() => router.push({ pathname: '/group/[id]/members', params: { id } })}
              />
            </Stack>

            {refreshError !== '' && <AnnouncedText color={colors.danger} testID="refresh-error">{refreshError}</AnnouncedText>}

            <MovieNightSection
              night={night}
              error={nightError}
              currentUserId={currentUserId}
              isOwner={isOwner}
              onRetry={reloadNight}
              onSuggest={() => ifOnline(() => router.push({ pathname: '/group/[id]/suggest', params: { id } }))}
              onRemove={(film) => ifOnline(() => openRemoveFilm(film))}
              onStartVoting={() => ifOnline(() => setConfirm('startVoting'))}
              onVote={() => ifOnline(() => router.push({ pathname: '/group/[id]/vote', params: { id } }))}
              onEndVoting={() => ifOnline(openEndVoting)}
              onNewNight={() => ifOnline(() => setConfirm('newNight'))}
            />
          </>
        )}
      </PageContent>

      <Menu visible={menuOpen} onClose={() => setMenuOpen(false)} items={menuItems} />

      <BottomSheet visible={sheet === 'invite'} onClose={() => setSheet('none')} title="Invite friends">
        {/* Read letter by letter, not as a word (Story_029) */}
        <Text
          font="display"
          style={styles.code}
          accessibilityLabel={(group?.inviteCode ?? '').split('').join(' ')}
          testID="invite-code"
        >
          {group?.inviteCode ?? ''}
        </Text>
        {codeRenewed && (
          <AnnouncedText size="sm" color={colors.success}>New code made. The old code no longer works.</AnnouncedText>
        )}
        <Stack gap="sm">
          <StyledButton label="Share invite" onPress={shareInvite} testID="share-button" />
          {isOwner && (
            <StyledButton
              label="Make a new code"
              variant="ghost"
              onPress={() => { handleNewCode(); }}
              isLoading={isBusy}
              testID="new-code-button"
            />
          )}
        </Stack>
      </BottomSheet>

      <BottomSheet visible={sheet === 'rename'} onClose={() => setSheet('none')} title="Rename group">
        <InputField
          label="Group name"
          value={newName}
          onChangeText={setNewName}
          error={renameError !== '' ? renameError : undefined}
          testID="rename-input"
        />
        <StyledButton label="Save" onPress={handleRename} isLoading={isBusy} testID="rename-save-button" />
      </BottomSheet>

      <Dialog
        visible={dialog !== null}
        title={dialog?.title ?? ''}
        message={dialog?.message}
        confirmLabel={dialog?.label ?? ''}
        variant={dialog?.danger === true ? 'danger' : 'default'}
        isLoading={isBusy}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />

      {group !== null && <NotificationPrompt />}

      <Toast visible={toast !== ''} message={toast} bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  code: { fontSize: 44, lineHeight: 54, letterSpacing: 6, color: colors.primary, paddingVertical: spacing.sm },
});
