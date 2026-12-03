# Informe Final del Proyecto

## Plataforma de ventas multi-tienda (SaaS)

---

### Portada

| Campo | Detalle |
|-------|---------|
| **Título** | Plataforma de ventas multi-tienda (SaaS) |
| **Curso** | Herramientas de Desarrollo |
| **Universidad** | Universidad Tecnológica del Perú |
| **Docente** | [Nombre del docente] |
| **Integrantes** | Kiara Yuriko Padilla Riveros (KiaraPadilla)<br>Anelhi Zharick Marcos Arias (AnelhiMarcosArias)<br>Ghelytza Belu Arrieta Berrocal (giticex)<br>Adrian Manuel Salcedo Vargas (SummaryPuppet) |
| **Fecha** | Diciembre 2026 |
| **Repositorio** | https://github.com/giticex/Proyecto-herramientas-de-desarrollo |
| **Rama** | `develop` (integración continua) |
| **Despliegue productivo** | Backend: https://app-proyecto-scr41ad.azurewebsites.net<br>Frontend: https://stproyscr41ad.z47.web.core.windows.net |

---

## 1. Resumen ejecutivo

Este proyecto implementa una **plataforma SaaS multi-tienda** que permite a cualquier negocio solicitar su tienda virtual, gestionar su catálogo de productos, procesar ventas y emitir comprobantes electrónicos (boletas y facturas) con cumplimiento de estándares SUNAT: PDF, XML UBL 2.1 y código QR.

La arquitectura sigue un enfoque **backend-for-frontend** con Spring Boot 3.5.3 (Java 17) exponiendo una API REST securizada con tokens Bearer, y un frontend React 19 + Vite 8 servido por nginx en contenedor. La base de datos es MySQL 8, contenerizada para desarrollo y desplegada en Azure Database for MySQL (Flexible Server) en producción.

El ciclo de vida completo está automatizado con **GitHub Actions**: integración continua (tests backend + frontend), despliegue continuo condicionado a ramas (`develop`, `release/*`, `main`) y verificación end-to-end automatizada tras cada merge.

**Estado actual:** Desplegado y verificado en Azure. CI/CD verde. 51 tests de backend pasando. Frontend con lint, tests unitarios y build exitoso.

---

## 2. Objetivos y alcance

### Objetivos generales
- Construir una plataforma SaaS funcional que demuestre competencias de desarrollo full-stack, contenerización, CI/CD y despliegue en la nube.
- Implementar un flujo real de **solicitud → aprobación → activación** de tiendas, con roles diferenciados (`SUPER_ADMIN`, `ADMIN`, `CLIENTE`, `SOLICITANTE`).
- Emitir comprobantes fiscales válidos (PDF, XML UBL 2.1, QR) con numeración aislada por tienda.
- Automatizar todo el pipeline: código → tests → build → deploy → verificación.

### Alcance funcional entregado
| Módulo | Funcionalidades clave |
|--------|----------------------|
| **Solicitudes de tienda** | Registro público (`POST /api/solicitudes`), bandeja maestro (`SUPER_ADMIN`), aprobación/rechazo, respuesta a requerimientos, activación de cuenta `ADMIN` |
| **Multi-tienda** | Aislamiento de catálogo, clientes, ventas, numeración de comprobantes y configuración fiscal por `id_tienda` |
| **Catálogo & Ventas** | CRUD productos con SKU único por tienda, stock, carrito, checkout, confirmación |
| **Facturación SUNAT** | Emisor configurable por tienda, series separadas boleta/factura, PDF (iText), XML UBL 2.1, QR, idempotencia (`Idempotency-Key`) |
| **Dashboard** | Resumen de ventas, alertas de stock |
| **Demo pública** | `/demo` con estado temporal, sin datos reales |
| **Seguridad** | Spring Security, tokens JWT (Bearer), CORS configurado, roles con `@PreAuthorize` |

### Fuera de alcance (limitaciones conocidas)
- Envío de correos reales (simulado en demo).
- Flujo "olvidé contraseña".
- UI para revocar cuenta maestra (solo BD manual).
- Fallback SPA en Azure Storage static website (rutas profundas devuelven 404 HTTP aunque el SPA renderice bien). Requiere Front Door/CDN o migrar a Static Web Apps.

---

