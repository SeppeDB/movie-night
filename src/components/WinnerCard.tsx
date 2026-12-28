import { StyleSheet, View } from 'react-native';
import { FilmPoster } from './FilmPoster';
import { Text } from './primitives/Text';
import { yesVotesLabel } from '../utils/format';
import { colors, fonts, spacing } from '../theme';
import type { MovieNight } from '../types/MovieNight';

interface WinnerCardProps {
  night: MovieNight;
}

/**
 * The result of a finished night: the winning film with its yes votes, or that there is no winner
 * (Story_019, AC1, AC4). After a tie it says that the winner was picked at random (AC3); the
 * database does that once, so everyone sees the same film.
 *
 * Screen readers read it as one item, and by themselves when it appears after voting.
 */
export function WinnerCard({ night }: WinnerCardProps) {
  const winner = night.films.find(({ id }) => id === night.winnerId);

  if (winner === undefined) {
    return (
      <View style={styles.base} accessible accessibilityLiveRegion="polite" testID="winner">
        <Text size="lg" style={styles.noWinner}>No winner.</Text>
        <Text color={colors.textMuted}>Nobody said yes to any of the films.</Text>
      </View>
    );
  }

  const votes = yesVotesLabel(winner.yesVotes ?? 0);
  const isTie = night.films.some(({ id, yesVotes }) => id !== winner.id && yesVotes === winner.yesVotes);

  return (
    <View style={styles.base} accessible accessibilityLiveRegion="polite" testID="winner">
      <Text size="sm" weight="medium" color={colors.primary}>Winner</Text>
      <Text font="display" style={styles.title}>{winner.title}</Text>
      <Text color={colors.textMuted}>{winner.year !== null ? `${winner.year} · ${votes}` : votes}</Text>
      {isTie && <Text color={colors.textMuted}>It was a tie, so one film was picked at random.</Text>}
      <View style={styles.poster}>
        <FilmPoster posterPath={winner.posterPath} size="large" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { gap: spacing.sm },
  title: { fontSize: 30, lineHeight: 38 },
  noWinner: { fontFamily: fonts.displayItalic },
  poster: { alignItems: 'center', paddingTop: spacing.sm },
});
