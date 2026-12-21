# Expediente Digital

Plataforma web de consulta y gestión de expedientes judiciales: búsqueda avanzada, ficha del
expediente con línea de tiempo de actuaciones, partes procesales, visor de documentos PDF,
cartera personal, reportes exportables y un asistente (JusticiaBot) que resume el proceso.

Monorepo con **NestJS** (DDD + CQRS ligero sobre PostgreSQL/Prisma) y **Next.js 16** (App Router,
React 19, Tailwind CSS v4). El frontend funciona solo, con datos simulados, o conectado a la API real.

> Todos los nombres, documentos de identidad, órganos jurisdiccionales y expedientes que aparecen
> en el código y en las capturas son **ficticios**.

![Consulta de expedientes](docs/capturas/01-dashboard.png)

## Capturas

| | |
|---|---|
| ![Búsqueda](docs/capturas/02-busqueda.png) Búsqueda por texto libre con filtros activos | ![Detalle](docs/capturas/03-expediente-detalle.png) Ficha del expediente y etapa procesal |
| ![Partes](docs/capturas/04-partes-procesales.png) Partes procesales e interoperabilidad (simulada) | ![JusticiaBot](docs/capturas/05-justiciabot.png) JusticiaBot respondiendo sobre el expediente |
| ![Visor](docs/capturas/06-visor-documento.png) Visor de anexos PDF generados en el servidor | ![Mis expedientes](docs/capturas/07-mis-expedientes.png) Cartera personal con prioridades y notas |
| ![Reportes](docs/capturas/08-reportes.png) Reportes por periodo, exportables a CSV y PDF | ![Configuración](docs/capturas/09-configuracion.png) Perfil, notificaciones y preferencias |
| ![Paleta](docs/capturas/10-paleta-comandos.png) Paleta de comandos (`Ctrl K`) | ![Modo oscuro](docs/capturas/11-modo-oscuro.png) Modo oscuro |

<p align="center"><img src="docs/capturas/12-movil.png" alt="Vista móvil" width="260"></p>

## Funcionalidades

- **Consulta de expedientes** (`/`): campo inteligente que distingue un número de expediente de
  texto libre; filtros por DNI/RUC (validado en vivo), año, especialidad, estado y juzgado; chips de
  filtros activos; orden (recientes, antiguos, último movimiento, número); vista lista/grilla;
  paginación; búsqueda sincronizada con la URL (compartible) y atajo `/`.
- **Ficha del expediente** (`/expedientes/[codigo]`): cabecera con número copiable y anatomía del
  código, etapa procesal, indicadores (días de proceso, actuaciones, documentos, próxima diligencia)
  y pestañas de **Actuaciones** (línea de tiempo con filtros, búsqueda, agrupación por mes e hitos),
  **Partes procesales** y **Anexos**.
- **Visor de documentos**: los anexos se abren en un visor PDF integrado, se descargan o se resumen.
- **JusticiaBot**: asistente en panel lateral y en pestaña, con respuestas en streaming, preguntas
  rápidas, resumen de actuaciones y análisis de un documento adjunto (simulado).
- **Interoperabilidad RENIEC/SUNAT** (simulada y rotulada como tal): ficha de identidad de las partes
  y ficha de la sede judicial.
- **Mis expedientes** (`/mis-expedientes`): cartera del usuario con rol, prioridad, notas y favoritos.
- **Reportes** (`/reportes`): totales por estado, juzgado y especialidad, ingresos por mes y tiempos
  de resolución del periodo; exportación a **CSV** (compatible con Excel) y **PDF**.
- **Configuración** (`/configuracion`): perfil con foto y firma, canales de notificación,
  tema claro/oscuro/sistema y vista de inicio.
- **Layout**: sidebar colapsable con accesos por estado y expedientes vistos recientemente,
  notificaciones procesales (audiencias próximas, observaciones, resoluciones), menú de perfil,
  paleta de comandos `Ctrl K` y diseño responsive.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | NestJS 11, `@nestjs/cqrs`, Prisma 7 (adaptador `@prisma/adapter-pg`), PostgreSQL 17, class-validator |
