/**
 * cypress/e2e/03_favoritos.cy.ts
 * -----------------------------------------
 * Testa o sistema de favoritos do estudante (RF013):
 *   - Favoritar um imóvel a partir do catálogo
 *   - Visualizar a lista de favoritos
 *   - Remover um imóvel dos favoritos
 *   - Rota de favoritos bloqueada para não autenticados
 */

describe('Favoritos (RF013)', () => {
  beforeEach(() => {
    cy.loginAs('student');
    cy.visit('/catalogo');
  });

  it('CT-FAV-01 | favoritar um imóvel adiciona à lista de favoritos', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.intercept('POST', '**/api/favorites/**').as('addFav');
    cy.wait('@getRooms');

    cy.get('[data-testid="btn-favorite"]').first().click();
    cy.wait('@addFav').its('response.statusCode').should('eq', 201);

    cy.visit('/favoritos');
    cy.get('[data-testid="property-card"]').should('have.length.greaterThan', 0);
  });

  it('CT-FAV-02 | ícone de favorito fica destacado após favoritar', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms');

    cy.get('[data-testid="btn-favorite"]').first().as('btnFav');
    cy.get('@btnFav').click();
    cy.get('@btnFav').should(($button) => {
      const isFavorited = $button.hasClass('favorited')
        || $button.attr('aria-pressed') === 'true'
        || $button.css('color') === 'rgb(239, 68, 68)';
      expect(isFavorited).to.be.true;
    });
  });

  it('CT-FAV-03 | remover imóvel dos favoritos o tira da lista', () => {
    cy.intercept('DELETE', '**/api/favorites/**').as('removeFav');
    cy.visit('/favoritos');
    cy.get('[data-testid="btn-favorite"]').first().click();
    cy.wait('@removeFav').its('response.statusCode').should('eq', 200);
    cy.get('body').should(($body) => {
      const noCards = $body.find('[data-testid="property-card"]').length === 0;
      const emptyState = /nenhum favorito|lista vazia/i.test($body.text());
      expect(noCards || emptyState).to.be.true;
    });
  });

  it('CT-FAV-04 | página de favoritos sem login redireciona para /login', () => {
    cy.window().then((win) => win.sessionStorage.clear());
    cy.visit('/favoritos');
    cy.url().should('include', '/login');
  });

  it('CT-FAV-05 | favoritos exibem foto, título e valor do imóvel', () => {
    cy.visit('/favoritos');
    cy.get('[data-testid="property-card"]').first().within(() => {
      cy.get('img').should('exist');
      cy.get('[data-testid="property-card-title"]').should('not.be.empty');
      cy.get('[data-testid="property-card-price"]').should('contain.text', 'R$');
    });
  });
});
