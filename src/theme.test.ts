import { colors } from './theme';

/** Brightness of a colour from 0 to 1, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

describe('theme (Story_015, AC7; Story_029, AC7)', () => {
  const texts = ['text', 'textMuted', 'placeholder', 'primary', 'danger', 'success'] as const;
  const backgrounds = ['background', 'surface', 'surfaceAlt'] as const;
  const onDark = texts.flatMap((text) => backgrounds.map((background) => [text, background] as const));

  it.each([...onDark, ['onPrimary', 'primary'], ['onPrimary', 'primaryPressed']] as const)(
    'has a contrast of at least 4.5 for %s on %s',
    (text, background) => {
      expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
    }
  );
});
