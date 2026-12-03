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
test/TDD/           Pruebas TDD iniciales (material legado)
docker-compose.yml  MySQL, backend y frontend en contenedores
```

- **Eliminar** cualquier mención a `frontend/` (carpeta eliminada en commit `21feb4e`).
- `database/` contiene el esquema y migraciones acumuladas.

## Requisitos previos

- **Con Docker:** Docker Desktop con Compose v2.
- **Sin Docker:** JDK 17, Node.js 22, MySQL 8.
- Enlaces oficiales de descarga: [Docker](https://www.docker.com/products/docker-desktop/), [JDK 17](https://adoptium.net/temurin/releases/?version=17), [Node.js 22](https://nodejs.org/en/download/), [MySQL 8](https://dev.mysql.com/downloads/mysql/).

## Puesta en marcha con Docker

```bash
# 1. Copiar el archivo de ejemplo de variables de entorno
cp .env.example .env   # Linux/macOS
# copy .env.example .env   # Windows

# 2. Levantar los contenedores
docker compose up --build
```

| Servicio | URL / puerto | Notas |
|---|---|---|
| Frontend | http://localhost:5173 | nginx sirviendo el build; usa `VITE_API_URL` |
| Backend | http://localhost:8080 | Spring Boot |
| Backend Health | http://localhost:8080/actuator/health | Healthcheck (Spring Actuator) |
| Frontend Health | http://localhost:5173/healthz | Healthcheck (nginx) |
| MySQL | `localhost:3307` | usuario `root`, contraseña `DB_PASSWORD` (por defecto `root`) |

**Advertencias obligatorias:**

- El esquema se carga **solo la primera vez** que se crea el volumen; si ya existe, hay que aplicar migraciones a mano.
- `script_mysql.sql` hace `DROP TABLE`: **no ejecutarlo sobre una base con datos**.
- Para reiniciar desde cero: `docker compose down -v` (borra datos).

### Verificar estado de salud de los contenedores

```bash
docker compose ps          # muestra columna STATUS con healthy/unhealthy
curl -fsS http://localhost:8080/actuator/health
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
| Tests unitarios frontend | `node --test test` | Verificar que funciona antes de documentarlo |

**Notas:**

- Las pruebas de backend usan `application-test.properties`, recrean tablas (`ddl-auto=none` + scripts en `src/test/resources/db/`) y **nunca** deben apuntar a la base de desarrollo.
- `DB_TEST_NAME` permite cambiar el nombre de la base de pruebas.
- Los tests de `frontend-react/test/` usan `node:test`, pero **no hay script npm**; el comando anterior debe ejecutarse manualmente para verificar.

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
- `VITE_API_URL` se incrusta en el build: es la URL pública del backend.

## Integración y despliegue continuo

| Workflow | Se dispara en | Qué hace |
|---|---|---|
| `ci.yml` | push a `main`, `develop`, `SCRUM-*`; PR a `main`, `develop`, `release/*` | Backend `./mvnw -B verify` con MySQL 8; frontend `npm ci`, `npm run lint`, `npm run build` |
| `deploy-backend.yml` | push a `release/*` y `main` con cambios en `spring-backend/**`; manual | Pruebas → Azure App Service |
| `deploy-frontend.yml` | push a `release/*` y `main` con cambios en `frontend-react/**`; manual | Pruebas/lint/build → Azure Storage `$web` |

**Secretos y variables (solo nombres):**

- `AZURE_WEBAPP_NAME` (variable de repositorio).
- `AZURE_WEBAPP_PUBLISH_PROFILE` (secreto).
- `AZURE_STORAGE_CONNECTION_STRING` (secreto).
- No inventar URLs de Azure: el repo no las contiene.

## Documentación adicional

- [Facturación por tienda](docs/facturacion-por-tienda.md)
- [Solicitud y activación de tienda](docs/solicitudes-activacion-tienda.md)
- [Guía de contribución](CONTRIBUTING.md)
- [Laboratorios](laboratorios/README.md)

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
| `/tienda/:slug/login` | Login de comprador | Público |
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
| Solicitudes | `POST /api/solicitudes` | Crear solicitud | Público |
| Solicitudes | `GET /api/solicitudes/mia` | Mi solicitud | `SOLICITANTE` |
| Solicitudes | `POST /api/solicitudes/mia/respuesta` | Responder | `SOLICITANTE` |
| Solicitudes | `GET /api/solicitudes/maestro` | Bandeja | `SUPER_ADMIN` |
| Solicitudes | `PUT /api/solicitudes/maestro/{id}` | Aprobar/rechazar | `SUPER_ADMIN` |
| Clientes | `GET /clientes` | Listado | `ADMIN` |
| Roles | `GET /roles` | Catálogo de roles | `ADMIN` |

**Nota:** la autenticación usa `Authorization: Bearer <token>` y los endpoints de comprobantes aceptan `Idempotency-Key`.

</details>