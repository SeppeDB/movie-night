import { StyleSheet } from 'react-native';
import { EmptyState } from './primitives/EmptyState';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { ErrorState } from './ErrorState';
import { FilmRow } from './FilmRow';
import { IconButton } from './IconButton';
import { List } from './List';
import { LoadingState } from './LoadingState';
import { StyledButton } from './StyledButton';
import { WinnerCard } from './WinnerCard';
import { filmCountLabel, votingProgressLabel } from '../utils/format';
import { colors, fonts } from '../theme';
import type { MovieNight, Suggestion } from '../types/MovieNight';

// The database checks this too (BR-START-002)
const MIN_FILMS_TO_VOTE = 2;

interface MovieNightSectionProps {
  night: MovieNight | null;
  error: string;
  currentUserId?: string;
  isOwner: boolean;
  onRetry: () => void;
  onSuggest: () => void;
  onRemove: (film: Suggestion) => void;
  onStartVoting: () => void;
  onVote: () => void;
  onEndVoting: () => void;
  onNewNight: () => void;
}

function suggesterName({ suggestedBy }: Suggestion, currentUserId?: string): string {
  if (suggestedBy === null) return 'a former member';
  return suggestedBy.id === currentUserId ? 'you' : suggestedBy.name;
}

/**
 * The group's movie night on the group page: the films so far, who suggested them, and the
 * button to add one while the night is open for suggestions (Story_016, AC1, AC2, ADR012 §2).
 *
 * While the night is open, members get a remove button on their own films and the owner on every
 * film (Story_026, BR-SUGGEST-004). The database checks this again.
 *
 * The owner can start the voting once there are enough films, and sees how many are needed until
 * then. Everyone sees that the voting has started (Story_017, BR-START-001, BR-START-002).
 *
 * During the voting, members see whether they still have to vote and how many members are done
 * (Story_018, AC3). The owner can end the voting early (Story_020, BR-FINISH-002).
 *
 * After the voting, everyone sees the winner and the other films ranked by yes votes (Story_019,
 * AC2). The films already arrive in that order. This stays until the owner starts a new night
 * (Story_021, BR-NEW-001).
 *
 * The buttons are always above the films, so a long list doesn't push them away (REF-002).
 *
 * When the night can't be loaded, only this part shows an error, so the rest of the group page
 * keeps working. A night that was loaded before stays visible (code review R-38).
 */
export function MovieNightSection({
  night,
  error,
  currentUserId,
  isOwner,
  onRetry,
  onSuggest,
  onRemove,
  onStartVoting,
  onVote,
  onEndVoting,
  onNewNight,
}: MovieNightSectionProps) {
  if (night === null) return error !== '' ? <ErrorState message={error} onRetry={onRetry} /> : <LoadingState />;

  const isOpen = night.phase === 'SUGGESTING';
  const isFinished = night.phase === 'FINISHED';
  const listedFilms = night.films.filter(({ id }) => id !== night.winnerId);
  const filmsToVote = night.films.filter(({ myVote }) => myVote === null).length;
  const canRemove = ({ suggestedBy }: Suggestion) =>
    isOpen && (isOwner || (suggestedBy !== null && suggestedBy.id === currentUserId));

  return (
    <Stack gap="lg">
      {night.phase === 'VOTING' && (
        <Stack gap="md">
          <Stack gap="sm">
            <Text size="lg" style={styles.votingTitle} testID="voting-status">Voting has started.</Text>
            <Text testID="my-voting">
              {filmsToVote > 0 ? `You still have to vote on ${filmCountLabel(filmsToVote)}.` : "You're done."}
            </Text>
            <Text color={colors.textMuted} testID="voting-progress">
              {votingProgressLabel(night.membersDone, night.memberCount)}
            </Text>
          </Stack>
          {filmsToVote > 0 && <StyledButton label="Vote" onPress={onVote} testID="vote-button" />}
          {isOwner && (
            <StyledButton label="End voting" variant="secondary" onPress={onEndVoting} testID="end-voting-button" />
          )}
        </Stack>
      )}
      {isFinished && <WinnerCard night={night} />}
      {isFinished && isOwner && <StyledButton label="New night" onPress={onNewNight} testID="new-night-button" />}
      {isOpen && (
        <Stack gap="sm">
          <StyledButton label="Suggest a film" onPress={onSuggest} testID="suggest-film-button" />
          {isOwner && night.films.length >= MIN_FILMS_TO_VOTE && (
            <StyledButton label="Start voting" variant="secondary" onPress={onStartVoting} testID="start-voting-button" />
          )}
          {isOwner && night.films.length < MIN_FILMS_TO_VOTE && (
            <Text size="sm" color={colors.textMuted}>
              {`You need at least ${MIN_FILMS_TO_VOTE} films to start voting.`}
            </Text>
          )}
        </Stack>
      )}
      {night.films.length === 0 ? (
        <EmptyState title="No films yet." description="What do you want to watch?" />
      ) : (
        <Stack gap="sm">
          <Text size="sm" weight="medium" color={colors.textMuted}>
            {night.winnerId !== null ? 'Other films' : filmCountLabel(night.films.length)}
          </Text>
          <List>
            {listedFilms.map((film) => (
              <FilmRow
                key={film.id}
                film={film}
                suggestedBy={suggesterName(film, currentUserId)}
                yesVotes={film.yesVotes}
                trailing={
                  canRemove(film) ? (
                    <IconButton
                      icon="trash-outline"
                      color={colors.textMuted}
                      onPress={() => onRemove(film)}
                      accessibilityLabel={`Remove ${film.title}`}
                      testID={`remove-film-${film.tmdbId}`}
                    />
                  ) : undefined
                }
              />
            ))}
          </List>
        </Stack>
      )}
    </Stack>
  );
}

const styles = StyleSheet.create({
  votingTitle: { fontFamily: fonts.displayItalic },
});
