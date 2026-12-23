import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet } from 'react-native';
import { Text } from './primitives/Text';
import { colors, spacing } from '../theme';

const tmdbLogo = require('../../assets/tmdb-logo.png');

// For the browser only; with `asChild`, `Link` doesn't pass on its own `target`
const openInNewTab = { hrefAttrs: { target: '_blank', rel: 'noreferrer' } };

/**
 * Names TMDB as the source of the film data, with its logo and the notice its terms require
 * (Story_015, AC6, C-11). Tapping it opens the TMDB website. `Link` makes it a real link in
 * the browser, so it also works with the keyboard (test defect D-7).
 *
 * TMDB doesn't allow changing the logo's colours or proportions.
 */
export function FilmSourceNotice() {
  return (
    <Link href="https://www.themoviedb.org" asChild>
      <Pressable {...openInNewTab} style={styles.base} testID="film-source-notice">
        <Image source={tmdbLogo} style={styles.logo} accessibilityLabel="The Movie Database" testID="tmdb-logo" />
        <Text size="sm" color={colors.textMuted}>
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  base: { gap: spacing.sm, paddingVertical: spacing.sm },
  logo: { width: 180, height: 13.2 }, // same proportions as the image, 600 x 44
});
