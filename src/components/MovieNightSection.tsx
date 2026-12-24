import { EmptyState } from './primitives/EmptyState';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { ErrorState } from './ErrorState';
import { FilmRow } from './FilmRow';
import { IconButton } from './IconButton';
import { List } from './List';
import { LoadingState } from './LoadingState';
import { StyledButton } from './StyledButton';
import { filmCountLabel } from '../utils/format';
import { colors } from '../theme';
import type { MovieNight, Suggestion } from '../types/MovieNight';

interface MovieNightSectionProps {
  night: MovieNight | null;
  error: string;
  currentUserId?: string;
  isOwner: boolean;
  onRetry: () => void;
  onSuggest: () => void;
  onRemove: (film: Suggestion) => void;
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
}: MovieNightSectionProps) {
  if (night === null) return error !== '' ? <ErrorState message={error} onRetry={onRetry} /> : <LoadingState />;

  const isOpen = night.phase === 'SUGGESTING';
  const canRemove = ({ suggestedBy }: Suggestion) =>
    isOpen && (isOwner || (suggestedBy !== null && suggestedBy.id === currentUserId));

  return (
    <Stack gap="lg">
      {night.films.length === 0 ? (
        <EmptyState title="No films yet." description="What do you want to watch?" />
      ) : (
        <Stack gap="sm">
          <Text size="sm" weight="medium" color={colors.textMuted}>{filmCountLabel(night.films.length)}</Text>
          <List>
            {night.films.map((film) => (
              <FilmRow
                key={film.id}
                film={film}
                suggestedBy={suggesterName(film, currentUserId)}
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
      {isOpen && (
        <StyledButton label="Suggest a film" onPress={onSuggest} testID="suggest-film-button" />
      )}
    </Stack>
  );
}
