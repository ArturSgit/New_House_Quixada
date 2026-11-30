/**
 * cypress/e2e/02_catalogo_busca.cy.ts
 * -----------------------------------------
 * Testa o catálogo público de imóveis e todos os filtros de busca:
 *   - Exibição de cards (RF006 / RF007)
 *   - Filtro por preço máximo (RF010)
 *   - Filtro por campus + faixa de distância (RF011)
 *   - Filtro por contas inclusas (RF010)
 *   - Filtro por tags de estilo de vida (RF012)
 *   - Acesso ao detalhe de um imóvel + mapa Leaflet + avaliações
 */

describe('Catálogo e Busca', () => {
  const CARD = 'div.card.p-0.overflow-hidden';
  beforeEach(() => {
    cy.visit('/catalogo');
  });

  it('CT-CAT-01 | catálogo carrega e exibe ao menos um card de imóvel', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms').its('response.statusCode').should('eq', 200);
    cy.get(CARD).should('have.length.greaterThan', 0);
  });

  it('CT-CAT-02 | filtro por preço máximo exibe apenas imóveis dentro do valor', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    const limite = 700;

    cy.contains('label', 'Filtrar por valor máximo').find('input[type="checkbox"]').check({ force: true });
    cy.get('#max-preco').then(($el) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      setter?.call($el[0], String(limite));
      $el[0].dispatchEvent(new Event('input', { bubbles: true }));
      $el[0].dispatchEvent(new Event('change', { bubbles: true }));
    });
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@getRooms').its('request.url').should('include', `maxPreco=${limite}`);
    cy.get(`${CARD} .text-lg.font-bold`).each(($el) => {
      const valor = parseFloat($el.text().replace('R$', '').replace('/mês', '').replace(/\./g, '').replace(',', '.').trim());
      expect(valor).to.be.lte(limite);
    });
  });

  it('CT-CAT-03 | filtro por campus UFC retorna imóveis com distância informada', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('#campus').select('UFC');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@getRooms').its('request.url').should('include', 'campus=UFC');
    cy.get(CARD).should('have.length.greaterThan', 0);
    cy.get(CARD).first().invoke('text').should('match', /km| m /i);
  });

  it('CT-CAT-04 | filtro por faixa de distância Até 1 km com campus UECE envia parâmetro', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.get('#campus').select('UECE');
    cy.contains('button', 'Até 1 km').click();
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@getRooms').then(({ request }) => {
      expect(request.url).to.include('campus=UECE');
      expect(request.url).to.include('faixaDistancia=ATE_1KM');
    });
  });

  it('CT-CAT-05 | filtro "Todos inclusos" marca contaInclusa=TODOS na requisição', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.contains('button', 'Todos inclusos').click();
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@getRooms').its('request.url').should('include', 'contaInclusa=TODOS');
  });

  it('CT-CAT-06 | filtro por tag "Casa Silenciosa" envia tags na requisição', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.contains('span.chip', 'Casa Silenciosa').click();
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@getRooms').its('request.url').should('include', 'tags=');
  });

  it('CT-CAT-07 | busca sem resultados exibe mensagem de lista vazia', () => {
    cy.intercept('GET', '**/api/rooms**', { body: [] }).as('emptyRooms');
    cy.contains('button', 'Filtrar anúncios').click();
    cy.wait('@emptyRooms');
    cy.contains(/nenhum an[uú]ncio ativo corresponde/i).should('exist');
  });

  it('CT-CAT-08 | clicar em um card abre a página de detalhe do imóvel', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms');
    cy.get(`${CARD} a`).first().click();
    cy.url().should('match', /\/imoveis\/[a-f0-9-]{36}/);
  });

  it('CT-CAT-09 | página de detalhe exibe fotos, endereço e mapa Leaflet', () => {
    cy.intercept('GET', '**/api/rooms/**').as('getRoomDetail');
    cy.get(`${CARD} a`).first().click();
    cy.wait('@getRoomDetail').its('response.statusCode').should('eq', 200);
    cy.get('img').should('have.length.greaterThan', 0);
    cy.contains('Localização no mapa').should('exist');
    cy.get('.leaflet-container').should('exist');
  });

  it('CT-CAT-10 | página de detalhe exibe seção de avaliações', () => {
    cy.intercept('GET', '**/api/rooms/**').as('getRoomDetail');
    cy.get(`${CARD} a`).first().click();
    cy.wait('@getRoomDetail');
    cy.contains(/avalia[cç][oõ]es/i).should('exist');
  });
});
