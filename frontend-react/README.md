# Frontend React — Plataforma multi-tienda (SaaS)

SPA en **React 19 + Vite 8** servida por **nginx 1.27** en contenedor. Consume la API REST del backend Spring Boot.

---

## Scripts disponibles

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Levanta servidor de desarrollo Vite (HMR) en `http://localhost:5173`. |
| `npm run build` | Compila bundle de producción en `dist/` (incrusta `VITE_API_URL`). |
| `npm run preview` | Sirve `dist/` localmente con Vite preview para validar build. |
| `npm run lint` | Ejecuta **Oxlint** (rápido, compatible ESLint) sobre `src/` y `test/`. |

---

## Variables de entorno

| Variable | Por defecto | Descripción |
|----------|-------------|-------------|
| `VITE_API_URL` | `http://localhost:8080` | **URL pública del backend** que usa el navegador para llamar a la API. Se incrusta en el bundle al compilar (`npm run build`). En Docker se pasa como `ARG`/`ENV` en el `Dockerfile`. |

> **Importante:** `VITE_API_URL` **no** es una variable de runtime del contenedor nginx. Es una variable de **build-time** de Vite. Cambiarla requiere recompilar (`npm run build`) y redeploy.

### Archivos de entorno

- `.env.example` — Plantilla (versionada).
- `.env` — Copia local con valores reales (ignorado por `.gitignore`).

```bash
cp .env.example .env   # Linux/macOS
copy .env.example .env # Windows
```

---

## Estructura del proyecto

```
frontend-react/
├── public/                 # Assets estáticos servidos tal cual
│   └── vite.svg
├── src/
│   ├── api/                # Cliente API (fetch wrappers, interceptores)
│   ├── components/         # Componentes UI reutilizables
│   ├── contexts/           # Estado global (Zustand stores)
│   ├── hooks/              # Custom hooks
│   ├── layouts/            # Layouts de página (Admin, Tienda, Auth)
│   ├── pages/              # Páginas / vistas (rutas)
│   ├── router/             # Configuración React Router v7
│   ├── styles/             # CSS global, variables, utilidades
│   ├── utils/              # Helpers (formato, validación, fechas)
│   ├── App.jsx             # Componente raíz
│   └── main.jsx            # Punto de entrada (hydration)
├── test/                   # Tests unitarios (node:test)
│   ├── busquedaCatalogo.test.js
│   ├── clienteSesion.test.js
│   └── filtrosCatalogo.test.js
├── dist/                   # Build de producción (generado, no versionado)
├── Dockerfile              # Multi-stage: build Vite → nginx
├── nginx.conf              # Config nginx: SPA fallback, cache, healthz
├── package.json
├── package-lock.json
├── vite.config.js
└── .oxlintrc.json
```

---

## Rutas principales (React Router v7)

| Ruta | Vista | Acceso |
|------|-------|--------|
| `/` | Landing de la plataforma | Público |
| `/demo` | Demo interactiva (estado temporal) | Público |
| `/solicitud-tienda` | Estado de mi solicitud | `SOLICITANTE` |
| `/maestro/solicitudes` | Bandeja de solicitudes | `SUPER_ADMIN` |
| `/admin/login` | Login administración | Público |
| `/registro-tienda` | Registro de negocio (público) | Público |
| `/admin` | Dashboard admin | `ADMIN` |
| `/admin/marca` | Marca de la tienda | `ADMIN` |
| `/admin/productos` | Gestión de productos | `ADMIN` |
| `/admin/ventas` | Historial de ventas | `ADMIN` |
| `/admin/facturacion` | Emisor y series | `ADMIN` |
| `/tienda/:slug` | Catálogo público | Público |
| `/tienda/:slug/login` | Login/registro comprador | Público |
| `/tienda/:slug/carrito` | Carrito | Público |
| `/tienda/:slug/checkout` | Checkout | `CLIENTE` |
| `/tienda/:slug/confirmacion` | Confirmación de compra | `CLIENTE` |
| `/tienda/:slug/mis-compras` | Historial del comprador | `CLIENTE` |

---

## Docker

### Build manual

```bash
# Desde frontend-react/
docker build -t proyecto-frontend --build-arg VITE_API_URL=https://api.midominio.com .
```

### Con docker-compose (desde la raíz del repo)

```bash
docker compose up --build -d frontend
# Sirve en http://localhost:5173
```

**Dockerfile (multi-stage):**
1. **Build** (`node:22-alpine`): `npm ci` → `npm run build` (incrusta `VITE_API_URL`).
2. **Runtime** (`nginx:1.27-alpine`): copia `dist/` a `/usr/share/nginx/html`, usa `nginx.conf`.

**nginx.conf** incluye:
- `try_files $uri $uri/ /index.html` → SPA fallback (recargar `/admin/login` funciona).
- `/assets/` → `Cache-Control: public, max-age=31536000, immutable`.
- `/healthz` → `200 OK` (healthcheck Docker).

