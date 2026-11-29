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

/**
 * Realiza login via API (sem passar pela UI) e injeta o token no sessionStorage.
 * Mais rápido que digitar no formulário a cada teste.
 */
Cypress.Commands.add('loginAs', (role: 'student' | 'owner' | 'admin') => {
  const credentials = {
    student: { email: Cypress.env('studentEmail'), password: Cypress.env('studentPassword') },
    owner:   { email: Cypress.env('ownerEmail'),   password: Cypress.env('ownerPassword')   },
    admin:   { email: Cypress.env('adminEmail'),   password: Cypress.env('adminPassword')   },
  };
  const { email, password } = credentials[role];

  cy.request('POST', `${Cypress.env('apiUrl')}/auth/login`, { email, senha: password })
    .then((res) => {
      window.sessionStorage.setItem('nh_token', res.body.token);
    });
  cy.visit('/');
});

/** Login direto pelo formulário da UI. */
Cypress.Commands.add('loginWithCredentials', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('input[type="email"]').type(email);
  cy.get('input[type="password"]').type(password);
  cy.get('button[type="submit"]').click();
  cy.url().should('not.include', '/login');
});

/** Clica no botão de logout da Navbar. */
Cypress.Commands.add('logout', () => {
  cy.get('[data-testid="navbar-logout"]').click();
  cy.url().should('include', '/login');
});

/** Seleciona elemento por data-testid. */
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`);
});

/** Aguarda a API responder (rede ociosa por 500 ms). */
Cypress.Commands.add('waitForApi', () => {
  cy.intercept(`${Cypress.env('apiUrl')}/**`).as('anyApi');
  cy.wait('@anyApi', { timeout: 6000 }).its('response.statusCode').should('be.lessThan', 500);
});

export {};
