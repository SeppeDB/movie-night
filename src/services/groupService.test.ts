import { getGroup } from './groupService';
import { supabase } from './api';

const mockSingle = jest.fn();
jest.mock('./api', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: {} } }) }, from: jest.fn() } }));

describe('getGroup (Story_016)', () => {
  beforeEach(() => {
    const query = { select: () => query, eq: () => query, single: mockSingle };
    // `never`: only the three steps that `getGroup` uses are imitated
    jest.mocked(supabase.from).mockReturnValue(query as never);
  });

  it('says so when the group does not exist or is not yours', async () => {
    mockSingle.mockResolvedValue({ data: null, error: { code: 'PGRST116', message: 'Cannot coerce the result' } });

    await expect(getGroup('g1')).rejects.toThrow('This group does not exist, or you are not a member.');
  });

  it('gives the general message without a connection (R-39)', async () => {
    mockSingle.mockResolvedValue({ data: null, error: { code: '', message: 'TypeError: Network request failed' } });

    await expect(getGroup('g1')).rejects.toThrow('Something went wrong. Check your connection and try again.');
  });
});
