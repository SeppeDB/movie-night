import { filmCountLabel, memberCountLabel, unfinishedVotersLabel, yesVotesLabel } from './format';

describe('filmCountLabel (Story_016)', () => {
  it('uses the singular for one film only', () => {
    expect([0, 1, 4].map(filmCountLabel)).toEqual(['0 films', '1 film', '4 films']);
  });
});

describe('memberCountLabel (REF-001)', () => {
  it('uses the singular for one member', () => {
    expect(memberCountLabel(1)).toBe('1 member');
  });

  it('uses the plural for zero or several members', () => {
    expect(memberCountLabel(0)).toBe('0 members');
    expect(memberCountLabel(4)).toBe('4 members');
  });
});

describe('yesVotesLabel (Story_019)', () => {
  it('uses the singular for one vote only', () => {
    expect([0, 1, 3].map(yesVotesLabel)).toEqual(['0 yes votes', '1 yes vote', '3 yes votes']);
  });
});

describe('unfinishedVotersLabel (Story_020)', () => {
  it('uses the singular for one member only', () => {
    expect([1, 2].map(unfinishedVotersLabel)).toEqual([
      "1 member hasn't finished voting.",
      "2 members haven't finished voting.",
    ]);
  });
});
