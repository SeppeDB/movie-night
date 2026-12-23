import { memberCountLabel } from './format';

describe('memberCountLabel (REF-001)', () => {
  it('uses the singular for one member', () => {
    expect(memberCountLabel(1)).toBe('1 member');
  });

  it('uses the plural for zero or several members', () => {
    expect(memberCountLabel(0)).toBe('0 members');
    expect(memberCountLabel(4)).toBe('4 members');
  });
});
