import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Testes de unidade das regras puras (lib/**). Não tocam banco nem rede.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ['lib/**/*.test.ts'],
    environment: 'node',
  },
});
