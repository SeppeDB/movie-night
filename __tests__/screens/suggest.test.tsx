import { act, fireEvent, render, screen } from '@testing-library/react-native';
import SuggestScreen from '../../app/(app)/group/[id]/suggest';
import { router } from 'expo-router';
import { searchFilms } from '../../src/services/filmService';
import { suggestFilm } from '../../src/services/movieNightService';

jest.mock('../../src/services/filmService', () => ({
  ...jest.requireActual('../../src/services/filmService'),
  searchFilms: jest.fn(),
}));
jest.mock('../../src/services/api', () => ({ supabase: {} }));
const mockIsFocused = jest.fn(() => true);
jest.mock('../../src/services/movieNightService', () => ({ suggestFilm: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn() },
  useLocalSearchParams: () => ({ id: 'g1' }),
  useNavigation: () => ({ isFocused: mockIsFocused }),
}));

const search = jest.mocked(searchFilms);
const type = (text: string) => fireEvent.changeText(screen.getByTestId('film-input'), text);

describe('Search screen (Story_015)', () => {
  it('shows the films that match the title', async () => {
    search.mockResolvedValue([{ tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null }]);
    await render(<SuggestScreen />);

    await type('heat');

    expect(screen.getByTestId('loading-state')).toBeTruthy();
    expect(await screen.findByText('Heat')).toBeTruthy();
    expect(screen.getByText('1995')).toBeTruthy();
    expect(screen.queryByTestId('loading-state')).toBeNull();
  });

  it('lets a button work with the keyboard open, and limits the title to what can be searched (R-32, R-34)', async () => {
    await render(<SuggestScreen />);

    expect(screen.getByTestId('screen-scroll').props.keyboardShouldPersistTaps).toBe('handled');
    expect(screen.getByTestId('film-input').props.maxLength).toBe(100);
  });

  it('says so when no films were found', async () => {
    search.mockResolvedValue([]);
    await render(<SuggestScreen />);

    await type('qwertyuiop');

    expect(await screen.findByText('No films found.')).toBeTruthy();
  });

  it('shows an error and searches again on request', async () => {
    search.mockRejectedValueOnce(new Error('Searching for films is not possible right now.'));
    search.mockResolvedValueOnce([{ tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null }]);
    await render(<SuggestScreen />);
    await type('heat');
    expect(await screen.findByText('Searching for films is not possible right now.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(await screen.findByText('Heat')).toBeTruthy();
  });
});

describe('Suggesting a film (Story_016)', () => {
  const heat = { tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null };
  const suggest = jest.mocked(suggestFilm);

  beforeEach(async () => {
    suggest.mockReset();
    jest.mocked(router.dismissTo).mockReset();
    search.mockResolvedValue([heat, { ...heat, tmdbId: 2, title: 'Heat 2' }]);
    await render(<SuggestScreen />);
    await type('heat');
    await screen.findByText('Heat');
  });

  it('adds the film and goes back to the group (AC2)', async () => {
    suggest.mockResolvedValue();

    await fireEvent.press(screen.getByTestId('film-1'));

    expect(suggest).toHaveBeenCalledWith('g1', heat);
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/group/[id]', params: { id: 'g1' } });
  });

  it('tells screen readers which film is being added (R-88)', async () => {
    suggest.mockReturnValue(new Promise(() => {}));

    await fireEvent.press(screen.getByTestId('film-1'));

    expect(screen.getByRole('button', { name: /Heat/, busy: true })).toBe(screen.getByTestId('film-1'));
  });

  it('does not navigate when the member already left the screen (R-37)', async () => {
    suggest.mockResolvedValue();
    mockIsFocused.mockReturnValueOnce(false);

    await fireEvent.press(screen.getByTestId('film-1'));

    expect(suggest).toHaveBeenCalled();
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

  it.each(["You already suggested 3 films. That's the maximum.", 'This film is already in the list.'])(
    'stays and shows why a film was refused: %s (AC3, AC4)',
    async (reason) => {
      suggest.mockRejectedValueOnce(new Error(reason)).mockResolvedValueOnce();

      await fireEvent.press(screen.getByTestId('film-1'));

      expect(screen.getByText(reason)).toBeTruthy();
      expect(router.dismissTo).not.toHaveBeenCalled();

      await fireEvent.press(screen.getByTestId('film-2'));
      expect(router.dismissTo).toHaveBeenCalled();
    }
  );

  it('adds only one film when tapping twice', async () => {
    let finish: () => void = () => {};
    suggest.mockReturnValue(new Promise((resolve) => { finish = resolve; }));

    await fireEvent.press(screen.getByTestId('film-1'));
    await fireEvent.press(screen.getByTestId('film-2'));
    await act(async () => finish());

    expect(suggest).toHaveBeenCalledTimes(1);
    expect(router.dismissTo).toHaveBeenCalledTimes(1);
  });
});
