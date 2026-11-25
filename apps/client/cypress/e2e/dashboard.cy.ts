describe('Dashboard', () => {
  beforeEach(() => {
    cy.mockApi();
    cy.login();
    cy.visit('/');
    cy.wait(['@getPortfolios', '@getQuotes']);
  });

  it('shows portfolios, allocation chart and the assets table', () => {
    cy.title().should('eq', 'Dashboard – AssetFolio');
    cy.findByRole('main').should('exist');

    cy.findByRole('region', { name: 'My Portfolios' }).within(() => {
      cy.findByRole('heading', { level: 3, name: 'Long-term growth' }).should('be.visible');
      cy.findByRole('heading', { level: 3, name: 'Emergency fund' }).should('be.visible');
      cy.findByText('Stocks: 1').should('be.visible');
    });

    cy.findByRole('region', { name: 'Asset Allocation' }).within(() => {
      // 10 AAPL * 200 + 0.1 BTC * 50 000 + 1 000 EUR * 1.1 = 8 100 USD
      cy.findByRole('group', { name: /Pie chart\. Total: 8100\.00 \$/ }).should('exist');
      cy.findAllByRole('button', { name: /of total$/ }).should('have.length', 3);
    });

    cy.findByRole('table', { name: 'All assets' }).within(() => {
      cy.findAllByRole('row').should('have.length', 4); // header + 3 assets
      // default sort: value, descending
      cy.findAllByRole('row').eq(1).should('contain.text', 'BTC').and('contain.text', '5000.00 $');
      cy.findByRole('columnheader', { name: /Value/ }).should('have.attr', 'aria-sort', 'descending');
    });
  });

  it('sorts the assets table by a column', () => {
    cy.findByRole('table', { name: 'All assets' }).within(() => {
      cy.findByRole('button', { name: /^Asset/ }).click();
      cy.findByRole('columnheader', { name: /^Asset/ }).should('have.attr', 'aria-sort', 'ascending');
      cy.findAllByRole('row').eq(1).should('contain.text', 'AAPL');
    });
  });

  it('filters portfolios', () => {
    cy.findByRole('combobox', { name: 'Portfolios' }).click();
    cy.findByRole('option', { name: 'Emergency fund' }).click();
    cy.get('body').type('{esc}');

    cy.findByRole('table', { name: 'All assets' }).within(() => {
      cy.findAllByRole('row').should('have.length', 3);
      cy.findByText('EUR').should('not.exist');
    });
  });

  it('opens an asset for editing from the chart with the keyboard', () => {
    cy.findByRole('button', { name: /^BTC \(Crypto\)/ }).focus().type('{enter}');

    cy.findByRole('dialog', { name: /Long-term growth/ }).within(() => {
      cy.findByText('Edit asset').should('exist');
      cy.findByRole('button', { name: 'Change' }).should('be.enabled');
    });
  });

  it('switches between pie and bar chart', () => {
    cy.findByRole('button', { name: 'Bar chart' }).click().should('have.attr', 'aria-pressed', 'true');
    cy.findByRole('group', { name: /^Bar chart/ }).should('exist');
    cy.reload();
    cy.findByRole('button', { name: 'Bar chart' }).should('have.attr', 'aria-pressed', 'true');
  });

  it('offers a skip link that moves focus to the main content', () => {
    cy.findByRole('link', { name: 'Skip to main content' }).focus().should('be.visible').click();
    cy.focused().should('have.attr', 'id', 'main-content');
  });

  it('honours prefers-reduced-motion', () => {
    cy.window().its('matchMedia').should((matchMedia) => {
      expect(matchMedia('(prefers-reduced-motion: reduce)').matches).to.eq(true);
    });
    cy.findByRole('table', { name: 'All assets' })
      .find('tbody tr')
      .first()
      .should(($row) => {
        expect(parseFloat(getComputedStyle($row[0]).transitionDuration)).to.be.lessThan(0.01);
      });
  });

  it('has no WCAG A/AA violations', () => {
    cy.findByRole('table', { name: 'All assets' }).should('be.visible');
    cy.checkPageA11y();
  });
});
