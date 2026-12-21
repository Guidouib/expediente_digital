# Expediente Digital: Arquitectura y Diseño

> Plataforma de gestión y consulta de expedientes digitales (judiciales/administrativos).
> Este documento cubre la **Fase 1** (arquitectura backend) y la **Fase 2** (sistema de diseño UI/UX).
> La **Fase 3** (código) vive en `apps/api` y `apps/web`.

---

## FASE 1: Propuestas de arquitectura backend

### Contexto y drivers de calidad

| Driver | Por qué importa en este dominio |
|---|---|
| **Lectura >> escritura** | Un expediente se consulta cientos de veces por cada actuación que se registra (partes, abogados, público). Relación estimada 50:1. |
| **Consistencia fuerte en escritura** | Una actuación, sus anexos y el cambio de etapa deben persistirse de forma atómica: hay plazos legales en juego. |
| **Auditoría / trazabilidad** | Toda mutación debe dejar rastro (quién, cuándo, qué). |
| **Integraciones externas** | RENIEC, SUNAT, casillas electrónicas y un proveedor LLM: lentos, con límites de cuota y fallos parciales. |
| **Equipo reducido** | Institución pública: típicamente 2 a 6 desarrolladores y presupuesto de infraestructura acotado. |

---

### Propuesta A: Monolito modular con DDD + CQRS ligero

```
                    ┌────────────────────────── NestJS (1 proceso, N réplicas) ──────────────────────────┐
  Next.js  ──HTTP──▶│  Expedientes   │  Partes/Identidad  │  Documentos   │  JusticiaBot (IA)            │
  (BFF/SSR)         │  ─ domain      │  ─ domain          │  ─ domain     │  ─ application               │
                    │  ─ application │  ─ application     │  ─ app        │  ─ infra (LLM adapter)       │
                    │  ─ infra       │  ─ infra (RENIEC)  │  ─ infra (S3) │                              │
                    │        └────── EventBus in-process + Transactional Outbox ──────┘                  │
                    └───────────────┬────────────────────────────┬───────────────────────────────────────┘
                                    │                            │
                              PostgreSQL (schemas por módulo)    Redis (caché de lecturas, rate limit)
```

- **Patrones:** Aggregate Root + Value Objects (DDD táctico), **Repository** (puerto en dominio, adaptador Prisma en infra), **CQRS ligero** (CommandBus/QueryBus, modelos de lectura separados que no hidratan agregados), **Strategy** (filtros de búsqueda componibles), **Transactional Outbox** (eventos persistidos en la misma transacción), **Adapter/Anti-Corruption Layer** para RENIEC/SUNAT/LLM.
- **Regla de oro:** los módulos solo se comunican mediante su API pública (`application`) o eventos de dominio. Nada de importar el repositorio de otro módulo. Así cualquier módulo puede extraerse a un servicio más adelante.

### Propuesta B: Microservicios orientados a eventos

```
  Next.js ─▶ API Gateway (Kong/Envoy) ─┬─▶ svc-expedientes  ── Postgres A
                                       ├─▶ svc-partes       ── Postgres B ── RENIEC/SUNAT
                                       ├─▶ svc-documentos   ── S3 + Postgres C
                                       ├─▶ svc-busqueda     ── OpenSearch (proyección)
                                       └─▶ svc-ia           ── Postgres D + LLM
                         ▲          ▲
                         └── Kafka / RabbitMQ (eventos de dominio, Sagas coreografiadas) ──┘
```

- **Patrones:** Database-per-service, Event Sourcing opcional en `svc-expedientes`, **CQRS completo** con proyección a OpenSearch, Saga (coreografía), Circuit Breaker, API Gateway, Service Mesh.
- Escalado independiente por servicio y aislamiento de fallos (si cae el servicio de IA, la consulta sigue viva).

### Propuesta C: Serverless + BFF

```
  Next.js (Vercel/Amplify) ── Route Handlers (BFF) ─▶ API Gateway ─▶ Lambdas por caso de uso
                                                                    ├─ buscarExpedientes
                                                                    ├─ crearExpediente
                                                                    └─ resumirConIA (Step Functions)
                                                     Aurora Serverless v2 / DynamoDB · S3 · EventBridge
```

- **Patrones:** BFF, función por caso de uso (Command/Query handlers como funciones), Repository compartido en una *layer*, orquestación con Step Functions, EventBridge para eventos.
- Coste cero en reposo y escalado automático por petición.

---

### Evaluación comparativa

Escala de 1 (peor) a 5 (mejor). Pesos definidos según los drivers de arriba.

