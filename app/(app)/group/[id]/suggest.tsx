import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../../../../src/components/AppBar';
import { ErrorState } from '../../../../src/components/ErrorState';
import { FilmRow } from '../../../../src/components/FilmRow';
import { List } from '../../../../src/components/List';
import { LoadingState } from '../../../../src/components/LoadingState';
import { PageContent } from '../../../../src/components/PageContent';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { InputField } from '../../../../src/components/primitives/InputField';
import { useFilmSearch } from '../../../../src/hooks/useFilmSearch';
import { spacing } from '../../../../src/theme';

// The search function refuses longer texts
const MAX_TITLE_LENGTH = 100;

/**
 * Search screen of a group: type a title and see the matching films (Story_015, ADR012 §2).
 * Adding a film to the night follows in Story_016.
 */
export default function SuggestScreen() {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const { status, films, error, retry } = useFilmSearch(text);

  return (
    <View style={styles.page}>
      <AppBar title="Find a film" showBack />
      <PageContent bottomSpace={spacing.xl + insets.bottom}>
        <InputField
          label="Film title"
          value={text}
          onChangeText={setText}
          placeholder="The Godfather"
          maxLength={MAX_TITLE_LENGTH}
          testID="film-input"
        />

        {status === 'loading' && <LoadingState />}
        {status === 'error' && <ErrorState message={error} onRetry={retry} />}
        {status === 'done' && films.length === 0 && (
          <EmptyState title="No films found." description="Check the spelling, or try the original title." />
        )}
        {films.length > 0 && (
          <List>
            {films.map((film) => (
              <FilmRow key={film.tmdbId} film={film} />
            ))}
          </List>
        )}
      </PageContent>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