## 3. Arquitectura y tecnologías

### Diagrama de arquitectura (alto nivel)

```
┌─────────────┐     HTTPS      ┌──────────────────┐     JDBC      ┌─────────────────┐
│   Usuario   │ ──────────────▶ │  Azure App       │ ─────────────▶ │ Azure Database  │
│  (Navegador)│                 │  Service (Java)  │               │ for MySQL 8     │
└─────────────┘                 └──────────────────┘               └─────────────────┘
       │                                │                                    │
       │ HTTP (assets)                  │                                    │
       ▼                                ▼                                    ▼
┌─────────────────┐             ┌──────────────────┐               ┌─────────────────┐
│ Azure Storage   │             │ GitHub Actions   │               │   Logs /        │
│ Static Website  │             │ (CI/CD Pipeline) │               │   Monitoring    │
│ (nginx + React) │             └──────────────────┘               └─────────────────┘
└─────────────────┘
```

### Stack tecnológico

| Capa | Tecnología | Versión | Justificación |
|------|------------|---------|---------------|
| **Backend** | Spring Boot | 3.5.3 | Framework maduro, Actuator, Security, JPA |
| **Lenguaje** | Java | 17 (LTS) | Soporte largo, rendimiento, records, pattern matching |
| **Build** | Maven Wrapper | 3.9 | Reproducible sin instalación local |
| **BD** | MySQL | 8.0 | Estándar relacional, JSON, CTEs, Window functions |
| **ORM** | Spring Data JPA / Hibernate | 6.x | Validación de esquema (`ddl-auto=validate`) |
| **Seguridad** | Spring Security | 6.x | JWT Bearer, method security, CORS |
| **PDF/XML** | iText | 5.5.13.4 | Generación PDF y XML UBL 2.1 |
| **Frontend** | React | 19 | Concurrent features, hooks modernos |
| **Build FE** | Vite | 8 | HMR rápido, build optimizado, ES modules |
| **Router** | React Router | 7 | Rutas declarativas, lazy loading |
| **Estado** | Zustand | 5 | Simple, sin boilerplate, TypeScript-ready |
| **Gráficos** | Recharts | 3 | SVG, responsive, declarativo |
| **Iconos** | Lucide React | 1.61 | Consistentes, tree-shakeable |
| **Lint** | Oxlint | 1.88 | Rust-based, rápido, compatible ESLint |
| **Tests FE** | node:test | 22+ | Nativo, sin dependencias extra |
| **Servidor FE** | nginx | 1.27-alpine | Ligero, SPA fallback, cache-control |
| **Contenedores** | Docker / Compose | v2 | Multi-stage builds, healthchecks, redes |
| **CI/CD** | GitHub Actions | - | Nativo en repo, matrix, artifacts, secrets |
| **Cloud** | Azure | App Service + Storage + MySQL | PaaS gestionado, integración GitHub |

---

## 4. Implementación de contenedores

### 4.1 Backend — `spring-backend/Dockerfile` (Multi-stage)

```dockerfile
# Etapa 1: Build con Maven
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests

# Etapa 2: Runtime JRE ligero
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/target/proyec_herramientas-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

**Puntos clave:**
- `dependency:go-offline` cachea dependencias (capa reproducible).
- JRE `eclipse-temurin:17-jre` (~120 MB vs ~500 MB JDK).
- `curl` instalado para healthcheck.
- JAR renombrado a `app.jar` fijo (evita versión en nombre).

### 4.2 Frontend — `frontend-react/Dockerfile` (Multi-stage)

```dockerfile
# Etapa 1: Build Vite (incrusta VITE_API_URL en el bundle)
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Etapa 2: nginx sirviendo estáticos + healthcheck
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**nginx.conf** incluye:
- `try_files $uri $uri/ /index.html` → SPA fallback.
- Cache `assets/*` → `1y immutable`.
- `/healthz` → 200 OK para healthcheck de Docker.

### 4.3 Orquestación — `docker-compose.yml`

