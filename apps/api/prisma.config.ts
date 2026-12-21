import { defineConfig } from 'prisma/config';

// Prisma 7 ya no carga .env por su cuenta. Sin archivo, se usan las variables del entorno.
try {
  process.loadEnvFile();
} catch {
  /* sin archivo .env */
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Opcional: `prisma generate` no necesita conexión; migrate y db push sí.
  datasource: { url: process.env.DATABASE_URL },
});
