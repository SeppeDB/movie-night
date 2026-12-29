import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../../../../src/components/AppBar';
import { ErrorState } from '../../../../src/components/ErrorState';
import { FilmRow } from '../../../../src/components/FilmRow';
import { List } from '../../../../src/components/List';
import { LoadingState } from '../../../../src/components/LoadingState';
import { PageContent } from '../../../../src/components/PageContent';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { Icon } from '../../../../src/components/primitives/Icon';
import { InputField } from '../../../../src/components/primitives/InputField';
import { Spinner } from '../../../../src/components/primitives/Spinner';
import { Toast } from '../../../../src/components/primitives/Toast';
import { useFilmSearch } from '../../../../src/hooks/useFilmSearch';
import { useToast } from '../../../../src/hooks/useToast';
import { suggestFilm } from '../../../../src/services/movieNightService';
import { colors, spacing } from '../../../../src/theme';
import type { Film } from '../../../../src/types/Film';

// The search function refuses longer texts
const MAX_TITLE_LENGTH = 100;

/**
 * Search screen of a group: type a title and see the matching films (Story_015, ADR012 §2).
 *
 * Tapping a film adds it to the group's night and goes back to the group, where it is in the
 * list. When it is refused, e.g. because it is already in the list, the reason is shown and the
 * member can pick another one (Story_016, AC2–AC4).
 */
export default function SuggestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [addingFilm, setAddingFilm] = useState<Film | null>(null);
  const { status, films, error, retry } = useFilmSearch(text);
  const { toast, showToast } = useToast();

  const handlePick = async (film: Film) => {
    if (addingFilm !== null) return;
    // Otherwise the keyboard covers the message
    Keyboard.dismiss();
    setAddingFilm(film);
    try {
      await suggestFilm(id, film);
      // Not when the member already went somewhere else while the film was being added (R-37)
      if (navigation.isFocused()) router.dismissTo({ pathname: '/group/[id]', params: { id } });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not add this film.');
      setAddingFilm(null);
    }
  };

  return (
    <View style={styles.page}>
      <AppBar title="Suggest a film" showBack />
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
              <FilmRow
                key={film.tmdbId}
                film={film}
                onPress={() => { handlePick(film); }}
                isBusy={addingFilm?.tmdbId === film.tmdbId}
                trailing={
                  addingFilm?.tmdbId === film.tmdbId ? (
                    <Spinner size="small" color={colors.primary} />
                  ) : (
                    <Icon name="add" size={24} color={colors.primary} />
                  )
                }
              />
            ))}
          </List>
        )}
      </PageContent>

      <Toast visible={toast !== ''} message={toast} variant="error" bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
