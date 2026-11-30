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

  const MOCK_ROOMS = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      titulo: 'Kitnet Próxima à UFC',
      nome: 'Quarto Individual 1',
      tipoImovel: 'Kitnet',
      tipoVaga: 'INDIVIDUAL',
      valorMensal: 550,
      status: 'ATIVO',
      bairro: 'Centro',
      contasInclusas: ['Água', 'Internet'],
      tags: ['Casa Silenciosa'],
      especificacoes: { quantidadeQuartos: 1, banheiros: 1 },
      foto: null,
      distanciaM: 850,
      distanciasM: { UECE: 1200, UFC: 850, RODOVIARIA: 900 },
      verificado: true,
      compat: null,
      avaliacaoMedia: 4.8,
      totalAvaliacoes: 2,
    },
  ];

  const MOCK_DETAIL = {
    ...MOCK_ROOMS[0],
    descricao: 'Kitnet mobiliada próxima ao campus.',
    endereco: 'Rua das Flores',
    numero: '120',
    cep: '63900-000',
    latitude: -4.9701,
    longitude: -39.0154,
    regras: ['Silêncio após 22h'],
    fotos: { capa: ['data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='] },
    owner: { id: 'owner-1', nome: 'Proprietário Teste', verificado: true },
    avaliacoes: [{ nota: 5, comentario: 'Excelente ambiente!', em: '2026-05-01T00:00:00.000Z' }],
  };

  beforeEach(() => {
    cy.intercept('GET', '**/api/rooms*', { body: MOCK_ROOMS }).as('getRooms');
    cy.intercept('GET', '**/api/rooms/*', { body: MOCK_DETAIL }).as('getRoomDetail');
    cy.visit('/catalogo');
    cy.wait('@getRooms');
    cy.get(CARD).should('have.length.greaterThan', 0);
  });

  it('CT-CAT-01 | catálogo carrega e exibe ao menos um card de imóvel', () => {
    cy.get(CARD).should('have.length.greaterThan', 0);
  });

  it('CT-CAT-02 | filtro por preço máximo exibe apenas imóveis dentro do valor', () => {
    const limite = 700;
    cy.contains('label', 'Filtrar por valor máximo').find('input[type="checkbox"]').check({ force: true });
    cy.get('#max-preco').should('not.be.disabled').then(($el) => {
      const input = $el[0] as HTMLInputElement & { _valueTracker?: { setValue: (v: string) => void } };
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      setter?.call(input, String(limite));
      input._valueTracker?.setValue('');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    cy.intercept('GET', '**/api/rooms?*', { body: MOCK_ROOMS }).as('filteredRooms');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@filteredRooms').its('request.url').should('include', `maxPreco=${limite}`);
    cy.get(`${CARD} .text-lg.font-bold`).each(($el) => {
      const valor = parseFloat($el.text().replace('R$', '').replace('/mês', '').replace(/\./g, '').replace(',', '.').trim());
      expect(valor).to.be.lte(limite);
    });
  });

  it('CT-CAT-03 | filtro por campus UFC retorna imóveis com distância informada', () => {
    cy.get('#campus').select('UFC');
    cy.intercept('GET', '**/api/rooms?*', { body: MOCK_ROOMS }).as('filteredRooms');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@filteredRooms').its('request.url').should('include', 'campus=UFC');
    cy.get(CARD).should('have.length.greaterThan', 0);
    cy.get(CARD).first().invoke('text').should('match', /km|\d+\s*m\b/i);
  });

  it('CT-CAT-04 | filtro por faixa de distância Até 1 km com campus UECE envia parâmetro', () => {
    cy.get('#campus').select('UECE');
    cy.contains('button', 'Até 1 km').click();
    cy.intercept('GET', '**/api/rooms?*', { body: MOCK_ROOMS }).as('filteredRooms');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@filteredRooms').then(({ request }) => {
      expect(request.url).to.include('campus=UECE');
      expect(request.url).to.include('faixaDistancia=ATE_1KM');
    });
  });

  it('CT-CAT-05 | filtro "Todos inclusos" marca contaInclusa=TODOS na requisição', () => {
    cy.contains('button', 'Todos inclusos').click();
    cy.intercept('GET', '**/api/rooms?*', { body: MOCK_ROOMS }).as('filteredRooms');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@filteredRooms').its('request.url').should('include', 'contaInclusa=TODOS');
  });

  it('CT-CAT-06 | filtro por tag "Casa Silenciosa" envia tags na requisição', () => {
    cy.contains('span.chip', 'Casa Silenciosa').click();
    cy.intercept('GET', '**/api/rooms?*', { body: MOCK_ROOMS }).as('filteredRooms');
    cy.contains('button', 'Filtrar anúncios').click();

    cy.wait('@filteredRooms').its('request.url').should('include', 'tags=');
  });

  it('CT-CAT-07 | busca sem resultados exibe mensagem de lista vazia', () => {
    cy.intercept('GET', '**/api/rooms*', { body: [] }).as('emptyRooms');
    cy.contains('button', 'Filtrar anúncios').click();
    cy.wait('@emptyRooms');
    cy.contains(/nenhum an[uú]ncio ativo corresponde/i).should('exist');
  });

  it('CT-CAT-08 | clicar em um card abre a página de detalhe do imóvel', () => {
    cy.get(`${CARD} a`).first().click();
    cy.url().should('match', /\/imoveis\/[a-f0-9-]{36}/);
  });

  it('CT-CAT-09 | página de detalhe exibe fotos, endereço e mapa Leaflet', () => {
    cy.get(`${CARD} a`).first().click();
    cy.wait('@getRoomDetail').its('response.statusCode').should('eq', 200);
    cy.get('img').should('have.length.greaterThan', 0);
    cy.contains('Localização no mapa').should('exist');
    cy.get('.leaflet-container', { timeout: 10000 }).should('exist');
  });

  it('CT-CAT-10 | página de detalhe exibe seção de avaliações', () => {
    cy.get(`${CARD} a`).first().click();
    cy.wait('@getRoomDetail');
    cy.contains(/avalia[cç][oõ]es/i).should('exist');
    cy.contains('Excelente ambiente!').should('exist');
  });
});
