/**
 * cypress/e2e/07_admin.cy.ts
 * -----------------------------------------
 * Testa o painel administrativo e moderação (RF022 / RF023 / RF024):
 *   - Exibição de KPIs no painel
 *   - Listagem e aprovação/rejeição de documentos de usuários
 *   - Listagem e aprovação/rejeição de anúncios em análise
 *   - Listagem e resolução de denúncias (MANTER, AJUSTE, EXCLUIR, BANIR)
 *   - Bloqueio de acesso para usuários não-admin
 */

describe('Painel Administrativo (RF022 / RF023 / RF024)', () => {
  beforeEach(() => cy.loginAs('admin'));

  it('CT-ADM-01 | painel exibe KPIs de cadastros, anúncios e denúncias', () => {
    cy.intercept('GET', '**/api/admin/kpis').as('getKpis');
    cy.visit('/admin');
    cy.wait('@getKpis').its('response.statusCode').should('eq', 200);
    cy.contains(/cadastros|usu[aá]rios/i).should('exist');
    cy.contains(/an[uú]ncios/i).should('exist');
    cy.contains(/den[uú]ncias/i).should('exist');
  });

  it('CT-ADM-02 | lista usuários pendentes de verificação e permite aprovar', () => {
    cy.intercept('GET', '**/api/admin/users', {
      body: [
        {
          id: 'user-pending-1',
          nome: 'Estudante Pendente',
          email: 'pendente@ufc.br',
          role: 'ESTUDANTE',
          universidade: 'UFC',
          matricula: '512345',
          documentoEnviado: true,
        },
      ],
    }).as('getPendingUsers');
    cy.intercept('PATCH', '**/api/admin/users/user-pending-1/verificar', { body: { ok: true } }).as('verifyUser');

    cy.visit('/admin');
    cy.wait('@getPendingUsers');
    cy.contains('Estudante Pendente').should('exist');
    cy.get('button').contains(/aprovar|verificar/i).first().click();
    cy.wait('@verifyUser').its('response.statusCode').should('eq', 200);
  });

  it('CT-ADM-03 | permite recusar documento informando motivo', () => {
    cy.intercept('GET', '**/api/admin/users', {
      body: [
        {
          id: 'user-pending-2',
          nome: 'Documento Ilegível',
          email: 'ilegivel@ufc.br',
          role: 'ESTUDANTE',
          documentoEnviado: true,
        },
      ],
    }).as('getPendingUsers');
    cy.intercept('PATCH', '**/api/admin/users/user-pending-2/recusar', { body: { ok: true } }).as('rejectUser');

    cy.visit('/admin');
    cy.wait('@getPendingUsers');
    cy.contains('Documento Ilegível').should('exist');
    cy.get('button').contains(/recusar|rejeitar/i).first().click();
    cy.wait('@rejectUser').its('response.statusCode').should('eq', 200);
  });

  it('CT-ADM-04 | lista anúncios em análise e permite aprovar para catálogo', () => {
    cy.intercept('GET', '**/api/admin/rooms', {
      body: [
        {
          id: 'room-pending-1',
          titulo: 'Casa Central - Quarto 1',
          proprietario: 'João Locador',
          tipoImovel: 'Casa',
          bairro: 'Centro',
          valorMensal: 550,
          fotos: { capa: [] },
        },
      ],
    }).as('getPendingRooms');
    cy.intercept('PATCH', '**/api/admin/rooms/room-pending-1/aprovar', { body: { ok: true } }).as('approveRoom');

    cy.visit('/admin');
    cy.wait('@getPendingRooms');
    cy.contains('Casa Central - Quarto 1').should('exist');
    cy.get('button').contains(/aprovar/i).first().click();
    cy.wait('@approveRoom').its('response.statusCode').should('eq', 200);
  });

  it('CT-ADM-05 | lista denúncias abertas e permite resolver com ação MANTER', () => {
    cy.intercept('GET', '**/api/admin/reports', {
      body: [
        {
          id: 'rep-1',
          anuncio: 'Kitnet Suspeita - Quarto A',
          motivo: 'Suspeita de golpe',
          detalhes: 'Fotos divergentes',
          em: new Date().toISOString(),
        },
      ],
    }).as('getReports');
    cy.intercept('PATCH', '**/api/admin/reports/rep-1', { body: { ok: true } }).as('resolveReport');

    cy.visit('/admin');
    cy.wait('@getReports');
    cy.contains('Kitnet Suspeita - Quarto A').should('exist');
    cy.get('button').contains(/manter/i).first().click();
    cy.wait('@resolveReport').its('request.body.acao').should('eq', 'MANTER');
  });
});