| Frontend | Next.js 16.5 (App Router), React 19, Tailwind CSS v4, Framer Motion, lucide-react, pdf-lib |
| Infraestructura | Docker Compose (PostgreSQL), npm workspaces |

## Inicio rápido

Requisitos: **Node.js 20.19+, 22.12+ o 24+** (exigido por Prisma 7) y **Docker** para PostgreSQL.

```bash
npm install

# Solo frontend (modo demostración con datos simulados en memoria)
npm run dev:web                     # http://localhost:3000
```

### Con backend y base de datos

```bash
cp apps/api/.env.example apps/api/.env
npm run db:up                       # PostgreSQL 17 en Docker
npm run db:migrate                  # crea las tablas (prisma migrate dev)
npm run db:seed                     # expedientes de ejemplo
npm run dev:api                     # http://localhost:4000/api/v1/expedientes

# Conectar el frontend a la API real
echo NEXT_PUBLIC_API_URL=http://localhost:4000 > apps/web/.env.local
npm run dev:web
```

- Prisma 7 lee la URL de la base de datos desde `apps/api/prisma.config.ts`, que carga `apps/api/.env`.
  Si el puerto 5432 ya está ocupado, cambia el puerto en `docker-compose.yml` y en `DATABASE_URL`.
- Índices de texto libre: `apps/api/prisma/sql/001_busqueda_trigram.sql` no se aplica solo.
  Créalo como migración manual (`npx prisma migrate dev --create-only` y pega su contenido).
- Anexos: la API sirve los binarios desde `ANEXOS_DIR` (por defecto `apps/api/storage/anexos`,
  ignorado por git). El seed no crea anexos; en modo demostración los PDF se generan al vuelo en
  `apps/web/src/app/api/documentos/[anexoId]/route.ts`.

### Scripts

| Script (raíz) | Acción |
|---|---|
| `npm run dev:web` / `npm run dev:api` | Desarrollo del frontend / de la API |
| `npm run build` | Compila API y frontend |
| `npm run db:up` · `db:migrate` · `db:seed` | Base de datos en Docker, migraciones y datos de ejemplo |
| `npm run typecheck -w @expediente/api` (o `@expediente/web`) | Verificación de tipos |

## Estructura

