// cypress/support/commands.ts
// Comandos customizados reutilizáveis em todos os testes

declare global {
  namespace Cypress {
    interface Chainable {
      loginAs(role: 'student' | 'owner' | 'admin'): Chainable<void>;
      loginWithCredentials(email: string, password: string): Chainable<void>;
      logout(): Chainable<void>;
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>;
      waitForApi(): Chainable<void>;
    }
  }
}

const MOCK_USERS = {
  student: {
    id: 'student-cypress',
    nome: 'Estudante Teste',
    email: 'estudante.teste@ufc.br',
    role: 'ESTUDANTE',
    statusVerificacao: 'VERIFICADO',
    estiloVida: ['Silêncio Absoluto'],
    token: 'cypress-token-student',
  },
  owner: {
    id: 'owner-cypress',
    nome: 'Proprietário Teste',
    email: 'proprietario.teste@email.com',
    role: 'PROPRIETARIO',
    statusVerificacao: 'VERIFICADO',
    token: 'cypress-token-owner',
  },
  admin: {
    id: 'admin-cypress',
    nome: 'Administrador',
    email: 'admin@newhouse.com',
    role: 'ADMIN',
    statusVerificacao: 'VERIFICADO',
    token: 'cypress-token-admin',
  },
} as const;

/**
 * Autentica o papel informado de forma determinística via interceptação de /auth/me
 * e injeção do token no sessionStorage, evitando falhas por massa ausente no banco.
 */
Cypress.Commands.add('loginAs', (role: 'student' | 'owner' | 'admin') => {
  const user = MOCK_USERS[role];
  cy.intercept('GET', '**/api/auth/me', { body: user }).as('authMe');
  cy.intercept('GET', '**/api/conversations/unread-count', { body: { count: 0 } });
  cy.window().then((win) => {
    win.sessionStorage.setItem('nh_token', user.token);
  });
});

/** Login direto pelo formulário da UI. */
Cypress.Commands.add('loginWithCredentials', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('#email').type(email);
  cy.get('#senha').type(password);
  cy.contains('form button', /^Entrar$/).click();
  cy.url().should('not.include', '/login');
});

/** Clica no botão de logout da Navbar. */
Cypress.Commands.add('logout', () => {
  cy.contains('button', 'Sair').click();
  cy.url().should('include', '/login');
});

/** Seleciona elemento por data-testid. */
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`);
});

/** Aguarda a API responder (rede ociosa por 500 ms). */
Cypress.Commands.add('waitForApi', () => {
  cy.env(['apiUrl']).then(({ apiUrl }) => {
    cy.intercept(`${apiUrl}/**`).as('anyApi');
    cy.wait('@anyApi', { timeout: 6000 }).its('response.statusCode').should('be.lessThan', 500);
  });
});

export {};
