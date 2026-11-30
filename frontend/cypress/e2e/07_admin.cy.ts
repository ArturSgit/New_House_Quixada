/**
 * cypress/e2e/07_admin.cy.ts
 * -----------------------------------------
 * Testa o painel administrativo e moderação (RF022 / RF023 / RF024):
 *   - Exibição de KPIs no painel
 *   - Listagem e aprovação/rejeição de documentos de usuários (aba Validação de Cadastros)
 *   - Listagem e aprovação de anúncios em análise (aba Aprovação de Anúncios)
 *   - Listagem e resolução de denúncias (aba Denúncias)
 */

describe('Painel Administrativo (RF022 / RF023 / RF024)', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api/auth/me', {
      body: { id: 'admin-1', nome: 'Administrador', role: 'ADMIN', statusVerificacao: 'VERIFICADO', token: 'cypress-admin' },
    });
    cy.intercept('GET', '**/api/admin/kpis', {
      body: { cadastrosPendentes: 1, anunciosRevisao: 1, denunciasAbertas: 1 },
    }).as('getKpis');

    cy.visit('/admin', {
      onBeforeLoad(win) {
        win.sessionStorage.setItem('nh_token', 'cypress-admin');
      },
    });
  });

  it('CT-ADM-01 | painel exibe KPIs de cadastros, anúncios e denúncias', () => {
    cy.wait('@getKpis').its('response.statusCode').should('eq', 200);
    cy.contains('Cadastros Pendentes').should('exist');
    cy.contains('Anúncios para Revisão').should('exist');
    cy.contains('Denúncias Abertas').should('exist');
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

    cy.contains('button', 'Validação de Cadastros').click();
    cy.wait('@getPendingUsers');
    cy.contains('Estudante Pendente').should('exist');
    cy.contains('button', 'Aprovar').click();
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

    cy.contains('button', 'Validação de Cadastros').click();
    cy.wait('@getPendingUsers');
    cy.contains('Documento Ilegível').should('exist');
    cy.window().then((win) => cy.stub(win, 'prompt').returns('Documento ilegível'));
    cy.contains('button', 'Recusar').click();
    cy.wait('@rejectUser').its('request.body.motivo').should('eq', 'Documento ilegível');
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

    cy.contains('button', 'Aprovação de Anúncios').click();
    cy.wait('@getPendingRooms');
    cy.contains('Casa Central - Quarto 1').should('exist');
    cy.contains('button', 'Aprovar Anúncio').click();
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

    cy.contains('button', 'Denúncias').click();
    cy.wait('@getReports');
    cy.contains('Kitnet Suspeita - Quarto A').should('exist');
    cy.contains('button', 'Manter Anúncio').click();
    cy.wait('@resolveReport').its('request.body.acao').should('eq', 'MANTER');
  });
});