```yaml
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD:-root}
      MYSQL_DATABASE: proyecto
    ports: ["3307:3306"]
    volumes:
      - mysql_data:/var/lib/mysql
      - ./database/script_mysql.sql:/docker-entrypoint-initdb.d/script_mysql.sql:ro
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-uroot", "-p$$MYSQL_ROOT_PASSWORD"]
      interval: 10s; timeout: 5s; retries: 10; start_period: 30s

  app:
    build: ./spring-backend
    environment:
      DB_HOST: mysql
      DB_PORT: 3306
      DB_NAME: proyecto
      DB_USER: ${DB_USER:-root}
      DB_PASSWORD: ${DB_PASSWORD:-root}
      PORT: 8080
      APP_TOKEN_SECRETO: ${APP_TOKEN_SECRETO:-secreto-de-desarrollo-cambiar-en-produccion}
      APP_CORS_ORIGINS: ${APP_CORS_ORIGINS:-http://localhost:5173,http://localhost:8080,http://localhost:4173}
    ports: ["8080:8080"]
    depends_on:
      mysql:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://localhost:8080/actuator/health"]
      interval: 15s; timeout: 5s; retries: 10; start_period: 60s

  frontend:
    build:
      context: ./frontend-react
      args:
        VITE_API_URL: ${VITE_API_URL:-http://localhost:8080}
    ports: ["5173:80"]
    depends_on:
      app:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "wget -q --spider http://127.0.0.1/healthz || exit 1"]
      interval: 15s; timeout: 5s; retries: 5; start_period: 10s

volumes:
  mysql_data:
```

**Diseño de red y volúmenes:**
- Red por defecto de Compose (`proyecto_default`): resolución DNS por nombre de servicio (`mysql`, `app`).
- Volumen `mysql_data` persistente: datos sobreviven a `docker compose down` (no `-v`).
- `script_mysql.sql` montado **read-only** en `/docker-entrypoint-initdb.d/`: se ejecuta **solo la primera vez** que se crea el volumen.
- Healthchecks encadenados: `mysql` → `app` → `frontend`.

### 4.4 Variables de entorno (`.env.example`)

```bash
# MySQL
DB_PASSWORD=root

# Backend
APP_TOKEN_SECRETO=secreto-de-desarrollo-cambiar-en-produccion
APP_TOKEN_EXPIRACION_MINUTOS=120
APP_CORS_ORIGINS=http://localhost:5173,http://localhost:8080,http://localhost:4173

# Frontend (incrustado en build)
VITE_API_URL=http://localhost:8080
```

> **Importante:** `VITE_API_URL` es la URL **pública** que usa el navegador del visitante para llamar al backend. En Docker local apunta a `localhost:8080` (puerto mapeado), no al nombre del servicio `app`.

---

## 5. Despliegue

### 5.1 Local con Docker (recomendado)

```bash
cp .env.example .env   # Ajustar valores si necesario
docker compose up --build -d
docker compose ps          # Ver STATUS healthy
curl -fsS http://localhost:8080/actuator/health
curl -fsS http://localhost:5173/healthz
```

**Servicios disponibles:**
| Servicio | URL | Notas |
|----------|-----|-------|
| Frontend | http://localhost:5173 | nginx sirviendo build; usa `VITE_API_URL` |
| Backend | http://localhost:8080 | Spring Boot |
| Backend Health | http://localhost:8080/actuator/health | Healthcheck (Spring Actuator) |
| Frontend Health | http://localhost:5173/healthz | Healthcheck (nginx) |
| MySQL | localhost:3307 | usuario `root`, contraseña `DB_PASSWORD` |

**Reinicio limpio:** `docker compose down -v` (borra volumen y datos).

### 5.2 Local sin Docker

**Backend:**
```bash
cd spring-backend
./mvnw spring-boot:run
# Requiere MySQL accesible con esquema cargado (ddl-auto=validate)
```

**Frontend:**
```bash
cd frontend-react
npm ci
npm run dev
# VITE_API_URL por defecto http://localhost:8080
```

### 5.3 Azure (Producción)

#### Recursos aprovisionados
| Recurso | Nombre | SKU / Config |
|---------|--------|--------------|
| App Service (Backend) | `app-proyecto-scr41ad` | Java 17, Linux, B1 |
| Storage Account (Frontend) | `stproyscr41ad` | Static website habilitado, `$web` container |
| Azure Database for MySQL | `mysql-proyecto-scr41ad` | Flexible Server, General Purpose |

#### Variables de App Service (Backend)

