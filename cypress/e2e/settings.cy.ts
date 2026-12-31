import { openMembers } from '../support/groupPage';
import { getAccount, TEST_GROUP_PREFIX } from '../support/testData';

/** Changing the display name on the Settings tab (Story_012, NFR-TEST-001). */
describe('Settings', () => {
  const TEST_SUFFIX = ' [E2E]';
  let originalName = '';

  /** Saves a new display name on the Settings tab and waits until it is confirmed. */
  const saveName = (name: string) => {
    // The confirmation of an earlier save must not count for this one
    cy.getByTestId('toast').should('not.exist');
    cy.getByTestId('name-input').clear();
    cy.getByTestId('name-input').type(name, { parseSpecialCharSequences: false });
    cy.getByTestId('save-name-button').click();
    cy.getByTestId('toast').should('contain.text', 'Name saved');
  };

  /**
   * Opens the Settings tab and waits for the current name. Logs in again instead of reusing a
   * saved login, because that still contains the name from before the change.
   */
  const openSettings = () => {
    const { email, password } = getAccount('owner');
    cy.clearLocalStorage();
    cy.visit('/login');
    cy.submitLogin(email, password);
    cy.getByTestId('tab-settings').click();
    return cy.getByTestId('name-input').should('not.have.value', '').invoke('val');
  };

  before(() => {
    openSettings().then((value) => {
      // A run that was stopped halfway can leave the suffix behind
      const currentName = String(value);
      const isLeftover = currentName.endsWith(TEST_SUFFIX);
      originalName = isLeftover ? currentName.slice(0, -TEST_SUFFIX.length) : currentName;
      if (isLeftover) saveName(originalName);
    });
  });

  it('changes the display name, also for the other members of a group', () => {
    const newName = `${originalName}${TEST_SUFFIX}`;
    openSettings();

    saveName(newName);

    cy.reload();
    cy.getByTestId('name-input').should('have.value', newName);

    // A group page shows the name that is stored for the other members
    cy.getByTestId('tab-groups').click();
    cy.startGroup(`${TEST_GROUP_PREFIX}Name`);
    openMembers();
    cy.get('[data-testid^="member-"]').should('contain.text', newName);
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: restores the name and removes the test group', () => {
    openSettings().then((value) => {
      if (value !== originalName) saveName(originalName);
    });
    cy.removeTestGroups('owner');
  });
});
