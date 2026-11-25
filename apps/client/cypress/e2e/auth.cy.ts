describe('Authentication & login page', () => {
  it('redirects anonymous users from the dashboard to /login', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/login');
    cy.findByRole('heading', { level: 1, name: 'Welcome to AssetFolio' }).should('be.visible');
    cy.title().should('eq', 'Sign in – AssetFolio');
  });

  it('renders the Cognito sign-in form', () => {
    cy.visit('/login');
    cy.findByLabelText(/email/i).should('be.visible');
    cy.findByLabelText(/^password/i).should('exist');
  });

  it('lets the user switch language and keeps <html lang> in sync', () => {
    cy.visit('/login');
    cy.get('html').should('have.attr', 'lang', 'en');

    cy.findByRole('group', { name: 'Language' }).within(() => {
      cy.findByRole('button', { name: /Polski/ }).click().should('have.attr', 'aria-pressed', 'true');
    });

    cy.get('html').should('have.attr', 'lang', 'pl');
    cy.findByRole('heading', { level: 1, name: 'Witaj w AssetFolio' }).should('be.visible');
    cy.title().should('eq', 'Logowanie – AssetFolio');
  });

  it('switches to the dark theme from the login toolbar', () => {
    cy.visit('/login');
    cy.findByRole('button', { name: 'Dark' }).click().should('have.attr', 'aria-pressed', 'true');
    cy.window().then((win) => {
      const settings = JSON.parse(win.localStorage.getItem('assetfolio_settings') ?? '{}');
      expect(settings.themeMode).to.eq('dark');
    });
  });

  it('has no WCAG A/AA violations', () => {
    cy.visit('/login');
    cy.findByRole('heading', { level: 1 }).should('be.visible');
    cy.checkPageA11y();
  });

  it('lets a signed-in user straight into the dashboard', () => {
    cy.mockApi();
    cy.login();
    cy.visit('/login');
    cy.location('pathname').should('eq', '/');
    cy.findByRole('heading', { level: 1, name: 'AssetFolio' }).should('be.visible');
    cy.findByText('e2e.user@example.com').should('be.visible');
  });
});
