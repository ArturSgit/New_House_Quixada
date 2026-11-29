import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 8000,
    env: {
      apiUrl: 'http://localhost:3002/api',
      // Credenciais de teste — nunca use dados reais aqui
      studentEmail: 'estudante.teste@ufc.br',
      studentPassword: 'Teste1234',
      ownerEmail: 'proprietario.teste@email.com',
      ownerPassword: 'Teste1234',
      adminEmail: 'admin@newhouse.com',
      adminPassword: 'Admin1234',
    },
    setupNodeEvents(on, config) {
      return config;
    },
  },
});