| Nombre | Valor | Notas |
|--------|-------|-------|
| `DB_HOST` | `mysql-<nombre>.mysql.database.azure.com` | Host MySQL Flexible |
| `DB_PORT` | `3306` | |
| `DB_NAME` | `proyecto` | |
| `DB_USER` | `<usuario>@<servidor>` | Formato Azure MySQL |
| `DB_PASSWORD` | `<clave-bd>` | **Secreto** |
| `PORT` | `8080` | Inyectado por Azure |
| `APP_TOKEN_SECRETO` | `<32+ chars aleatorio>` | **Secreto** |
| `APP_TOKEN_EXPIRACION_MINUTOS` | `120` | |
| `APP_CORS_ORIGINS` | `https://stproyscr41ad.z47.web.core.windows.net` | Sin barra final |
| `APP_MAESTRO_CORREO` | `<correo>` | **Solo aprovisionamiento inicial** |
| `APP_MAESTRO_CLAVE` | `<clave 12+ chars>` | **Solo aprovisionamiento inicial** |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | `validate` | **Producción: siempre validate** |

#### Variables de GitHub Actions

| Variable (repo) | Valor |
|-----------------|-------|
| `AZURE_WEBAPP_NAME` | `app-proyecto-scr41ad` |
| `VITE_API_URL` | `https://app-proyecto-scr41ad.azurewebsites.net` |

| Secreto (repo) | Qué es |
|----------------|--------|
| `AZURE_WEBAPP_PUBLISH_PROFILE` | XML de App Service |
| `AZURE_STORAGE_CONNECTION_STRING` | Connection string Storage Account |

#### Aprovisionamiento de cuenta maestra (`SUPER_ADMIN`)

1. Backup verificado de BD (ver `docs/migraciones.md`).
2. En App Service → Configuration, añadir **temporalmente**:
   - `APP_MAESTRO_CORREO`, `APP_MAESTRO_CLAVE`
   - `SPRING_JPA_HIBERNATE_DDL_AUTO=update` (solo si migración 6 no aplicada)
3. Save → reinicio → logs: `Maestro aprovisionado: <correo> (SUPER_ADMIN)`
4. **Inmediatamente** quitar las 3 variables → Save → reinicio con `validate`.
5. Verificar `/actuator/health` = 200.

> **Idempotente:** si la cuenta ya existe, no duplica ni rota contraseña.

#### Despliegue automático (GitHub Actions)

| Workflow | Dispara en | Qué hace |
|----------|------------|----------|
| `ci.yml` | Push/PR a `main`, `develop`, `SCRUM-*` | Tests backend (MySQL) + frontend (lint, test, build) |
| `deploy-backend.yml` | Push a `develop`, `release/*`, `main` con cambios en `spring-backend/**` | Tests → JAR `app.jar` + artifact `backend-jar-<SHA>` → Azure App Service |
| `deploy-frontend.yml` | Push a `develop`, `release/*`, `main` con cambios en `frontend-react/**` | Lint/test/build → `version.json` (SHA, ref, builtAt) → Storage `$web` con cache-control |

**Cada merge a `develop` despliega a producción automáticamente.** El PR es la última barrera.

#### Verificación End-to-End (post-merge)

```bash
API=https://app-proyecto-scr41ad.azurewebsites.net
WEB=https://stproyscr41ad.z47.web.core.windows.net
SHA=$(git rev-parse origin/develop)

curl -s -o /dev/null -w "%{http_code}\n" "$WEB/"                  # 200
curl -s "$WEB/version.json"                                       # { "commit": "<SHA>", ... }
curl -s -o /dev/null -w "%{http_code}\n" "$API/actuator/health"  # 200
curl -s -o /dev/null -w "%{http_code}\n" "$API/roles"             # 200 (MySQL OK)
curl -s -o /dev/null -w "%{http_code}\n" -X POST "$API/api/solicitudes" \
  -H "Content-Type: application/json" -d '{}'                     # 400 (validación, NO 401)
curl -s -o /dev/null -w "%{http_code}\n" "$API/api/solicitudes/maestro"  # 401
curl -s -i -X OPTIONS "$API/api/auth/login" \
  -H "Origin: $WEB" -H "Access-Control-Request-Method: POST" | head -1  # 200
```

