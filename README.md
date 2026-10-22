# Expediente Digital

Plataforma de consulta y gestión de expedientes judiciales.
Arquitectura, evaluación y sistema de diseño: [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Inicio rápido

```bash
npm install

# Solo frontend (usa datos simulados en memoria)
npm run dev:web                     # http://localhost:3000

# Backend con PostgreSQL
cp apps/api/.env.example apps/api/.env
npm run db:up                       # PostgreSQL en Docker
npm run db:migrate                  # crea las tablas
npm run db:seed
npm run dev:api                     # http://localhost:4000/api/v1/expedientes

# Conectar el frontend a la API real
echo NEXT_PUBLIC_API_URL=http://localhost:4000 > apps/web/.env.local
```

## Estructura

```
apps/
├─ api/                                  NestJS · monolito modular DDD + CQRS
│  ├─ prisma/
│  │  ├─ schema.prisma                   Expedientes, Actuaciones, PartesProcesales, Anexos, HistorialIA, Outbox
│  │  ├─ sql/001_busqueda_trigram.sql    Índices pg_trgm para texto libre
│  │  └─ seed.ts
│  └─ src/
│     ├─ shared/                         AggregateRoot, errores de dominio, Prisma, filtro HTTP
│     └─ modules/expedientes/
│        ├─ domain/                      Agregado, entidades, value objects, eventos, puerto Repository
│        ├─ application/
│        │  ├─ commands/                 CrearExpediente (lado escritura)
│        │  ├─ queries/                  Buscar, Obtener, Estadísticas (lado lectura)
│        │  ├─ events/                   Handlers de eventos de dominio
│        │  └─ ports/                    Puerto de lectura + read models
│        ├─ infrastructure/persistence/
│        │  ├─ prisma-expediente.repository.ts         Escritura + outbox (transacción)
│        │  ├─ prisma-expediente-query.repository.ts   Proyecciones de lectura
│        │  └─ search/                   Strategy por filtro + WhereBuilder (Composite)
│        └─ presentation/                Controller REST + DTOs validados
└─ web/                                  Next.js App Router · Tailwind v4 · Framer Motion
   └─ src/
      ├─ app/                            / (dashboard) · /expedientes/[codigo] (+ loading, not-found)
      ├─ components/
      │  ├─ dashboard/                   Buscador avanzado, franja de estados, resultados, skeletons
      │  ├─ expediente/                  Vista, Timeline, Partes, Anexos, Interoperabilidad, JusticiaBot
      │  ├─ layout/                      Cabecera, MotionConfig
      │  └─ ui/                          CodigoAnatomia, EstadoBadge, EtapaMeter, Skeleton
      ├─ hooks/                          useAsyncResource (abortable), useDebouncedValue, useJusticiaBot
      └─ lib/                            api (real/mock), tipos, constantes, mock-repository, motor del bot
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/v1/expedientes?codigo&documento&anio&especialidad&estado&q&page&pageSize` | Búsqueda paginada |
| GET | `/api/v1/expedientes/estadisticas` | Totales por estado |
| GET | `/api/v1/expedientes/:codigo` | Detalle con actuaciones, partes y anexos |
| POST | `/api/v1/expedientes` | Registro (valida invariantes; 409 si el código existe, 422 si viola reglas) |

## Notas

- La interoperabilidad (RENIEC/SUNAT) y JusticiaBot están **simulados** en el frontend
  (`lib/interop.ts`, `lib/justicia-bot.ts`). En producción se implementan como módulos del
  backend detrás de adaptadores; las conversaciones del bot se registran en `historial_ia`.
- Todos los nombres, documentos y órganos de los datos de ejemplo son ficticios.
