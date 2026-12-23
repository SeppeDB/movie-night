import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Icon } from './primitives/Icon';
import { posterUrl } from '../services/filmService';
import { colors, radius } from '../theme';

interface FilmPosterProps {
  posterPath: string | null;
}

/**
 * Small film poster for in a list. Shows a film icon when there is no poster or it can't be
 * loaded (Story_015, AC2). The title belongs next to it, so screen readers skip the poster.
 */
export function FilmPoster({ posterPath }: FilmPosterProps) {
  const [hasFailed, setHasFailed] = useState(false);

  if (posterPath === null || hasFailed) {
    return (
      <View style={[styles.poster, styles.placeholder]} testID="poster-placeholder">
        <Icon name="film-outline" size={24} color={colors.textMuted} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: posterUrl(posterPath) }}
      style={styles.poster}
      onError={() => setHasFailed(true)}
      testID="poster"
    />
  );
}

const styles = StyleSheet.create({
  poster: { width: 56, height: 84, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
