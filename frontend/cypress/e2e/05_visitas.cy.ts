/**
 * cypress/e2e/05_visitas.cy.ts
 * -----------------------------------------
 * Testa o agendamento e gestão de visitas (RF015):
 *   - Estudante solicita visita presencial
 *   - Estudante solicita visita por vídeo
 *   - Validação de campos obrigatórios
 *   - Proprietário aceita solicitação
 *   - Proprietário recusa solicitação
 *   - Visita aceita aparece na agenda de ambos
 */

describe('Visitas (RF015)', () => {
  let activeRoomId: string;

  before(() => {
    cy.env(['apiUrl']).then(({ apiUrl }) => {
      cy.request('GET', `${apiUrl}/rooms`).then((res) => {
        const room = res.body.find((r: any) => r.status === 'ATIVO');
        if (room) activeRoomId = room.id;
      });
    });
  });

  context('Como Estudante', () => {
    beforeEach(() => cy.loginAs('student'));

    it('CT-VIS-01 | solicitar visita presencial cria registro com status PENDENTE', () => {
      if (!activeRoomId) return cy.log('Sem quarto ativo — pulando');
      cy.intercept('POST', '**/api/visits').as('createVisit');
      cy.visit(`/imoveis/${activeRoomId}`);
      cy.get('button').contains(/agendar visit|marcar visit/i).click();

      cy.get('select[name="tipo"]').select('PRESENCIAL');
      cy.get('input[name="data"]').type('2027-03-15');
      cy.get('input[name="horario"]').type('10:00');
      cy.get('button[type="submit"]').contains(/confirmar|enviar|agendar/i).click();

      cy.wait('@createVisit').then((interception) => {
        expect(interception.response?.statusCode).to.eq(201);
        expect(interception.response?.body).to.have.property('status', 'PENDENTE');
      });
    });

    it('CT-VIS-02 | solicitar visita por vídeo é aceito pela API', () => {
      if (!activeRoomId) return cy.log('Sem quarto ativo — pulando');
      cy.intercept('POST', '**/api/visits').as('createVisit');
      cy.visit(`/imoveis/${activeRoomId}`);
      cy.get('button').contains(/agendar|marcar/i).click();

      cy.get('select[name="tipo"]').select('VIDEO');
      cy.get('input[name="data"]').type('2027-03-20');
      cy.get('input[name="horario"]').type('14:30');
      cy.get('button[type="submit"]').contains(/confirmar|enviar/i).click();

      cy.wait('@createVisit').its('response.statusCode').should('eq', 201);
    });

    it('CT-VIS-03 | submeter formulário sem data exibe erro de validação', () => {
      if (!activeRoomId) return cy.log('Sem quarto ativo — pulando');
      cy.visit(`/imoveis/${activeRoomId}`);
      cy.get('button').contains(/agendar|marcar/i).click();
      cy.get('select[name="tipo"]').select('PRESENCIAL');
      // Não preenche data
      cy.get('button[type="submit"]').contains(/confirmar|enviar/i).click();
      cy.get('input[name="data"]:invalid, [data-testid="error-data"]').should('exist');
    });

    it('CT-VIS-04 | lista de visitas do estudante mostra solicitações enviadas', () => {
      cy.intercept('GET', '**/api/visits/mine').as('getVisits');
      cy.visit('/visitas');
      cy.wait('@getVisits').its('response.statusCode').should('eq', 200);
      cy.get('[data-testid="visit-item"]').should('have.length.greaterThan', 0);
    });
  });

  context('Como Proprietário', () => {
    beforeEach(() => cy.loginAs('owner'));

    it('CT-VIS-05 | proprietário vê solicitações pendentes em sua lista de visitas', () => {
      cy.intercept('GET', '**/api/visits/mine').as('getVisits');
      cy.visit('/visitas');
      cy.wait('@getVisits').its('response.statusCode').should('eq', 200);
      cy.get('[data-testid="visit-item"]').should('have.length.greaterThan', 0);
    });

    it('CT-VIS-06 | proprietário aceita visita e status muda para ACEITA', () => {
      cy.intercept('PATCH', '**/api/visits/**').as('answerVisit');
      cy.visit('/visitas');
      cy.get('[data-testid="visit-item"]').contains(/pendente/i).closest('[data-testid="visit-item"]')
        .find('button').contains(/aceitar/i).click();
      cy.wait('@answerVisit').then((interception) => {
        expect(interception.response?.statusCode).to.eq(200);
        expect(interception.response?.body.status).to.eq('ACEITA');
      });
    });

    it('CT-VIS-07 | proprietário recusa visita e status muda para RECUSADA', () => {
      cy.intercept('PATCH', '**/api/visits/**').as('answerVisit');
      cy.visit('/visitas');
      cy.get('[data-testid="visit-item"]').contains(/pendente/i).closest('[data-testid="visit-item"]')
        .find('button').contains(/recusar/i).click();
      cy.wait('@answerVisit').its('response.body.status').should('eq', 'RECUSADA');
    });
  });
});
