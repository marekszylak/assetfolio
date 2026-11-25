import '@testing-library/cypress/add-commands';
import 'cypress-axe';
import { mockApi, seedDb, type MockDb } from './apiMock';
import { DEFAULT_USER, seedCognitoSession, type E2EUser } from './auth';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Seeds a fake Cognito session (cookies) so the AuthGuard lets the user in. */
      login(user?: E2EUser): Chainable<void>;
      /** Stubs every API route with a stateful in-memory backend. Yields the db. */
      mockApi(db?: MockDb): Chainable<MockDb>;
      /** Runs axe-core against WCAG 2.x A/AA rules for the current page. */
      checkPageA11y(context?: string): Chainable<void>;
    }
  }
}

Cypress.Commands.add('login', (user: E2EUser = DEFAULT_USER) => {
  seedCognitoSession(user);
});

Cypress.Commands.add('mockApi', (db: MockDb = seedDb()) => {
  mockApi(db);
  return cy.wrap(db, { log: false });
});

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function logViolations(violations: import('axe-core').Result[]) {
  cy.task(
    'table',
    violations.map(({ id, impact, description, nodes }) => ({ id, impact, description, nodes: nodes.length })),
    { log: false },
  );
}

Cypress.Commands.add('checkPageA11y', (context?: string) => {
  cy.injectAxe();
  cy.checkA11y(
    context,
    {
      runOnly: { type: 'tag', values: WCAG_TAGS },
      // Third-party Amplify Authenticator markup is out of our control
      // (tracked upstream); our own UI around it is still checked.
      exclude: [['[data-amplify-authenticator]']],
    } as Parameters<typeof cy.checkA11y>[1],
    logViolations,
  );
});

beforeEach(() => {
  // Default to a clean, English UI – specs override as needed.
  cy.clearAllLocalStorage();
  cy.clearAllCookies();

  // Run with the OS "reduce motion" preference: the app then collapses its transitions, so axe
  // never measures colour contrast mid-fade (flaky) – and the reduced-motion path is exercised.
  if (Cypress.isBrowser({ family: 'chromium' })) {
    cy.wrap(
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] },
      }),
      { log: false },
    );
  }
});
