// cypress/support/e2e.ts
// Importado automaticamente antes de cada spec

import './commands';

// Silencia erros de ResizeObserver (comum com Leaflet/mapa no Cypress)
Cypress.on('uncaught:exception', (err) => {
  if (err.message.includes('ResizeObserver loop limit exceeded')) return false;
  if (err.message.includes('ResizeObserver loop completed')) return false;
  return true;
});

// Limpa sessionStorage antes de cada teste para garantir isolamento
beforeEach(() => {
  cy.window().then((win) => win.sessionStorage.clear());
});