**Criterios de éxito:** todos los códigos HTTP coinciden, `version.json` trae SHA exacto, `/roles` 200, CORS correcto.

---

## 6. CI/CD: Workflows y pruebas

### 6.1 `ci.yml` — Integración continua

- **Backend:** `./mvnw -B verify` con MySQL 8 service (puerto 3306, BD `proyecto_test`). 51 tests.
- **Frontend:** `npm ci` → `npm run lint` (Oxlint) → `node --test "test/*.test.js"` → `npm run build`.
- **Artefactos:** reportes Surefire (fallo), build frontend (7 días).

### 6.2 `deploy-backend.yml` — Despliegue backend

1. Job `test`: igual que CI (puerta de calidad).
2. Job `deploy` (needs test):
   - Verifica `AZURE_WEBAPP_NAME` y `AZURE_WEBAPP_PUBLISH_PROFILE`.
   - Descarga artifact `backend-jar-<SHA>`.
   - `azure/webapps-deploy@v3` → App Service.

### 6.3 `deploy-frontend.yml` — Despliegue frontend

1. Job `test`: lint, test, build con `VITE_API_URL` validado (https, sin barra).
2. Escribe `dist/version.json` con `{ commit, ref, builtAt }`.
3. Job `deploy`:
   - `az storage blob delete-batch -s '$web'` (limpia).
   - `az storage blob upload-batch -d '$web' -s dist/assets` → cache `1y immutable`.
   - Sube raíz (`index.html`, `version.json`, etc.) → cache `no-cache`.

### 6.4 Suite de pruebas

| Suite | Comando | Tests | Cobertura |
|-------|---------|-------|-----------|
| Backend | `./mvnw -B verify` | **51** | JPA, Security, Controllers, Services, Facturación, Solicitudes |
| Frontend Lint | `npm run lint` | - | Oxlint (rápido, 0 config) |
| Frontend Unit | `node --test "test/*.test.js"` | 3 archivos | Catalogo búsqueda, filtros, sesión cliente |
| Frontend Build | `npm run build` | - | Vite production bundle |

**Backend tests** usan `application-test.properties`:
- `ddl-auto=none` + scripts `esquema-pruebas.sql` + `datos-pruebas.sql`.
- BD exclusiva `proyecto_test` (se crea sola con `createDatabaseIfNotExist=true`).
- **Nunca** apuntan a BD de desarrollo.

---

## 7. Resultados y evidencias

### 7.1 URLs productivas verificadas

| Componente | URL | Estado |
|------------|-----|--------|
| Frontend (Storage) | https://stproyscr41ad.z47.web.core.windows.net | ✅ 200 |
| Frontend version.json | https://stproyscr41ad.z47.web.core.windows.net/version.json | ✅ SHA trazable |
| Backend (App Service) | https://app-proyecto-scr41ad.azurewebsites.net | ✅ 200 |
| Backend Health | https://app-proyecto-scr41ad.azurewebsites.net/actuator/health | ✅ 200 |
| Backend Roles | https://app-proyecto-scr41ad.azurewebsites.net/roles | ✅ 200 (MySQL) |

### 7.2 Evidencias de CI/CD

- **Workflow runs:** Todos los workflows en `develop` muestran ✅ (Actions → All workflows).
- **Artifacts:** `backend-jar-<SHA>` y `frontend-dist-<SHA>` disponibles en cada run.
- **Despliegues:** Historial en App Service (Deployment Center) y Storage (blobs con timestamp).

### 7.3 `version.json` (trazabilidad)

```json
{
  "commit": "a1b2c3d4e5f6...",
  "ref": "refs/heads/develop",
  "builtAt": "2026-12-03T14:30:00.000Z"
}
```

Servido en `/version.json` del frontend → permite auditoría de qué commit está corriendo.

### 7.4 Capturas de referencia (anexos)

| Captura | Descripción |
|---------|-------------|
| `docs/assets/ci-green.png` | CI workflow verde (backend 51 tests + frontend lint/test/build) |
| `docs/assets/deploy-backend.png` | Deploy backend exitoso en App Service |
| `docs/assets/deploy-frontend.png` | Deploy frontend exitoso en Storage |
| `docs/assets/e2e-verification.png` | Terminal con verificación E2E completa (6 checks OK) |
| `docs/assets/docker-compose-healthy.png` | `docker compose ps` con 3 contenedores `healthy` |
| `docs/assets/frontend-running.png` | Frontend cargando en localhost:5173 |
| `docs/assets/backend-swagger.png` | Swagger UI /actuator/health 200 |

