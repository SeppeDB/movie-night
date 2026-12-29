/** Number of films as shown above the list, e.g. "1 film" or "4 films" (Story_016). */
export function filmCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'film' : 'films'}`;
}

/**
 * Member count as shown under a group, e.g. "1 member" or "4 members"
 * (REF-001, code review R-16).
 *
 * @param count Number of members in the group.
 */
export function memberCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'member' : 'members'}`;
}

/** How many members voted on every film, e.g. "Done voting: 1 of 3 members" (Story_018, AC3). */
export function votingProgressLabel(done: number, total: number): string {
  return `Done voting: ${done} of ${memberCountLabel(total)}`;
}

/** Yes votes of a film after the voting, e.g. "1 yes vote" or "3 yes votes" (Story_019, AC2). */
export function yesVotesLabel(count: number): string {
  return `${count} yes ${count === 1 ? 'vote' : 'votes'}`;
}

/** Members who still have to vote, e.g. "1 member hasn't finished voting." (Story_020). */
export function unfinishedVotersLabel(count: number): string {
  return `${memberCountLabel(count)} ${count === 1 ? "hasn't" : "haven't"} finished voting.`;
}

/** The text a member shares to invite friends: the group's name and code, no link (Story_005, ADR007). */
export function inviteMessage(groupName: string, inviteCode: string): string {
  return `Join "${groupName}" on Movie Night with code ${inviteCode}`;
}
