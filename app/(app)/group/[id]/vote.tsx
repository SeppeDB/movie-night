import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../../../../src/components/AppBar';
import { ErrorState } from '../../../../src/components/ErrorState';
import { LoadingState } from '../../../../src/components/LoadingState';
import { PageContent } from '../../../../src/components/PageContent';
import { StyledButton } from '../../../../src/components/StyledButton';
import { SwipeCard } from '../../../../src/components/SwipeCard';
import { VoteButtons } from '../../../../src/components/VoteButtons';
import { VotingCard } from '../../../../src/components/VotingCard';
import { WinnerCard } from '../../../../src/components/WinnerCard';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { Toast } from '../../../../src/components/primitives/Toast';
import { useToast } from '../../../../src/hooks/useToast';
import { useVoting } from '../../../../src/hooks/useVoting';
import { votingProgressLabel } from '../../../../src/utils/format';

// Keeps messages above the buttons
const BUTTON_BAR_HEIGHT = 88;

/**
 * Voting screen of a group: one film at a time with yes and no (Story_018, ADR012 §2), by button or
 * by swiping; both save the vote in the same way (Story_022, BR-VOTE-002).
 *
 * After the last film the member sees that they are done and how many members have finished
 * (AC3); screen readers read that by themselves (AC6). When everyone has voted on everything, the
 * winner is shown instead (Story_019, AC1), also after a vote that came too late (AC5). When a vote
 * isn't saved, the film stays and the reason is shown (AC4).
 */
export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { night, error, reload, film, position, choice, vote } = useVoting(id);
  const { toast, showToast } = useToast();

  const handleVote = async (wantsToWatch: boolean, isSwipe = false) => {
    try {
      const isSaved = await vote(wantsToWatch, isSwipe);
      // An earlier error isn't about the next film (D-14)
      if (isSaved) showToast('');
      return isSaved;
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save your vote.');
      return false;
    }
  };

  const isVoting = night !== null && night.phase === 'VOTING' && film !== null;
  const isFinished = night !== null && night.phase === 'FINISHED';
  const backButton = (
    <StyledButton
      label="Back to the group"
      onPress={() => router.dismissTo({ pathname: '/group/[id]', params: { id } })}
      testID="back-to-group-button"
    />
  );

  return (
    <View style={styles.page}>
      <AppBar title="Vote" showBack />
      {isVoting ? (
        <>
          <SwipeCard cardId={film.id} isDisabled={choice !== null} onSwipe={(isRight) => handleVote(isRight, true)}>
            <VotingCard film={film} position={position} total={night.films.length} />
          </SwipeCard>
          <VoteButtons choice={choice} onVote={handleVote} bottomInset={insets.bottom} />
        </>
      ) : (
        <PageContent>
          {night === null && error === '' && <LoadingState />}
          {error !== '' && <ErrorState message={error} onRetry={reload} />}
          {isFinished && (
            <>
              <WinnerCard night={night} />
              {backButton}
            </>
          )}
          {night !== null && !isFinished && (
            <View accessibilityLiveRegion="polite" testID="voting-done">
              <EmptyState
                title={night.phase === 'VOTING' ? "You're done." : 'There is no voting right now.'}
                description={
                  night.phase === 'VOTING' && error === ''
                    ? votingProgressLabel(night.membersDone, night.memberCount)
                    : undefined
                }
                action={backButton}
              />
            </View>
          )}
        </PageContent>
      )}
      <Toast
        visible={toast !== ''}
        message={toast}
        variant="error"
        bottomInset={insets.bottom + (isVoting ? BUTTON_BAR_HEIGHT : 0)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
