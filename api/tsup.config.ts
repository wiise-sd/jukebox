import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts', 'src/db/migrate.ts', 'src/db/seed.ts'],
  format: ['esm'],
  target: 'node22',
  outDir: 'dist',
  clean: true,
  // shared é distribuído em TypeScript: precisa ir dentro do bundle
  noExternal: ['@pula-essa/shared'],
});
