import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCache, readFromCache, removeFromCache, saveToCache } from './cache';

describe('Saved data for offline use (Story_007, Story_008)', () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('gives back what was saved, only to the same user (INV-OFFLINE-001)', async () => {
    await saveToCache('u1', 'groups', [{ id: 'g1' }]);

    expect(await readFromCache('u1', 'groups')).toEqual([{ id: 'g1' }]);
    expect(await readFromCache('u2', 'groups')).toBeNull();
    expect(await readFromCache('u1', 'group:g1')).toBeNull();
  });

  it('forgets one thing', async () => {
    await saveToCache('u1', 'group:g1', 1);
    await saveToCache('u1', 'group:g2', 2);
    await removeFromCache('u1', 'group:g1');

    expect(await readFromCache('u1', 'group:g1')).toBeNull();
    expect(await readFromCache('u1', 'group:g2')).toBe(2);
  });

  it("clears all saved data, but nothing that isn't ours (BR-SESSION-003)", async () => {
    await saveToCache('u1', 'groups', []);
    await saveToCache('u2', 'groups', []);
    await AsyncStorage.setItem('something-else', 'stays');
    await clearCache();

    expect(await AsyncStorage.getAllKeys()).toEqual(['something-else']);
  });

  it('never stops the app when the storage fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Full'));
    jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce('not json');
    jest.mocked(AsyncStorage.removeItem).mockRejectedValueOnce(new Error('Broken'));
    jest.mocked(AsyncStorage.getAllKeys).mockRejectedValueOnce(new Error('Broken'));

    await saveToCache('u1', 'groups', []);
    expect(await readFromCache('u1', 'groups')).toBeNull();
    await removeFromCache('u1', 'groups');
    await clearCache();
  });
});