> **Nota:** Las capturas se añaden al repositorio en `docs/assets/` como parte de la entrega final.

---

## 8. Retos y soluciones

| Reto | Causa | Solución implementada |
|------|-------|----------------------|
| **Healthcheck backend 401 en `/actuator/health`** | Imagen Docker antigua del backend (sin Actuator expuesto) corriendo en contenedor; el healthcheck de Docker fallaba y el contenedor no pasaba a `healthy`. | Rebuild forzado (`docker compose up --build`), corrección de `management.endpoints.web.exposure.include=health` en `application.properties`, healthcheck `curl -fsS` en compose. Documentado en README: **usar `docker compose up --build`**. |
| **Rutas profundas en Storage static website devuelven 404** | Azure Storage `$web` no soporta SPA fallback (rewrite a `index.html`). `curl /login` → 404 HTTP aunque navegador renderice bien. | Documentado como **limitación conocida** en `docs/despliegue-azure.md` y `docs/solicitudes-activacion-tienda.md`. Workarounds: Azure Front Door/CDN con rewrite `/*` → `/index.html` o migrar a Static Web Apps (no disponible en suscripción/región actual). No bloquea deploy. |
| **`script_mysql.sql` destruye datos** | Contiene `DROP TABLE IF EXISTS` para todas las tablas. | Advertencia prominente en README, `docs/migraciones.md` y `docs/facturacion-por-tienda.md`. Procedimiento: solo para instalaciones nuevas o `docker compose down -v`. Para actualizar: migraciones incrementales 1–6. |
| **Migraciones idempotentes en MySQL** | MySQL no soporta `IF NOT EXISTS` en `ALTER TABLE` nativamente. | Patrones con stored procedures consultando `information_schema` (ver `docs/migraciones.md`). Seguras para re-ejecutar. |
| **CORS en producción** | Frontend en Storage (`https://stproyscr41ad.z47.web.core.windows.net`) llamando a backend en App Service. | `APP_CORS_ORIGINS` en App Service incluye el origen exacto del Storage (sin barra). Validado en E2E con preflight `OPTIONS`. |
| **`VITE_API_URL` incrustada en build** | Variable de build-time, no runtime. Cambio requiere rebuild + redeploy. | Workflow `deploy-frontend.yml` inyecta `VITE_API_URL` desde variable de repo en step `Build`. Verificación: `version.json` confirma SHA. |
| **Tests backend requieren MySQL** | `ddl-auto=validate` falla si esquema no existe. | CI usa service container MySQL 8 con BD `proyecto_test`. Tests recrean esquema con scripts (`ddl-auto=never`). `DB_PORT=3307` para correr contra Docker local. |
| **Node 24: glob `test/` como módulo** | `node --test test/` falla si `test` es directorio. | Uso de glob explícito: `node --test "test/*.test.js"` (documentado en README y CI). |

---

## 9. Conclusiones y trabajo futuro

### Conclusiones
1. **Arquitectura validada:** La separación backend/frontend con contenedores multi-stage y healthchecks encadenados funciona de forma robusta en local y en Azure.
2. **CI/CD maduro:** Pipeline completo con gates de calidad (tests, lint, build) y despliegue condicionado a ramas. Trazabilidad total via `version.json` y artifacts con SHA.
3. **Multi-tienda real:** Aislamiento de datos por `id_tienda` en todas las entidades (productos, ventas, comprobantes, configuración fiscal) validado en tests y E2E.
4. **Facturación SUNAT:** PDF, XML UBL 2.1 y QR generados correctamente con iText, numeración independiente por tienda/serie.
5. **Documentación viva:** Guías versionadas en `docs/`, README reproducible, informe final con evidencias.

### Trabajo futuro (backlog priorizado)

