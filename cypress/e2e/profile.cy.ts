import { getAccount } from '../support/testData';

/** Changing the display name on the Profile tab (Story_012, NFR-TEST-001). */
describe('Profile', () => {
  const TEST_SUFFIX = ' [E2E]';
  let originalName = '';

  /** Saves a new display name on the Profile tab and waits until it is confirmed. */
  const saveName = (name: string) => {
    // The confirmation of an earlier save must not count for this one
    cy.getByTestId('toast').should('not.exist');
    cy.getByTestId('name-input').clear();
    cy.getByTestId('name-input').type(name, { parseSpecialCharSequences: false });
    cy.getByTestId('save-name-button').click();
    cy.getByTestId('toast').should('contain.text', 'Name saved');
  };

  /**
   * Opens the Profile tab and waits for the current name. Logs in again instead of reusing a
   * saved login, because that still contains the name from before the change.
   */
  const openProfile = () => {
    const { email, password } = getAccount('owner');
    cy.clearLocalStorage();
    cy.visit('/login');
    cy.submitLogin(email, password);
    cy.getByTestId('tab-profile').click();
    return cy.getByTestId('name-input').should('not.have.value', '').invoke('val');
  };

  beforeEach(() => {
    openProfile().then((value) => {
      // A run that was stopped halfway can leave the suffix behind
      const currentName = String(value);
      const isLeftover = currentName.endsWith(TEST_SUFFIX);
      originalName = isLeftover ? currentName.slice(0, -TEST_SUFFIX.length) : currentName;
      if (isLeftover) saveName(originalName);
    });
  });

  // Also runs when the test fails, so the account always gets its own name back
  afterEach(() => {
    openProfile().then((value) => {
      if (originalName !== '' && value !== originalName) saveName(originalName);
    });
  });

  it('changes the display name and keeps it after a refresh', () => {
    const newName = `${originalName}${TEST_SUFFIX}`;

    saveName(newName);

    cy.reload();
    cy.getByTestId('name-input').should('have.value', newName);
  });
});