| Criterio | Peso | A · Monolito modular | B · Microservicios | C · Serverless/BFF |
|---|:---:|:---:|:---:|:---:|
| Mantenibilidad | 25 % | **5** · un repo, un lenguaje, refactors seguros con TypeScript | 3 · contratos entre servicios, versionado de eventos | 3 · lógica dispersa en funciones y configuración IaC |
| Facilidad de despliegue | 20 % | **5** · 1 contenedor + Postgres; on-premise o cloud | 2 · K8s, broker, observabilidad distribuida | 4 · sencillo en cloud, **inviable on-premise** |
| Costos (infra + equipo) | 20 % | **5** · ~2 VMs o un cluster pequeño | 2 · broker, N bases de datos, SRE dedicado | 4 · barato con poco tráfico, impredecible con picos |
| Complejidad operativa | 15 % | **5** · transacciones ACID locales, debugging trivial | 1 · consistencia eventual, Sagas, tracing distribuido | 3 · cold starts, límites de conexiones a Postgres |
| Escalabilidad | 20 % | 4 · réplicas horizontales stateless + réplicas de lectura + caché | **5** · por servicio | **5** · automática |
| **Total ponderado** | | **4.80** | **2.75** | **3.85** |

### Decisión: **Propuesta A, monolito modular con DDD + CQRS ligero** ✅

**Justificación**

1. **Se ajusta al perfil de carga.** El cuello de botella es la lectura. Con CQRS ligero, las consultas usan *read models* con `select` mínimos e índices dedicados (sin hidratar agregados), cacheables en Redis y servidas desde réplicas de lectura de Postgres. Eso cubre con holgura decenas de miles de consultas diarias sin microservicios.
2. **Consistencia donde importa.** Crear un expediente con sus partes, su actuación inicial y el evento de outbox ocurre en **una sola transacción ACID**. En B esto requeriría una Saga con compensaciones.
3. **Despliegue soberano.** Muchas entidades públicas exigen alojar los datos on-premise o en nube nacional. A se despliega con `docker compose`; C queda atado a un proveedor.
4. **Coste humano.** Un equipo pequeño mantiene un único codebase con fronteras claras. B exige madurez DevOps que rara vez existe en este contexto.
5. **Camino de evolución sin reescritura.** Los módulos están aislados (puertos y adaptadores + eventos vía outbox). Si el módulo **JusticiaBot** necesita escalar distinto (latencia LLM, GPUs, cuotas), se extrae como servicio consumiendo los mismos eventos del outbox: patrón *Strangler Fig*. La búsqueda puede migrar a OpenSearch alimentada por el outbox sin tocar el dominio.

**Riesgos y mitigaciones**

| Riesgo | Mitigación |
|---|---|
| Erosión de fronteras entre módulos | Regla de lint `import/no-restricted-paths` por módulo; pruebas de arquitectura (dependency-cruiser). |
| Un fallo del proveedor LLM degrada el proceso | Timeout + circuit breaker en el adaptador IA; respuestas encoladas; el resto del sistema no depende de IA. |
| Búsqueda de texto libre lenta a gran escala | Índices `pg_trgm` GIN (ver migración); cuando sea necesario, proyección a OpenSearch vía outbox. |

---

### Patrones aplicados en el código (`apps/api`)

| Patrón | Dónde | Propósito |
|---|---|---|
| Aggregate Root | `modules/expedientes/domain/expediente.aggregate.ts` | Invariantes: partes activa/pasiva, sin duplicados, fecha válida, actuación inicial. |
| Value Object | `domain/value-objects/*` | `CodigoExpediente` (formato oficial y año) y `DocumentoIdentidad` (DNI/RUC con dígito verificador). |
| Repository (puerto + adaptador) | `domain/expediente.repository.ts` ↔ `infrastructure/persistence/prisma-expediente.repository.ts` | El dominio no conoce Prisma. |
| CQRS | `application/commands/*`, `application/queries/*` | Escritura por agregado; lectura con proyecciones planas. |
| Strategy + Composite | `infrastructure/persistence/search/*` | Cada filtro es una estrategia. Añadir uno nuevo no modifica las existentes (Open/Closed). |
| Transactional Outbox | `OutboxEvent` + `insertar()` | Eventos fiables para integraciones futuras. |
| Puerto + adaptador de almacenamiento | `application/ports/document-storage.port.ts` ↔ `infrastructure/storage/local-disk.storage.ts` | Binarios de anexos fuera de Postgres; disco local en desarrollo, S3/MinIO en producción. Protege contra *path traversal*. |
| Read model analítico | `PrismaExpedienteQueryRepository.reporte()` | Reportes por periodo con `groupBy` y SQL agregado, sin hidratar agregados. |
| Exception mapping | `shared/http/domain-exception.filter.ts` | Errores de dominio → 404/409/422 sin acoplar el dominio a HTTP. |

