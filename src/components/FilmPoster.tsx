import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Icon } from './primitives/Icon';
import { posterUrl } from '../services/filmService';
import { colors, radius } from '../theme';

interface FilmPosterProps {
  posterPath: string | null;
  size?: 'small' | 'large';
}

/**
 * Film poster: `small` for in a list, `large` for the voting screen (Story_018). Shows a film icon
 * when there is no poster or it can't be loaded (Story_015, AC2). The title belongs next to it, so
 * screen readers skip the poster.
 */
export function FilmPoster({ posterPath, size = 'small' }: FilmPosterProps) {
  const [hasFailed, setHasFailed] = useState(false);

  if (posterPath === null || hasFailed) {
    return (
      <View style={[styles.poster, styles[size], styles.placeholder]} testID="poster-placeholder">
        <Icon name="film-outline" size={size === 'large' ? 48 : 24} color={colors.textMuted} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: posterUrl(posterPath, size === 'large' ? 500 : 185) }}
      style={[styles.poster, styles[size]]}
      onError={() => setHasFailed(true)}
      aria-hidden
      testID="poster"
    />
  );
}

const styles = StyleSheet.create({
  small: { width: 56, height: 84 },
  large: { width: 180, height: 270 },
  poster: { borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
