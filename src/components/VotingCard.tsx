import { StyleSheet, View } from 'react-native';
import { FilmPoster } from './FilmPoster';
import { PageContent } from './PageContent';
import { Text } from './primitives/Text';
import { colors, layout, spacing } from '../theme';
import type { Film } from '../types/Film';

interface VotingCardProps {
  film: Film;
  position: number;
  total: number;
}

/**
 * The film to vote on: which one it is on top, with the poster and synopsis scrolling below it
 * (Story_018, AC1).
 *
 * Screen readers read the top part as one item, and again by themselves when the next film
 * appears (AC6). The rest is drawn anew for every film, so a long synopsis starts at its top.
 */
export function VotingCard({ film, position, total }: VotingCardProps) {
  return (
    <>
      <View style={styles.header} accessible accessibilityLiveRegion="polite" testID="voting-film">
        <Text size="sm" weight="medium" color={colors.textMuted}>{`Film ${position} of ${total}`}</Text>
        <Text font="display" style={styles.title} numberOfLines={3}>{film.title}</Text>
        {film.year !== null && <Text color={colors.textMuted}>{String(film.year)}</Text>}
      </View>
      <PageContent key={film.tmdbId}>
        <View style={styles.poster}>
          <FilmPoster posterPath={film.posterPath} size="large" />
        </View>
        <Text color={film.synopsis === null ? colors.textMuted : undefined}>
          {film.synopsis ?? 'No description available.'}
        </Text>
      </PageContent>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    maxWidth: layout.maxContentWidth + 2 * spacing.lg,
    alignSelf: 'center',
    gap: 4,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  title: { fontSize: 30, lineHeight: 38 },
  poster: { alignItems: 'center' },
});
