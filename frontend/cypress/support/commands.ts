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
  const credentialKeys = {
    student: ['studentEmail', 'studentPassword'],
    owner: ['ownerEmail', 'ownerPassword'],
    admin: ['adminEmail', 'adminPassword'],
  } as const;
  const [emailKey, passwordKey] = credentialKeys[role];

  return cy.env([emailKey, passwordKey, 'apiUrl']).then((config) => {
    const email = config[emailKey];
    const password = config[passwordKey];
    const apiUrl = config.apiUrl;
    if (typeof email !== 'string' || typeof password !== 'string' || typeof apiUrl !== 'string') {
      throw new Error(`Missing Cypress credentials or apiUrl for role "${role}"`);
    }

    return cy.request('POST', `${apiUrl}/auth/login`, { email, senha: password }).then((res) => {
      return cy.visit('/', {
        onBeforeLoad(win) {
          win.sessionStorage.setItem('nh_token', res.body.token);
        },
      });
    });
  }).then(() => undefined);
});

/** Login direto pelo formulário da UI. */
Cypress.Commands.add('loginWithCredentials', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('input[type="email"]').type(email);
  cy.get('input[type="password"]').type(password);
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
