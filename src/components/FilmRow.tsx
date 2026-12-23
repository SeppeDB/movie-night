import { FilmPoster } from './FilmPoster';
import { ListRow } from './ListRow';
import type { Film } from '../types/Film';

interface FilmRowProps {
  film: Film;
}

/** One film in a list: poster, title and, when known, the year (Story_015, AC1, AC2). */
export function FilmRow({ film }: FilmRowProps) {
  return (
    <ListRow
      title={film.title}
      titleLines={2}
      subtitle={film.year !== null ? String(film.year) : undefined}
      leading={<FilmPoster posterPath={film.posterPath} />}
      testID={`film-${film.tmdbId}`}
    />
  );
}