---

## FASE 2: Sistema de diseño UI/UX

La guía completa, con tokens y clases exactas, está en [`DISENO.md`](DISENO.md). Las recetas de
clases viven en `apps/web/src/lib/ui.ts` y los tokens en `apps/web/src/app/globals.css`.

### Principios

1. **Confianza institucional antes que ornamento.** Primario verde esmeralda institucional (escala
   `sello`), neutros `slate`, tarjetas blancas con borde fino. Los degradados se reservan para los
   banners de página y la cabecera del expediente.
2. **El código del expediente es el protagonista.** Siempre en monoespaciada, copiable con un clic,
   con una "anatomía" que explica cada segmento.
3. **El estado se entiende de un vistazo.** Cada estado combina color, icono y texto, de modo que no
   depende solo del color (WCAG 1.4.1).
4. **La IA se distingue del contenido oficial.** JusticiaBot usa violeta/índigo y siempre se rotula
   como asistente; la interoperabilidad simulada se rotula como **datos simulados**.
5. **Carga percibida mínima.** Skeletons con la forma del contenido, transiciones cortas y
   `prefers-reduced-motion` respetado.

### Tokens

| Token | Valor | Uso |
|---|---|---|
| `sello-700` | `#047857` | Acciones primarias |
| `sello-950` | `#062c26` | Sidebar, inicio de los degradados de banner |
| `slate-50…900` | Tailwind | Superficies, texto, bordes (fondo de app `slate-100`) |
| Estado **En trámite** | `emerald-100` / `emerald-900` | Proceso activo |
| Estado **Observado** | `amber-100` / `amber-900` | Requiere subsanación |
| Estado **Concluido** | `blue-100` / `blue-900` | Resuelto en sentencia |
| Estado **Archivado** | `red-100` / `red-900` | Cerrado sin trámite |
| IA | `violet-600`, `indigo-*` | Solo JusticiaBot y acciones «Resumir» |
| Radio | `rounded-xl` tarjetas, `rounded-lg` controles | |
| Tipografía | IBM Plex Sans Condensed (títulos) · Public Sans (texto) · IBM Plex Mono (códigos) | |

### Componentes clave

| Componente | Archivo | Comportamiento |
|---|---|---|
| Buscador avanzado | `components/dashboard/advanced-search.tsx` | Campo inteligente que detecta si escribes un código o texto libre. Panel de filtros animado (DNI/RUC validado en vivo, año, especialidad, estado, juzgado), chips de filtros activos, atajo `/`, sincronizado con la URL (búsquedas compartibles). |
| Resultados | `results-list.tsx`, `results-skeleton.tsx` | Tabla/grilla con orden, mini-barra de etapa procesal, menú de acciones, estados vacío y error con reintento, paginación numerada. |
| Vista del expediente | `components/expediente/expediente-view.tsx` | Cabecera con código copiable, ficha técnica, etapa procesal, 4 indicadores y pestañas con indicador animado (`layoutId`). |
| Timeline interactiva | `components/expediente/timeline.tsx` | Filtros por tipo, orden, solo hitos, búsqueda interna, agrupación por mes, items expandibles y marcador de actuaciones programadas. |
| Visor de documentos | `components/expediente/documento-visor.tsx` | Modal con el PDF del anexo, descarga, apertura en otra pestaña y «Resumir». |
| Interoperabilidad | `components/expediente/interop-panel.tsx` | Ficha de identidad (DNI/RUC) y ficha de sede judicial con pasos de conexión simulados. |
| JusticiaBot | `components/expediente/justicia-bot.tsx` | Drawer lateral y vista embebida en pestaña que comparten la conversación. Prompts rápidos, adjuntar documento y respuesta en streaming. |
| Paleta de comandos | `components/layout/command-palette.tsx` | `Ctrl/⌘ K`: salto a un expediente por número, materia o parte, con navegación por teclado. |
| Módulos | `components/modulos/*` | Mis expedientes, Reportes (exportación CSV/PDF) y Configuración (tema claro/oscuro/sistema). |

### Accesibilidad

- Contraste AA en los pares texto/fondo, incluidos los badges.
- Pestañas con `role="tablist"`, items de la timeline con `aria-expanded`, visor y drawer de JusticiaBot como diálogos (`role="dialog"`) con cierre con `Esc`.
- Anillos de foco visibles (`:focus-visible` con `outline-sello-600`).
- `MotionConfig reducedMotion="user"` a nivel global.
