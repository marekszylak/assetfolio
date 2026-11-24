import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3100',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 8000,
    retries: { runMode: 2, openMode: 0 },
    setupNodeEvents(on) {
      on('task', {
        // Prints axe violations in the terminal (CI logs), not only in the Cypress runner
        table(rows: unknown[]) {
          if (rows.length) console.table(rows);
          return null;
        },
      });
    },
    env: {
      // Must match .env.e2e – every request to this origin is stubbed with cy.intercept
      apiUrl: 'http://localhost:4000',
      cognitoClientId: 'e2etestclientid000000000',
      cognitoUserPoolId: 'eu-central-1_E2ETEST0',
      cognitoRegion: 'eu-central-1',
    },
  },
});
