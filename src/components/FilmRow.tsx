import type { ReactNode } from 'react';
import { FilmPoster } from './FilmPoster';
import { ListRow } from './ListRow';
import { yesVotesLabel } from '../utils/format';
import type { Film } from '../types/Film';

interface FilmRowProps {
  film: Film;
  suggestedBy?: string;
  yesVotes?: number | null;
  trailing?: ReactNode;
  onPress?: () => void;
  isBusy?: boolean;
}

/**
 * One film in a list: poster, title and, when known, the year (Story_015, AC1, AC2).
 *
 * @param suggestedBy Name of the member who suggested the film, shown after the year (Story_016).
 * @param yesVotes Number of yes votes, shown first after the voting (Story_019).
 * @param onPress Makes the row tappable, e.g. to suggest the film (Story_016).
 * @param isBusy Tells screen readers that this film is being added (R-88).
 */
export function FilmRow({ film, suggestedBy, yesVotes = null, trailing, onPress, isBusy }: FilmRowProps) {
  const details = [
    ...(yesVotes !== null ? [yesVotesLabel(yesVotes)] : []),
    ...(film.year !== null ? [String(film.year)] : []),
    ...(suggestedBy !== undefined ? [`suggested by ${suggestedBy}`] : []),
  ];

  return (
    <ListRow
      title={film.title}
      titleLines={2}
      subtitle={details.length > 0 ? details.join(' · ') : undefined}
      leading={<FilmPoster posterPath={film.posterPath} />}
      trailing={trailing}
      onPress={onPress}
      isBusy={isBusy}
      testID={`film-${film.tmdbId}`}
    />
  );
}
