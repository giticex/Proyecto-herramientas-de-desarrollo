# Guía de despliegue en Azure

Este documento describe la configuración, variables, secretos y procedimientos para desplegar backend (App Service) y frontend (Storage static website) en Azure. Refleja el estado real de los workflows en `.github/workflows/`.

---

## Variables y secretos de GitHub Actions

Configura en **Settings → Secrets and variables → Actions**.

### Variables de repositorio (públicas, no sensibles)

| Nombre | Valor ejemplo | Uso |
|--------|---------------|-----|
| `AZURE_WEBAPP_NAME` | `app-proyecto-scr41ad` | Nombre del App Service (backend). Lo usan `deploy-backend.yml` y `deploy-frontend.yml` (para CORS). |
| `VITE_API_URL` | `https://app-proyecto-scr41ad.azurewebsites.net` | URL pública del backend. Se inyecta en el build del frontend (`VITE_API_URL`). Debe empezar por `https://` y **no** terminar en `/`. |

### Secretos (sensibles)

| Nombre | Qué es | Dónde se usa |
|--------|--------|--------------|
| `AZURE_WEBAPP_PUBLISH_PROFILE` | XML descargado de **App Service → Get publish profile** | `deploy-backend.yml` (paso `azure/webapps-deploy@v3`) |
| `AZURE_STORAGE_CONNECTION_STRING` | Connection string de la Storage Account `stproyscr41ad` (clave `key1` o `key2`) | `deploy-frontend.yml` (paso `azure/CLI@v2` para `az storage blob upload-batch`) |

> **No pongas nunca** contraseñas de BD, tokens, claves maestras ni publish profiles en variables de repositorio. Solo en **Secrets**.

---

## Configuración de App Service (backend)

En **App Service → Configuration → Application settings** define:

| Nombre | Valor | Notas |
|--------|-------|-------|
| `DB_HOST` | `mysql-<nombre>.mysql.database.azure.com` | Host de Azure Database for MySQL (flexible server). |
| `DB_PORT` | `3306` | Puerto MySQL. |
| `DB_NAME` | `proyecto` | Nombre de la base. |
| `DB_USER` | `<usuario>@<servidor>` | Formato usuario@servidor para Azure MySQL. |
| `DB_PASSWORD` | `<clave-bd>` | **Secreto**. Nunca en variables de repo. |
| `PORT` | `8080` | Lo inyecta Azure; la app lo usa via `server.port=${PORT:8080}`. |
| `APP_TOKEN_SECRETO` | `<secreto-largo-aleatorio>` | Firma de tokens JWT. **Secreto**. Mínimo 32 chars. |
| `APP_TOKEN_EXPIRACION_MINUTOS` | `120` | Expiración tokens. |
| `APP_CORS_ORIGINS` | `https://stproyscr41ad.z47.web.core.windows.net,https://<dominio-personalizado>` | Orígenes permitidos. **Debe incluir el endpoint del Storage static website**. Sin barra final. |
| `APP_MAESTRO_CORREO` | `<correo-maestro>` | **Solo para aprovisionamiento inicial**. Ver sección "Master account". Quitar tras crear la cuenta. |
| `APP_MAESTRO_CLAVE` | `<clave-maestra>` | **Solo para aprovisionamiento inicial**. Mínimo 12 chars. Quitar tras crear la cuenta. |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | `validate` | **Producción: siempre `validate`**. Solo pon `update` temporalmente para aprovisionar maestro (ver abajo) y vuelve a `validate` inmediatamente. |

> **Connection string JDBC** no se configura aquí: la arma la app con `spring.datasource.url=jdbc:mysql://${DB_HOST}:${DB_PORT}/${DB_NAME}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8` (ver `application.properties`).

### App Service: General settings

- **Stack:** Java 17 / Java SE (builtin)
- **Startup command:** (vacío, usa el `ENTRYPOINT` del JAR)
- **HTTPS Only:** On
- **Minimum TLS Version:** 1.2
- **Always On:** On (evita cold starts en plan básico)
- **Health check path:** `/actuator/health` (configurado en workflow deploy)

