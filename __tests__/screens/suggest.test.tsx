import { fireEvent, render, screen } from '@testing-library/react-native';
import SuggestScreen from '../../app/(app)/group/[id]/suggest';
import { searchFilms } from '../../src/services/filmService';

jest.mock('../../src/services/filmService', () => ({
  ...jest.requireActual('../../src/services/filmService'),
  searchFilms: jest.fn(),
}));
jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: {} }));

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
