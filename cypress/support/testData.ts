/** The two test accounts (ADR008 §6). Two are needed because one invites and the other joins. */
export type Account = 'owner' | 'member';

/** Names of groups made by the tests start with this, so that only those are cleaned up. */
export const TEST_GROUP_PREFIX = 'E2E ';

/**
 * Reads the login details of a test account from the git-ignored `cypress.env.json` (Story_012).
 *
 * @throws When they are not filled in, with an explanation of what to do.
 */
export function getAccount(account: Account): { email: string; password: string } {
  const email: string = Cypress.env(`${account}Email`) ?? '';
  const password: string = Cypress.env(`${account}Password`) ?? '';
  if (email === '' || password === '') {
    throw new Error(
      `Fill in ${account}Email and ${account}Password in cypress.env.json (copy cypress.env.example.json).`
    );
  }
  return { email, password };
}