---

## Aprovisionamiento de la cuenta maestra (SUPER_ADMIN)

La cuenta maestra se crea **una sola vez** al primer arranque del backend si existen `APP_MAESTRO_CORREO` y `APP_MAESTRO_CLAVE`. Lo implementa `MaestroInicial.java` (ApplicationRunner).

### Procedimiento

1. **Backup** de la base de producción (ver `docs/migraciones.md`).
2. En App Service → Configuration, añade **temporalmente**:
   - `APP_MAESTRO_CORREO` = `<correo-maestro>` (ej. `maestro-vista@ejemplo.test`)
   - `APP_MAESTRO_CLAVE` = `<clave-maestra>` (mín. 12 chars, ej. `ClaveMaestra123!`)
   - `SPRING_JPA_HIBERNATE_DDL_AUTO` = `update` *(solo si la migración 6 no se aplicó aún; si ya está, déjalo en `validate`)*
3. **Save** → la app reinicia.
4. Verifica en logs de App Service (Log stream):
   ```
   Maestro aprovisionado: maestro-vista@ejemplo.test (SUPER_ADMIN)
   ```
   O consulta en MySQL:
   ```sql
   SELECT u.usuario, u.id_rol, u.id_tienda, p.correo
   FROM usuario u JOIN persona p ON p.id_persona = u.id_persona
   WHERE u.id_rol = 'SUPER_ADMIN';
   ```
   Debe devolver 1 fila con `id_tienda = NULL`.
5. **Inmediatamente** quita las tres variables (`APP_MAESTRO_CORREO`, `APP_MAESTRO_CLAVE`, `SPRING_JPA_HIBERNATE_DDL_AUTO` si la cambiaste) y **Save** → reinicio.
6. Confirma que la app arranca con `validate` y salud 200 en `/actuator/health`.

### Comportamiento idempotente

- Si la cuenta ya existe (mismo correo), **no la duplica** ni cambia la contraseña.
- La contraseña se guarda como **BCrypt** (Spring Security `PasswordEncoder`).
- La cuenta queda con `id_tienda = NULL` (no pertenece a ninguna tienda).
- **Las variables NO rotan la contraseña**: si ya existe el usuario, se ignora el aprovisionamiento.

### Baja / retiro de la cuenta maestra

No hay UI para borrarla. Para retirar acceso:
1. Cambia la contraseña en BD (genera BCrypt nuevo) o pon `id_rol = 'CLIENTE'`.
2. O elimina la fila de `usuario` (cuidado: `persona` queda huérfana).
3. No hace falta redeploy: el token firmado con el secreto actual seguirá válido hasta expirar (120 min por defecto).

---

## Despliegue y verificación (comandos)

### Desplegar backend (manual / workflow_dispatch)

```bash
# Desde la raíz del repo, rama develop (o main)
gh workflow run deploy-backend.yml --ref develop
# O push a develop con cambios en spring-backend/**
```

### Desplegar frontend (manual / workflow_dispatch)

```bash
gh workflow run deploy-frontend.yml --ref develop
# O push a develop con cambios en frontend-react/**
```

### Verificación end-to-end tras merge a `develop`

```bash
API=https://app-proyecto-scr41ad.azurewebsites.net
WEB=https://stproyscr41ad.z47.web.core.windows.net
SHA=$(git rev-parse origin/develop)

# 1. Frontend sirve index.html
curl -s -o /dev/null -w "%{http_code}\n" "$WEB/"                  # → 200

# 2. version.json coincide con el SHA del merge
curl -s "$WEB/version.json"                                       # → { "commit": "<SHA>", ... }

# 3. Backend health y conexión BD
curl -s -o /dev/null -w "%{http_code}\n" "$API/actuator/health"  # → 200
curl -s -o /dev/null -w "%{http_code}\n" "$API/roles"             # → 200 (datos MySQL)

# 4. Endpoint público de solicitudes: 400 (validación), NO 401
curl -s -o /dev/null -w "%{http_code}\n" -X POST "$API/api/solicitudes" \
  -H "Content-Type: application/json" -d '{}'                     # → 400

# 5. Endpoint maestro: 401 sin token (protegido por SUPER_ADMIN)
curl -s -o /dev/null -w "%{http_code}\n" "$API/api/solicitudes/maestro"  # → 401

# 6. CORS preflight desde el origen del frontend
curl -s -i -X OPTIONS "$API/api/auth/login" \
  -H "Origin: $WEB" -H "Access-Control-Request-Method: POST" | head -1  # → 200
```