---

## Pruebas y calidad

```bash
# Instalar dependencias (una vez)
npm ci

# Lint (Oxlint)
npm run lint

# Tests unitarios (node:test nativo, Node 22+)
node --test "test/*.test.js"

# Build de producción
npm run build

# Validar build localmente
npm run preview
```

**Tests actuales (3 archivos):**
- `busquedaCatalogo.test.js` — Búsqueda y paginación de catálogo.
- `filtrosCatalogo.test.js` — Filtros por marca, precio, stock.
- `clienteSesion.test.js` — Persistencia de sesión de cliente (Zustand + localStorage).

> **Nota:** El glob `"test/*.test.js"` (con comillas) evita el problema de Node 24 donde `node --test test/` trata el directorio como módulo.

---

## Despliegue en Azure (Storage Static Website)

El workflow `.github/workflows/deploy-frontend.yml` ejecuta en cada push a `develop`/`main` con cambios en `frontend-react/**`:

1. `npm ci` → `npm run lint` → `node --test "test/*.test.js"` → `npm run build`.
2. Inyecta `VITE_API_URL` desde variable de repositorio (validada: `https://`, sin barra final).
3. Escribe `dist/version.json` con `{ commit, ref, builtAt }`.
4. `az storage blob upload-batch`:
   - `assets/*` → `public, max-age=31536000, immutable` (1 año).
   - Raíz (`index.html`, `version.json`, etc.) → `no-cache` (siempre revalidar).

**URL productiva:** https://stproyscr41ad.z47.web.core.windows.net

**Verificación:**
```bash
curl -s https://stproyscr41ad.z47.web.core.windows.net/version.json
# { "commit": "<SHA>", "ref": "refs/heads/develop", "builtAt": "..." }
```

**Limitación conocida:** Storage static website devuelve **HTTP 404** en rutas profundas (`/login`, `/tienda/...`, `/maestro/solicitudes`) aunque el body sea `index.html` y el SPA renderice bien en navegador. No se arregla con configuración de Storage; requiere Front Door/CDN o Static Web Apps. Ver `docs/despliegue-azure.md#limitación-conocida-rutas-profundas-en-storage-static-website`.

---

## Dependencias principales

| Paquete | Uso |
|---------|-----|
| `react` / `react-dom` | 19 — UI, concurrent features |
| `react-router-dom` | 7 — Routing declarativo, lazy loading |
| `zustand` | 5 — Estado global simple (stores) |
| `recharts` | 3 — Gráficos SVG (dashboard) |
| `lucide-react` | 1.61 — Iconos consistentes, tree-shakeable |
| `vite` | 8 — Build, HMR, ES modules |
| `oxlint` | 1.88 — Lint rápido (Rust), compatible ESLint |

---

## Convenciones de código

- **Componentes:** PascalCase (`ProductoCard.jsx`), un componente por archivo.
- **Hooks:** `use` prefix (`useAuth.js`, `useTienda.js`).
- **Stores Zustand:** `use<Nombre>Store.js` en `src/contexts/`.
- **API:** Funciones en `src/api/` que devuelven `Promise<Response>` + helpers de error.
- **Estilos:** CSS Modules o CSS global con variables (`:root` en `src/styles/variables.css`).
- **Imports:** Alias `@/` → `src/` (configurado en `vite.config.js`).

---

## Desarrollo local sin Docker

```bash
cd frontend-react
npm ci
npm run dev
# Abre http://localhost:5173
# Requiere backend corriendo en http://localhost:8080 (o ajusta VITE_API_URL en .env)
```

---

## Troubleshooting

| Problema | Solución |
|----------|----------|
| `npm run build` falla por `VITE_API_URL` | Verifica que `.env` existe y `VITE_API_URL` es URL válida (http/https). |
| Recargar en `/admin/login` da 404 | En Docker: nginx.conf tiene `try_files ... /index.html`. En dev: Vite HMR lo maneja. |
| CORS error en consola | Backend debe tener `APP_CORS_ORIGINS` incluyendo `http://localhost:5173` (dev) u origen de producción. |
| Tests fallan con "test directory as module" | Usa `node --test "test/*.test.js"` (con comillas y glob). |
| Oxlint reporta errores en `node_modules` | Verifica `.oxlintrc.json` tiene `"ignorePatterns": ["node_modules", "dist"]`. |

---

## Enlaces relacionados

- [README raíz del proyecto](../README.md)
- [Despliegue en Azure](../docs/despliegue-azure.md)
- [Solicitud y activación de tienda](../docs/solicitudes-activacion-tienda.md)
- [Facturación por tienda](../docs/facturacion-por-tienda.md)
- [Migraciones de BD](../docs/migraciones.md)
- [Informe final](../docs/informe-final.md)