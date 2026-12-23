/** A film found in the film database (Story_015, ADR010). */
export interface Film {
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  synopsis: string | null;
}