**Criterios de éxito:**
- Todos los códigos HTTP coinciden.
- `version.json` trae el SHA exacto del merge (trazabilidad real).
- `POST /api/solicitudes` devuelve 400 → el JAR desplegado incluye la feature `b6da062` (solicitudes públicas).
- `/roles` devuelve 200 → conexión MySQL intacta.
- Preflight CORS incluye `Access-Control-Allow-Origin: <origen-frontend>`.

---

## Sincronizar `main` (tras E2E verde)

`main` debe ser ancestro directo de `develop` (fast-forward):

```bash
git checkout main
git merge --ff-only origin/develop
git push origin main
```

Esto registra los workflows en la rama por defecto y habilita **Run workflow** (`workflow_dispatch`) en la UI de Actions.

### Etiquetar versión

```bash
git tag -a v0.1.2 -m "primer deploy verificado por Actions"
git push origin v0.1.2
```

---

## Limitación conocida: rutas profundas en Storage static website

El endpoint estático de Azure Storage (`$web`) **devuelve HTTP 404** en rutas como `/login`, `/tienda/mi-tienda`, `/admin`, etc., aunque el body sea `index.html` (el SPA pinta bien en el navegador).

- **Causa:** Storage static website no soporta fallback a `index.html` para rutas que no existen como blobs.
- **No se arregla** con configuración de Storage (no hay `rewrite` ni `spa fallback`).
- **Workarounds:**
  - Azure Front Door / CDN con regla de reescritura (`/*` → `/index.html`).
  - Migrar a **Azure Static Web Apps** (soporta SPA nativo, pero no disponible en la suscripción/región actual).
- **Impacto:** No bloquea el deploy. El usuario ve la app funcionando; los 404 solo aparecen en `curl`/monitoreo sintético. Se documenta como limitación conocida.

---

## Limpieza pendiente (estado actual)

Tras el aprovisionamiento del maestro (`maestro-vista@ejemplo.test` / `SUPER_ADMIN` / `id_tienda=NULL`):

- [ ] Quitar `APP_MAESTRO_CORREO` y `APP_MAESTRO_CLAVE` de App Service Configuration.
- [ ] Confirmar `SPRING_JPA_HIBERNATE_DDL_AUTO=validate` (actualmente está en `update` temporal).
- [ ] Verificar que `/actuator/health` sigue 200 tras reinicio.
- [ ] Ejecutar E2E completo (ver sección "Verificación end-to-end").

---

## Referencia rápida: archivos de workflow

| Archivo | Qué despliega | Dispara en |
|---------|---------------|------------|
| `.github/workflows/ci.yml` | Solo tests (backend + frontend) | Push a `main`, `develop`, `SCRUM-*`; PR a `main`, `develop`, `release/*` |
| `.github/workflows/deploy-backend.yml` | Backend → App Service | Push a `develop`, `release/*`, `main` con cambios en `spring-backend/**`; `workflow_dispatch` |
| `.github/workflows/deploy-frontend.yml` | Frontend → Storage `$web` | Push a `develop`, `release/*`, `main` con cambios en `frontend-react/**`; `workflow_dispatch` |

> **Importante:** Cada merge a `develop` **despliega automáticamente a producción** (backend y frontend). El PR a `develop` es la última barrera: CI debe estar verde y los secretos/variables deben existir.