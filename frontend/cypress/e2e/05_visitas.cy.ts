/**
 * cypress/e2e/05_visitas.cy.ts
 * -----------------------------------------
 * Testa o agendamento e gestão de visitas (RF015):
 *   - Estudante solicita visita presencial e por vídeo
 *   - Validação de campos obrigatórios (botão desabilitado sem data/hora)
 *   - Listagem de visitas do estudante
 *   - Proprietário aceita e recusa solicitações
 */

describe('Visitas (RF015)', () => {
  const ROOM_ID = '11111111-1111-1111-1111-111111111111';

  const MOCK_DETAIL = {
    id: ROOM_ID,
    titulo: 'Kitnet Centro',
    nome: 'Quarto 1',
    tipoImovel: 'Kitnet',
    tipoVaga: 'INDIVIDUAL',
    valorMensal: 550,
    status: 'ATIVO',
    bairro: 'Centro',
    endereco: 'Rua das Flores',
    numero: '10',
    cep: '63900-000',
    latitude: -4.9701,
    longitude: -39.0154,
    contasInclusas: ['Água'],
    tags: [],
    regras: [],
    especificacoes: {},
    fotos: {},
    owner: { id: 'owner-1', nome: 'Proprietário Teste', verificado: true },
    avaliacaoMedia: null,
    avaliacoes: [],
  };

  context('Como Estudante', () => {
    beforeEach(() => {
      cy.loginAs('student');
      cy.intercept('GET', `**/api/rooms/${ROOM_ID}`, { body: MOCK_DETAIL }).as('getRoom');
    });

    it('CT-VIS-01 | solicitar visita presencial cria registro com status PENDENTE', () => {
      cy.intercept('POST', '**/api/visits', { statusCode: 201, body: { id: 'v1', status: 'PENDENTE' } }).as('createVisit');
      cy.visit(`/imoveis/${ROOM_ID}`);
      cy.wait('@authMe');
      cy.wait('@getRoom');

      cy.contains('button', 'Agendar Visita').click();
      cy.contains('button.chip', 'Visita Presencial').click();
      cy.get('#visit-date').type('2027-03-15');
      cy.get('#visit-time').type('10:00');
      cy.contains('button', 'Enviar Solicitação de Visita').click();

      cy.wait('@createVisit').its('response.statusCode').should('eq', 201);
      cy.contains(/solicita[cç][aã]o de visita enviada/i).should('exist');
    });

    it('CT-VIS-02 | solicitar visita por vídeo envia tipo VIDEO', () => {
      cy.intercept('POST', '**/api/visits', { statusCode: 201, body: { id: 'v2', status: 'PENDENTE' } }).as('createVisit');
      cy.visit(`/imoveis/${ROOM_ID}`);
      cy.wait('@authMe');
      cy.wait('@getRoom');

      cy.contains('button', 'Agendar Visita').click();
      cy.contains('button.chip', 'Videochamada').click();
      cy.get('#visit-date').type('2027-03-20');
      cy.get('#visit-time').type('14:30');
      cy.contains('button', 'Enviar Solicitação de Visita').click();

      cy.wait('@createVisit').its('request.body.tipo').should('eq', 'VIDEO');
    });

    it('CT-VIS-03 | botão de envio permanece desabilitado sem data e horário', () => {
      cy.visit(`/imoveis/${ROOM_ID}`);
      cy.wait('@authMe');
      cy.wait('@getRoom');
      cy.contains('button', 'Agendar Visita').click();
      cy.contains('button', 'Enviar Solicitação de Visita').should('be.disabled');
    });

    it('CT-VIS-04 | lista de visitas do estudante mostra solicitações enviadas', () => {
      cy.intercept('GET', '**/api/visits/mine', {
        body: [
          {
            id: 'v1',
            roomId: ROOM_ID,
            titulo: 'Kitnet Centro - Quarto 1',
            proprietario: 'Proprietário Teste',
            tipo: 'PRESENCIAL',
            data: '2027-03-15',
            horario: '10:00',
            status: 'PENDENTE',
          },
        ],
      }).as('getVisits');

      cy.visit('/visitas');
      cy.wait('@getVisits').its('response.statusCode').should('eq', 200);
      cy.get('main article').should('have.length.greaterThan', 0);
      cy.contains('Kitnet Centro - Quarto 1').should('exist');
    });
  });

  context('Como Proprietário', () => {
    beforeEach(() => cy.loginAs('owner'));

    const PENDING_VISIT = {
      id: 'v-pending',
      roomId: ROOM_ID,
      titulo: 'Kitnet Centro - Quarto 1',
      estudante: 'Estudante Teste',
      tipo: 'PRESENCIAL',
      data: '2027-03-15',
      horario: '10:00',
      status: 'PENDENTE',
    };

    it('CT-VIS-05 | proprietário vê solicitações pendentes em sua lista de visitas', () => {
      cy.intercept('GET', '**/api/visits/mine', { body: [PENDING_VISIT] }).as('getVisits');
      cy.visit('/visitas');
      cy.wait('@getVisits').its('response.statusCode').should('eq', 200);
      cy.get('main article').should('have.length', 1);
      cy.contains('Solicitante: Estudante Teste').should('exist');
    });

    it('CT-VIS-06 | proprietário aceita visita e envia PATCH com status ACEITA', () => {
      cy.intercept('GET', '**/api/visits/mine', { body: [PENDING_VISIT] }).as('getVisits');
      cy.intercept('PATCH', '**/api/visits/v-pending', { body: { ...PENDING_VISIT, status: 'ACEITA' } }).as('answerVisit');

      cy.visit('/visitas');
      cy.wait('@getVisits');
      cy.contains('button', 'Aceitar').click();
      cy.wait('@answerVisit').its('request.body.status').should('eq', 'ACEITA');
    });

    it('CT-VIS-07 | proprietário recusa visita e envia PATCH com status RECUSADA', () => {
      cy.intercept('GET', '**/api/visits/mine', { body: [PENDING_VISIT] }).as('getVisits');
      cy.intercept('PATCH', '**/api/visits/v-pending', { body: { ...PENDING_VISIT, status: 'RECUSADA' } }).as('answerVisit');

      cy.visit('/visitas');
      cy.wait('@getVisits');
      cy.contains('button', 'Recusar').click();
      cy.wait('@answerVisit').its('request.body.status').should('eq', 'RECUSADA');
    });
  });
});
