/**
 * Member count as shown under a group, e.g. "1 member" or "4 members"
 * (REF-001, code review R-16).
 *
 * @param count Number of members in the group.
 */
export function memberCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'member' : 'members'}`;
}
