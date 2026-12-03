# Plataforma de ventas multi-tienda (SaaS)

[![CI](https://github.com/giticex/Proyecto-herramientas-de-desarrollo/actions/workflows/ci.yml/badge.svg)](https://github.com/giticex/Proyecto-herramientas-de-desarrollo/actions/workflows/ci.yml)

Proyecto grupal del curso **Herramientas de Desarrollo** (Universidad Tecnológica del Perú). Es una plataforma SaaS multi-tienda donde cualquier negocio puede solicitar su tienda, gestionar catálogo y ventas, emitir comprobantes (boletas/facturas) con PDF, XML UBL 2.1 y QR, y operar con roles diferenciados (ADMIN, CLIENTE, SOLICITANTE, SUPER_ADMIN). Incluye demo pública sin datos reales.

## Funcionalidades principales

1. **Registro de negocios:** solicitud de tienda con estado, respuesta del solicitante y aprobación por el maestro.
2. **Multi-tienda:** cada tienda tiene catálogo, clientes, ventas y numeración de comprobantes aislados.
3. **Roles:** `ADMIN`, `CLIENTE`, `SOLICITANTE`, `SUPER_ADMIN`.
4. **Catálogo:** productos por tienda con SKU, filtros por marca/precio y control de stock.
5. **Compra:** carrito, checkout, medios de pago y confirmación.
6. **Facturación:** boletas y facturas con PDF, XML UBL 2.1 y QR; emisor configurable por tienda.
7. **Dashboard:** resumen de ventas y alertas de stock.
8. **Demo pública:** `/demo` con estado temporal, sin ventas ni comprobantes reales.
9. **Reportes PDF** con iText.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Java 17, Spring Boot 3.5.3, Maven Wrapper |
| Seguridad | Spring Security, token Bearer |
| Base de datos | MySQL 8, esquema SQL + migraciones |
| PDF/XML | iText 5.5.13.4, UBL 2.1 |
| Frontend | React 19, Vite 8, React Router 7, Zustand, Recharts, Lucide |
| Servidor estático | nginx 1.27 (contenedor) |
| Contenedores | Docker y Docker Compose (MySQL, backend, frontend) |
| CI/CD | GitHub Actions |
| Despliegue | Azure App Service (backend) y Azure Storage static website (frontend) |
| Gestión | Jira (SCRUM) y GitHub Issues |

## Estructura del repositorio

```text
.github/            Workflows de CI/CD, plantillas de issues y PR
database/           Esquema inicial (script_mysql.sql) y migraciones
docs/               Guías de facturación por tienda y solicitudes
frontend-react/     SPA React + Vite (única versión del frontend)
spring-backend/     API REST en Spring Boot
laboratorios/       Informes de los laboratorios del curso
presentacion/       Diapositivas (Marp) y guion de exposición
test/TDD/           Pruebas TDD iniciales (material legado)
docker-compose.yml  MySQL, backend (x2 réplicas) y frontend en contenedores
```

- El material de exposición está en [presentacion/](presentacion/diapositivas.md) (diapositivas) y
  [guion-exposicion.md](presentacion/guion-exposicion.md) (guion con tiempos y reparto).

- **Eliminar** cualquier mención a `frontend/` (carpeta eliminada en commit `21feb4e`).
- `database/` contiene el esquema y migraciones acumuladas.

## Requisitos previos

- **Con Docker:** Docker Desktop con Compose v2.
- **Sin Docker:** JDK 17, Node.js 22, MySQL 8.
- Enlaces oficiales de descarga: [Docker](https://www.docker.com/products/docker-desktop/), [JDK 17](https://adoptium.net/temurin/releases/?version=17), [Node.js 22](https://nodejs.org/en/download/), [MySQL 8](https://dev.mysql.com/downloads/mysql/).

## Arquitectura de contenedores

```
Navegador ──▶ frontend (nginx :5173) ──/api,/auth,...──▶ backend (réplicas :8080) ──▶ db (MySQL 8)
                     │                                        │
                 estáticos React                        red app-net (bridge)
```

| Servicio | Rol | Red | Persistencia |
|---|---|---|---|
| `db` | MySQL 8 con el esquema inicial | `app-net` | volumen `mysql_data` |
| `backend` | Spring Boot (multi-stage Maven → JRE, usuario no-root) | `app-net` | — |
| `frontend` | nginx: sirve la SPA y hace de reverse proxy al backend | `app-net` | — |

- Un solo punto de entrada público (`FRONTEND_PORT`, por defecto `5173`). El backend **no** se publica: nginx resuelve `backend:8080` y reparte la carga entre las réplicas.
- `backend` declara `deploy.replicas: 2`, por lo que el DNS de Docker balancea round-robin entre dos instancias.
- Los tres servicios tienen `healthcheck`; `depends_on` usa `condition: service_healthy`.
- Todos los contenedores usan `restart: unless-stopped`.

## Puesta en marcha con Docker

```bash
# 1. Copiar el archivo de ejemplo de variables de entorno
cp .env.example .env   # Linux/macOS
# copy .env.example .env   # Windows

# 2. Construir y levantar en segundo plano
docker compose up --build -d

# 3. Escalar horizontalmente el backend (2 réplicas)
docker compose up -d --scale backend=2

# 4. Estado y salud de los contenedores
docker compose ps

# 5. Detener (añade -v para borrar también el volumen de MySQL)
docker compose down
```

| Servicio | URL / puerto | Notas |
|---|---|---|
| Frontend | http://localhost:5173 | nginx sirviendo el build + proxy de la API |
| Frontend Health | http://localhost:5173/healthz | Healthcheck (nginx) |
| API vía proxy | http://localhost:5173/api/... | nginx → `backend:8080` |
| Backend Health | http://localhost:5173/actuator/health | a través del proxy |
| MySQL | `localhost:3307` | usuario `root`, contraseña `DB_PASSWORD` (por defecto `root`) |

**Credenciales de prueba (datos seed de `database/script_mysql.sql`):**

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador de tienda | `admin` | `123456` |
| Administrador de tienda | `luisg` | `123456` |
| Cliente (comprador) | `luis@gmail.com` | `123456` |

**Advertencias obligatorias:**

- El esquema se carga **solo la primera vez** que se crea el volumen; si ya existe, hay que aplicar migraciones a mano.
- `script_mysql.sql` hace `DROP TABLE`: **no ejecutarlo sobre una base con datos**.
- Para reiniciar desde cero: `docker compose down -v` (borra datos).
- **Healthcheck del backend:** si `backend` no pasa a `healthy`, fuerza rebuild con `docker compose up --build -d` (una imagen antigua sin Actuator expuesto devuelve 401 en `/actuator/health`).

### Verificar estado de salud de los contenedores

```bash
docker compose ps          # muestra columna STATUS con healthy/unhealthy
curl -fsS http://localhost:5173/actuator/health
curl -fsS http://localhost:5173/healthz
```

## Puesta en marcha sin Docker

**Backend:**

```bash
cd spring-backend
./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run
```

- Requiere MySQL accesible con el esquema cargado (`ddl-auto=validate` falla si no existe).
- Variables: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.

**Frontend:**

```bash
cd frontend-react
npm ci
npm run dev
```

- `VITE_API_URL` por defecto `http://localhost:8080`.

## Pruebas y calidad

| Qué | Comando | Requisitos |
|---|---|---|
| Backend (suite completa) | `cd spring-backend && ./mvnw -B verify` | MySQL; base `proyecto_test` (se crea sola) |
| Backend apuntando al MySQL de Docker | `DB_PORT=3307 ./mvnw -B verify` | Contenedor `mysql` activo |
| Frontend lint | `cd frontend-react && npm run lint` | `npm ci` |
| Frontend build | `npm run build` | `npm ci` |
| Tests unitarios frontend | `node --test "test/*.test.js"` | `npm ci` |

**Notas:**

- Las pruebas de backend usan `application-test.properties`, recrean tablas (`ddl-auto=none` + scripts en `src/test/resources/db/`) y **nunca** deben apuntar a la base de desarrollo.
- `DB_TEST_NAME` permite cambiar el nombre de la base de pruebas.
- Los tests de `frontend-react/test/` usan `node:test` (Node 22+). El glob `test/*.test.js` evita el problema de directorio como módulo en Node 24.

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `DB_HOST` | `localhost` | Host de MySQL |
| `DB_PORT` | `3306` | Puerto de MySQL |
| `DB_NAME` | `proyecto` | Base de datos |
| `DB_USER` | `root` | Usuario |
| `DB_PASSWORD` | `root` | Contraseña (cambiar en producción) |
| `PORT` | `8080` | Puerto del backend (Azure lo inyecta) |
| `APP_TOKEN_SECRETO` | secreto de desarrollo | Firma de tokens |
| `APP_TOKEN_EXPIRACION_MINUTOS` | `120` | Vigencia del token |
| `APP_CORS_ORIGINS` | `http://localhost:5173,...` | Orígenes permitidos |
| `APP_MAESTRO_CORREO` | vacío | Correo del primer `SUPER_ADMIN` |
| `APP_MAESTRO_CLAVE` | vacío | Contraseña del maestro (mín. 12 caracteres) |
| `VITE_API_URL` | `http://localhost:8080` | URL que usa el navegador para la API |
| `DB_TEST_NAME` | `proyecto_test` | Base exclusiva de pruebas |

**Notas:**

- `APP_MAESTRO_*` solo se usan para aprovisionar la primera cuenta maestra; quitarlas después.
- `VITE_API_URL` se incrusta en el build: con nginx como proxy conviene dejarlo en `http://localhost:5173` (mismo origen, sin CORS).

## Integración y despliegue continuo

| Workflow | Se dispara en | Qué hace |
|---|---|---|
| `ci.yml` | push a `main`, `develop`, `SCRUM-*`; PR a `main`, `develop`, `release/*` | Backend `./mvnw -B verify` con MySQL 8; frontend `npm ci`, `npm run lint`, `node --test "test/*.test.js"`, `npm run build` |
| `deploy-backend.yml` | push a `develop`, `release/*` y `main` con cambios en `spring-backend/**`; manual | Pruebas → prepara JAR con nombre fijo y artefacto con SHA → Azure App Service |
| `deploy-frontend.yml` | push a `develop`, `release/*` y `main` con cambios en `frontend-react/**`; manual | Pruebas/lint/build → escribe `version.json` con SHA → Azure Storage `$web` con cache-control |

**Secretos y variables (solo nombres):**

- `AZURE_WEBAPP_NAME` (variable de repositorio): `app-proyecto-scr41ad`
- `AZURE_WEBAPP_PUBLISH_PROFILE` (secreto): XML del publish profile de App Service.
- `AZURE_STORAGE_CONNECTION_STRING` (secreto): connection string de `stproyscr41ad`.
- `VITE_API_URL` (variable de repositorio): `https://app-proyecto-scr41ad.azurewebsites.net` (debe empezar por `https://` y no terminar en `/`).

> ⚠️ **Cada merge a `develop` despliega automáticamente a producción** (backend en App Service y frontend en Storage static website). El PR a `develop` es la última barrera: CI debe estar verde y los secretos/variables deben existir. Ver [Despliegue en Azure](docs/despliegue-azure.md#despliegue-y-verificación-comandos) para la verificación E2E completa.

### Trazabilidad del despliegue

- **Backend:** el artefacto se sube como `backend-jar-<SHA>` (p.ej. `backend-jar-a1b2c3d`). En App Service se despliega `app.jar`.
- **Frontend:** el build incluye `dist/version.json` con `{ commit, ref, builtAt }`. El sitio público sirve este archivo en `/version.json` para verificar qué commit está corriendo.
- **Cache-control en Storage:**
  - `assets/*` → `public, max-age=31536000, immutable` (inmutables, 1 año).
  - `index.html`, `version.json` y resto → `no-cache` (siempre revalidar).

### Verificación end-to-end tras el merge a `develop`

```bash
API=https://app-proyecto-scr41ad.azurewebsites.net
WEB=https://stproyscr41ad.z47.web.core.windows.net
SHA=$(git rev-parse origin/develop)

# 1. Frontend sirve index.html
curl -s -o /dev/null -w "%{http_code}\n" "$WEB/"                  # 200

# 2. version.json coincide con el SHA del merge (trazabilidad real)
curl -s "$WEB/version.json"                                       # { "commit": "<SHA>", ... }

# 3. Backend health y conexión BD
curl -s -o /dev/null -w "%{http_code}\n" "$API/actuator/health"  # 200
curl -s -o /dev/null -w "%{http_code}\n" "$API/roles"             # 200 (datos MySQL)

# 4. Endpoint público de solicitudes: 400 (validación), NO 401
curl -s -o /dev/null -w "%{http_code}\n" -X POST "$API/api/solicitudes" \
  -H "Content-Type: application/json" -d '{}'                     # 400

# 5. Endpoint maestro (bandeja SUPER_ADMIN): 401 sin token
curl -s -o /dev/null -w "%{http_code}\n" "$API/api/solicitudes/maestro"  # 401

# 6. CORS preflight desde el origen del frontend
curl -s -i -X OPTIONS "$API/api/auth/login" \
  -H "Origin: $WEB" -H "Access-Control-Request-Method: POST" | head -1  # 200
```

**Criterios de éxito:**
- Todos los códigos HTTP coinciden.
- `version.json` trae el SHA exacto del merge (trazabilidad real).
- `POST /api/solicitudes` devuelve **400** → el JAR desplegado incluye la feature de solicitudes públicas (commit `b6da062`).
- `GET /api/solicitudes/maestro` devuelve **401** → protegido por rol `SUPER_ADMIN`.
- `/roles` y `/actuator/health` devuelven 200 → conexión MySQL intacta.
- Preflight CORS incluye `Access-Control-Allow-Origin: <origen-frontend>`.

Ver guía completa en [Despliegue en Azure → Verificación end-to-end](docs/despliegue-azure.md#despliegue-y-verificación-comandos).

### Sincronizar `main` (tras E2E verde)

`main` es ancestro directo de `develop` (fast-forward sin conflictos). Hazlo **solo después de que la verificación E2E sea exitosa**:

```bash
git checkout main
git merge --ff-only origin/develop
git push origin main
```

Con eso los workflows quedan registrados en la rama por defecto y aparece **Run workflow** (`workflow_dispatch`) en la UI de Actions.

### Etiquetar versión

```bash
git tag -a v0.1.2 -m "primer deploy verificado por Actions"
git push origin v0.1.2
```

### Limitación conocida: rutas profundas en Storage static website

El static website devuelve **status 404** en `/login`, `/tienda/...` (aunque el body es `index.html`, así que el SPA pinta bien). No se arregla con configuración de Storage; requiere Front Door/CDN o volver a Static Web Apps. Se documenta como limitación conocida, no bloquea el deploy.

## Índice de documentación

| Documento | Descripción |
|-----------|-------------|
| [README principal](README.md) | Esta guía: puesta en marcha, variables, CI/CD, Azure, rutas y endpoints. |
| [Facturación por tienda](docs/facturacion-por-tienda.md) | Configuración y prueba de facturación SUNAT por tienda (PDF, XML UBL 2.1, QR). |
| [Solicitud y activación de tienda](docs/solicitudes-activacion-tienda.md) | Flujo completo: registro → aprobación → activación (roles `SOLICITANTE`/`SUPER_ADMIN`). |
| [Migraciones de base de datos](docs/migraciones.md) | Orden, procedimientos, backup verificable, rollback, limitaciones `ddl-auto`. |
| [Despliegue en Azure](docs/despliegue-azure.md) | Variables, secretos, aprovisionamiento maestro, verificación E2E, limitaciones. |
| [Informe final del proyecto](docs/informe-final.md) | Arquitectura, contenedores, CI/CD, resultados, retos, conclusiones y anexos. |
| [Presentación](presentacion/diapositivas.md) | Diapositivas de la exposición (Marp) y [guion con tiempos](presentacion/guion-exposicion.md). |
| [Guía de contribución](CONTRIBUTING.md) | Ramas, commits, issues, PRs. |
| [Laboratorios](laboratorios/README.md) | Índice de informes de laboratorio del curso. |
| [Frontend React](frontend-react/README.md) | Scripts, variables (`VITE_API_URL`), build, tests, Docker/nginx, despliegue Azure. |

## Flujo de trabajo con Git

Ramas principales: `main` (estable), `develop` (integración), `feature/SCRUM-n-descripcion` (tareas), `release/vX.Y.Z` (versiones). Cada cambio entra por **pull request** hacia `develop` enlazado a su issue. Ver [CONTRIBUTING.md](CONTRIBUTING.md) para detalles.

## Seguimiento de tareas

Jira e Issues, como está.

## Equipo

| Integrante | Usuario de GitHub |
|---|---|
| Kiara Yuriko Padilla Riveros | KiaraPadilla |
| Anelhi Zharick Marcos Arias | AnelhiMarcosArias |
| Ghelytza Belu Arrieta Berrocal | giticex |
| Adrian Manuel Salcedo Vargas | SummaryPuppet |

<details>
<summary><strong>Anexo: rutas del frontend y API</strong></summary>

### Rutas del frontend

| Ruta | Vista | Acceso |
|---|---|---|
| `/` | Landing de la plataforma | Público |
| `/demo` | Demo interactiva | Público |
| `/solicitud-tienda` | Estado de solicitud | `SOLICITANTE` |
| `/maestro/solicitudes` | Bandeja de solicitudes | `SUPER_ADMIN` |
| `/admin/login` | Login de administración | Público |
| `/registro-tienda` | Registro de negocio | Público |
| `/admin` | Dashboard | `ADMIN` |
| `/admin/marca` | Marca de la tienda | `ADMIN` |
| `/admin/productos` | Gestión de productos | `ADMIN` |
| `/admin/ventas` | Historial de ventas | `ADMIN` |
| `/admin/facturacion` | Emisor y series | `ADMIN` |
| `/tienda/:slug` | Catálogo público | Público |
| `/tienda/:slug/login` | Login y registro de comprador | Público |
| `/tienda/:slug/carrito` | Carrito | Público |
| `/tienda/:slug/checkout` | Checkout | `CLIENTE` |
| `/tienda/:slug/confirmacion` | Confirmación | `CLIENTE` |
| `/tienda/:slug/mis-compras` | Historial del comprador | `CLIENTE` |

### Endpoints de la API

| Grupo | Método y ruta | Descripción | Acceso |
|---|---|---|---|
| Auth | `POST /auth/login` | Inicio de sesión | Público |
| Auth | `POST /auth/registro-tienda` | Alta de tienda y admin | `SUPER_ADMIN` |
| Auth | `POST /auth/registro-cliente` | Registro de comprador | Público |
| Auth | `GET /auth/rol` | Rol de la sesión | Autenticado |
| Tiendas | `GET /tiendas/{slug}` | Datos públicos | Público |
| Tiendas | `GET /tiendas/{slug}/productos` | Catálogo público | Público |
| Tiendas | `PUT /tiendas/{slug}` | Actualizar datos/marca | `ADMIN` |
| Tiendas | `PUT /tiendas/{slug}/publicacion` | Publicar/ocultar | `ADMIN` |
| Productos | `GET /productos`, `GET /productos/{id}` | Consulta | `ADMIN` |
| Productos | `POST /productos`, `PUT /productos/{id}`, `DELETE /productos/{id}` | Gestión | `ADMIN` |
| Ventas | `POST /ventas?tienda=` | Registrar venta | `ADMIN` / `CLIENTE` |
| Ventas | `GET /ventas?page&size&q` | Historial paginado | `ADMIN` |
| Ventas | `GET /ventas/mias` | Compras propias | `CLIENTE` |
| Comprobantes | `POST /comprobantes?tienda=` + `Idempotency-Key` | Emitir | Autenticado |
| Comprobantes | `GET /comprobantes/{idVenta}` | Consultar | Autenticado |
| Comprobantes | `GET /comprobantes/cliente/{idCliente}` | Por cliente | Autenticado |
| Comprobantes | `GET /comprobantes/{idVenta}/pdf`, `/xml`, `/qr` | Archivos | Autenticado |
| Boletas | `GET /boletas`, `GET /historial` | Listados | `ADMIN` |
| Boletas | `GET /boleta/{id}/pdf`, `GET /factura/{id}/pdf` | PDF | `ADMIN` |
| Dashboard | `GET /api/dashboard/resumen` | Resumen | `ADMIN` |
| Facturación | `GET/PUT /api/facturacion/emisor` | Emisor por tienda | `ADMIN` |
| Solicitudes | `POST /api/solicitudes` | Crear solicitud (registro de negocio) | Público |
| Solicitudes | `GET /api/solicitudes/mia` | Mi solicitud (estado + responder) | `SOLICITANTE` |
| Solicitudes | `POST /api/solicitudes/mia/respuesta` | Responder a requerimiento del maestro | `SOLICITANTE` |
| Solicitudes | `GET /api/solicitudes/maestro` | Bandeja de solicitudes (lista) | `SUPER_ADMIN` |
| Solicitudes | `PUT /api/solicitudes/maestro/{id}` | Aprobar / rechazar solicitud | `SUPER_ADMIN` |
| Clientes | `GET /clientes` | Listado | `ADMIN` |
| Roles | `GET /roles` | Catálogo de roles | `ADMIN` |

**Nota:** la autenticación usa `Authorization: Bearer <token>` y los endpoints de comprobantes aceptan `Idempotency-Key`.

</details>