```
apps/
├─ api/                                  NestJS · monolito modular DDD + CQRS ligero
│  ├─ prisma.config.ts                   Configuración del CLI de Prisma 7 (URL, migraciones, seed)
│  ├─ prisma/
│  │  ├─ schema.prisma                   Expedientes, Actuaciones, PartesProcesales, Anexos, HistorialIA, Outbox
│  │  ├─ sql/001_busqueda_trigram.sql    Índices pg_trgm para texto libre
│  │  └─ seed.ts
│  └─ src/
│     ├─ shared/                         AggregateRoot, errores de dominio, paginación, Prisma, filtro HTTP
│     └─ modules/expedientes/
│        ├─ domain/                      Agregado, entidades, value objects, eventos, puerto Repository
│        ├─ application/
│        │  ├─ commands/                 CrearExpediente (lado escritura)
│        │  ├─ queries/                  Buscar, Obtener, Estadísticas, Reporte, ArchivoAnexo (lado lectura)
│        │  ├─ events/                   Handlers de eventos de dominio
│        │  └─ ports/                    Puerto de lectura + read models, puerto DocumentStorage
│        ├─ infrastructure/
│        │  ├─ persistence/
│        │  │  ├─ prisma-expediente.repository.ts         Escritura + outbox (transacción)
│        │  │  ├─ prisma-expediente-query.repository.ts   Proyecciones de lectura y reportes
│        │  │  └─ search/                Strategy por filtro + WhereBuilder (Composite)
│        │  └─ storage/local-disk.storage.ts               Adaptador de archivos (S3/MinIO en producción)
│        └─ presentation/                Controllers REST (expedientes, anexos) + DTOs validados
└─ web/                                  Next.js App Router · Tailwind v4 · Framer Motion
   └─ src/
      ├─ app/                            / · /expedientes/[codigo] (+ loading, not-found) · /mis-expedientes
      │                                  /reportes · /configuracion · /api/documentos/[anexoId] (PDF demo)
      ├─ components/
      │  ├─ dashboard/                   Buscador avanzado, franja de estados, resultados, skeletons
      │  ├─ expediente/                  Vista, Timeline, Partes, Anexos, Visor PDF, Interoperabilidad, JusticiaBot
      │  ├─ modulos/                     Mis expedientes, Reportes, Configuración
      │  ├─ layout/                      AppShell (sidebar + cabecera), paleta de comandos, menús, MotionConfig
      │  └─ ui/                          EstadoBadge, EtapaMeter, CodigoAnatomia, PageHero, Switch, Avatar, Skeleton
      ├─ hooks/                          useAsyncResource, useDebouncedValue, useJusticiaBot, useMisExpedientes, useRecientes
      └─ lib/                            api (real/mock), tipos, constantes, recetas de UI, mock-repository,
                                         motor del bot, interop, notificaciones, preferencias, exportación,
                                         server/documento-pdf
docs/
├─ ARQUITECTURA.md                       Propuestas de arquitectura, evaluación y decisión
├─ DISENO.md                             Sistema de diseño (tokens y clases Tailwind)
└─ capturas/                             Imágenes del README
```

## API

Prefijo `/api/v1`. Los errores de dominio se traducen a 404 (no existe), 409 (conflicto) y 422
(regla de negocio violada); los DTOs inválidos devuelven 400.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/expedientes?codigo&documento&anio&especialidad&estado&organo&q&orden&page&pageSize` | Búsqueda paginada (`orden`: `recientes`, `antiguos`, `movimiento`, `codigo`; `pageSize` ≤ 50) |
| GET | `/expedientes/estadisticas` | Totales por estado y lista de juzgados |
| GET | `/expedientes/reportes?desde=AAAA-MM-DD&hasta=AAAA-MM-DD` | Reporte analítico del periodo (máx. 5 años) |
| GET | `/expedientes/:codigo` | Detalle con actuaciones, partes y anexos |
| POST | `/expedientes` | Registro (valida invariantes; 409 si el código existe, 422 si viola reglas) |
| GET | `/anexos/:id/contenido[?descarga=1]` | Binario del anexo en línea o como adjunto |

## Arquitectura y diseño

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): tres propuestas (monolito modular, microservicios,
  serverless), evaluación ponderada y justificación del monolito modular con DDD + CQRS ligero.
- [`docs/DISENO.md`](docs/DISENO.md): sistema de diseño con tokens y clases Tailwind.

Patrones en el backend: Aggregate Root y Value Objects (código de expediente, DNI/RUC con dígito
verificador), Repository (puerto + adaptador Prisma), CQRS (CommandBus/QueryBus con read models),
Strategy + Composite para los filtros de búsqueda, Transactional Outbox y mapeo de excepciones de
dominio a HTTP.

## Alcance y limitaciones

- **Simulado en el frontend**: interoperabilidad RENIEC/SUNAT (`lib/interop.ts`), JusticiaBot
  (`lib/justicia-bot.ts`, sin LLM real) y notificaciones (con la API real se devuelve una lista vacía).
  La tabla `historial_ia` está modelada para registrar las conversaciones cuando el bot sea real.
- **Persistencia local**: Mis expedientes, perfil y preferencias se guardan en `localStorage`.
- **Sin autenticación**: el perfil es de demostración.
- **API**: solo registro de expedientes en el lado escritura; aún no hay comandos para registrar
  actuaciones ni subir anexos.
- **Pruebas**: el proyecto aún no incluye pruebas automatizadas.
