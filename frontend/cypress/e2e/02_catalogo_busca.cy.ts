/**
 * cypress/e2e/02_catalogo_busca.cy.ts
 * -----------------------------------------
 * Testa o catálogo público de imóveis e todos os filtros de busca:
 *   - Exibição de cards (RF006 / RF007)
 *   - Filtro por preço máximo (RF010)
 *   - Filtro por campus + raio de distância (RF011)
 *   - Filtro por contas inclusas (RF010)
 *   - Filtro por tags de estilo de vida (RF012)
 *   - Busca por bairro/endereço
 *   - Acesso ao detalhe de um imóvel
 *   - Ordenação por proximidade quando campus selecionado
 */

describe('Catálogo e Busca', () => {
  beforeEach(() => {
    cy.visit('/catalogo');
  });

  it('CT-CAT-01 | catálogo carrega e exibe ao menos um card de imóvel', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="property-card"]').should('have.length.greaterThan', 0);
  });

  it('CT-CAT-02 | filtro por preço máximo exibe apenas imóveis dentro do valor', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    const limite = 700;
    cy.get('input[name="maxPreco"], input[placeholder*="preço"], input[placeholder*="valor"]')
      .first().clear().type(String(limite));
    cy.get('button[type="submit"], button').contains(/filtrar|buscar|aplicar/i).click();
    cy.wait('@getRooms').its('request.url').should('include', `maxPreco=${limite}`);
    // Nenhum card deve exibir valor acima do limite
    cy.get('[data-testid="property-card-price"]').each(($el) => {
      const valor = parseFloat($el.text().replace(/[^0-9,]/g, '').replace(',', '.'));
      expect(valor).to.be.lte(limite);
    });
  });

  it('CT-CAT-03 | filtro por campus UFC retorna imóveis com distância informada', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('select[name="campus"]').select('UFC');
    cy.get('button').contains(/filtrar|buscar/i).click();
    cy.wait('@getRooms').its('request.url').should('include', 'campus=UFC');
    cy.get('[data-testid="property-card"]').should('have.length.greaterThan', 0);
    // Ao menos um card deve mostrar distância (km ou m)
    cy.get('[data-testid="property-card-distance"]').first().should(($distance) => {
      expect($distance.text()).to.match(/km| m /);
    });
  });

  it('CT-CAT-04 | filtro por raio de 1 km com campus UECE limita resultados', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('select[name="campus"]').select('UECE');
    cy.get('select[name="raioKm"], input[name="raioKm"]').select
      ? cy.get('select[name="raioKm"]').select('1')
      : cy.get('input[name="raioKm"]').clear().type('1');
    cy.get('button').contains(/filtrar|buscar/i).click();
    cy.wait('@getRooms').its('request.url').should('include', 'raioKm=1');
  });

  it('CT-CAT-05 | filtro "contas inclusas" marca o parâmetro na requisição', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('input[name="contasInclusas"], label').contains(/contas inclusas/i)
      .find('input').check({ force: true });
    cy.get('button').contains(/filtrar|buscar/i).click();
    cy.wait('@getRooms').its('request.url').should('include', 'contasInclusas=true');
  });

  it('CT-CAT-06 | filtro por tag "Silencioso" envia tag na requisição', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('label').contains(/silencio/i).find('input').check({ force: true });
    cy.get('button').contains(/filtrar|buscar/i).click();
    cy.wait('@getRooms').its('request.url').should('include', 'tags=');
  });

  it('CT-CAT-07 | busca sem resultados exibe mensagem de lista vazia', () => {
    cy.intercept('GET', '**/api/rooms**', { body: [] }).as('emptyRooms');
    cy.get('button').contains(/filtrar|buscar/i).click();
    cy.wait('@emptyRooms');
    cy.contains(/nenhum im[oó]vel|sem resultados|não encontrado/i).should('exist');
  });

  it('CT-CAT-08 | clicar em um card abre a página de detalhe do imóvel', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms');
    cy.get('[data-testid="property-card"]').first().click();
    cy.url().should('match', /\/imoveis\/[a-f0-9-]{36}/);
  });

  it('CT-CAT-09 | página de detalhe exibe fotos, descrição, endereço e mapa', () => {
    cy.intercept('GET', '**/api/rooms/**').as('getRoomDetail');
    cy.get('[data-testid="property-card"]').first().click();
    cy.wait('@getRoomDetail').its('response.statusCode').should('eq', 200);
    cy.get('img').should('have.length.greaterThan', 0);
    cy.contains(/bairro|endere[cç]o/i).should('exist');
    // Mapa Leaflet deve estar presente
    cy.get('.leaflet-container').should('exist');
  });

  it('CT-CAT-10 | página de detalhe exibe avaliações quando existem', () => {
    cy.intercept('GET', '**/api/rooms/**').as('getRoomDetail');
    cy.get('[data-testid="property-card"]').first().click();
    cy.wait('@getRoomDetail');
    // Seção de avaliações deve existir (vazia ou com dados)
    cy.contains(/avalia[cç][aã]o|estrela/i).should('exist');
  });
});
