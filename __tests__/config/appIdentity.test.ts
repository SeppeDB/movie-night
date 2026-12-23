import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import appJson from '../../app.json';

const root = join(__dirname, '..', '..');
const expo = appJson.expo;

/** Path inside the project for an `./…` asset reference from app.json. */
function assetPath(reference: string): string {
  return join(root, reference.replace(/^\.\//, ''));
}

/** Width and height of a PNG, read from its IHDR header. */
function pngSize(reference: string): { width: number; height: number } {
  const bytes = readFileSync(assetPath(reference));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Options of the expo-splash-screen config plugin. */
function splashOptions(): Record<string, unknown> {
  const entry = expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  return (entry as [string, Record<string, unknown>])[1];
}

describe('App identity (Story_003, ADR004)', () => {
  it('uses the agreed name, slug, scheme and Android package', () => {
    expect(expo.name).toBe('Movie Night');
    expect(expo.slug).toBe('movie-night');
    expect(expo.scheme).toBe('movienight');
    expect(expo.android.package).toBe('be.ucll.movienight');
  });

  it('has a square launcher icon of at least 1024 px', () => {
    const size = pngSize(expo.icon);
    expect(size.width).toBe(size.height);
    expect(size.width).toBeGreaterThanOrEqual(1024);
  });

  it('uses an adaptive icon foreground with an alpha channel on the dark background colour', () => {
    expect(existsSync(assetPath(expo.android.adaptiveIcon.foregroundImage))).toBe(true);
    expect(expo.android.adaptiveIcon.backgroundColor).toBe('#0B0B0C');

    const colourType = readFileSync(assetPath(expo.android.adaptiveIcon.foregroundImage))[25];
    expect(colourType).toBe(6);
  });

  it('shows a dark splash screen with the Movie Night mark', () => {
    const options = splashOptions();
    expect(options.backgroundColor).toBe('#0B0B0C');
    expect(existsSync(assetPath(options.image as string))).toBe(true);
  });

  it('opens in the dark interface style', () => {
    expect(expo.userInterfaceStyle).toBe('dark');
  });
});