| Prioridad | Ítem | Descripción |
|-----------|------|-------------|
| **Alta** | SPA Fallback en Azure | Configurar Azure Front Door / CDN con rewrite `/*` → `/index.html` para eliminar 404 en rutas profundas. Alternativa: migrar a Azure Static Web Apps cuando esté disponible en región. |
| **Alta** | Flujo "Olvidé contraseña" | Implementar reset de contraseña via token temporal (email simulado o log). Requerido para producción real. |
| **Media** | Tests E2E automatizados | Añadir Playwright/Cypress en CI para validar flujos críticos (login, compra, solicitud tienda) contra entorno de staging. |
| **Media** | Observabilidad | Integrar Application Insights / OpenTelemetry en backend; logs estructurados JSON; alertas en healthcheck. |
| **Media** | Rate limiting & WAF | Añadir `spring-boot-starter-webflux` + `Resilience4j` o Azure Front Door WAF para proteger endpoints públicos (`/api/solicitudes`, `/auth/login`). |
| **Baja** | Internacionalización (i18n) | Preparar frontend para multi-idioma (es/pt/en) usando `i18next` o `react-intl`. |
| **Baja** | PWA / Offline | Service Worker + Workbox para cache de catálogo y funcionamiento offline parcial. |
| **Baja** | Métricas de negocio | Dashboard con ventas por tienda, conversión, ticket promedio, usando Recharts + endpoints agregados. |

---

## 10. Referencias y anexos

### Documentación del proyecto (versionada)
- `README.md` — Guía principal: puesta en marcha, variables, CI/CD, Azure, rutas, endpoints.
- `docs/facturacion-por-tienda.md` — Configuración y prueba de facturación SUNAT por tienda.
- `docs/solicitudes-activacion-tienda.md` — Flujo completo solicitud → aprobación → activación.
- `docs/migraciones.md` — Orden, procedimientos, backup, rollback, limitaciones `ddl-auto`.
- `docs/despliegue-azure.md` — Variables, secretos, aprovisionamiento maestro, E2E, limitaciones.
- `docs/informe-final.md` — Este documento.
- `CONTRIBUTING.md` — Ramas, commits, issues, PRs.
- `laboratorios/README.md` — Índice de informes de laboratorio.

### Archivos de configuración clave
- `docker-compose.yml` — Orquestación local (MySQL, backend, frontend).
- `spring-backend/Dockerfile` — Multi-stage build backend.
- `frontend-react/Dockerfile` — Multi-stage build frontend + nginx.
- `frontend-react/nginx.conf` — SPA fallback, cache, healthcheck.
- `.github/workflows/ci.yml` — Integración continua.
- `.github/workflows/deploy-backend.yml` — Despliegue backend Azure.
- `.github/workflows/deploy-frontend.yml` — Despliegue frontend Azure.
- `.env.example` — Plantilla de variables de entorno.

### Esquema y migraciones (fuente de verdad)
- `database/script_mysql.sql` — Esquema base + datos desarrollo (instalación nueva).
- `database/migracion_*.sql` — Migraciones 1–6 (incrementales, idempotentes).

### Recursos externos
- [Spring Boot 3.5 Reference](https://docs.spring.io/spring-boot/docs/3.5.3/reference/html/)
- [React 19 Documentation](https://react.dev/)
- [Vite 8 Guide](https://vitejs.dev/guide/)
- [Azure App Service Java](https://learn.microsoft.com/azure/app-service/quickstart-java)
- [Azure Storage Static Website](https://learn.microsoft.com/azure/storage/blobs/storage-blob-static-website)
- [SUNAT UBL 2.1 Specification](https://www.sunat.gob.pe/legislacion/ubl21/)
- [iText 5 PDF Generation](https://itextpdf.com/en/products/itext-5)
- [GitHub Actions Workflow Syntax](https://docs.github.com/actions/writing-workflows/workflow-syntax-for-github-actions)

### Capturas de evidencia (anexos sugeridos para `docs/assets/`)
- `ci-green.png` — CI workflow exitoso.
- `deploy-backend.png` — Deploy backend en App Service.
- `deploy-frontend.png` — Deploy frontend en Storage.
- `e2e-verification.png` — Verificación E2E completa (6 checks).
- `docker-compose-healthy.png` — 3 contenedores healthy.
- `frontend-running.png` — Frontend en localhost:5173.
- `backend-swagger.png` — Actuator health 200.

---

**Fin del informe final**

*Documento generado como parte de la entrega final del curso Herramientas de Desarrollo (UTP). Versión 1.0 — Diciembre 2026.*