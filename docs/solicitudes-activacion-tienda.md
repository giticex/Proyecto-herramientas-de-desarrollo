# Solicitud y activación de una tienda

La aplicación ofrece una demo interactiva en `/demo`. La demo usa estado temporal del navegador y no registra ventas, cambia inventario real ni genera comprobantes fiscales.

---

## Flujo completo: Register → Approve → Enter

```mermaid
sequenceDiagram
    participant S as Solicitante (público)
    participant M as Maestro (SUPER_ADMIN)
    participant API as Backend
    participant DB as MySQL

    S->>API: POST /api/solicitudes (datos negocio, 2 teléfonos, DNI-4, slug)
    API->>DB: INSERT solicitud_tienda (estado=PENDIENTE, rol=SOLICITANTE)
    API-->>S: 201 + id_solicitud

    S->>WEB: /solicitud-tienda (ve estado PENDIENTE)
    M->>WEB: /admin/login → /maestro/solicitudes
    M->>API: GET /api/solicitudes/maestro (Bearer token SUPER_ADMIN)
    API-->>M: Lista de solicitudes

    alt Requiere datos
        M->>API: PUT /api/solicitudes/maestro/{id} {estado: REQUIERE_DATOS, respuesta: "..."}
        API->>DB: UPDATE solicitud_tienda
        S->>WEB: /solicitud-tienda (ve REQUIERE_DATOS + mensaje)
        S->>API: POST /api/solicitudes/mia/respuesta {respuesta: "..."}
        API->>DB: UPDATE solicitud_tienda (estado=PENDIENTE)
    end

    M->>API: PUT /api/solicitudes/maestro/{id} {estado: APROBADA}
    API->>DB: INSERT tienda, UPDATE usuario (id_tienda, id_rol=ADMIN)
    API-->>M: 200 + datos tienda creada

    S->>WEB: /solicitud-tienda (botón Actualizar → ve APROBADA)
    S->>WEB: Click "Configurar mi tienda" → /admin/login (mismo correo/clave)
    S->>API: POST /auth/login (ahora con rol ADMIN + id_tienda)
    API-->>S: Token con tienda propia
    S->>WEB: /admin (dashboard), /admin/marca, /admin/productos, /admin/facturacion
    S->>WEB: PUT /tiendas/{slug}/publicacion {publicada: true} → catálogo público
```

---

## Preparación en MySQL 8

1. Haz un respaldo verificable. Para una base existente aplica, en este orden, las migraciones de ventas por tienda, facturación por tienda y solicitudes. Prueba primero en una copia.
2. Para instalaciones nuevas usa la carga inicial del proyecto (`database/script_mysql.sql`). Evita ejecutarla sobre bases existentes, ya que incluye limpieza de tablas.
3. Arranca Spring Boot con la conexión a la copia y `spring.jpa.hibernate.ddl-auto=validate`. Mantén la inicialización SQL automática desactivada.
4. **Aprovisionamiento de la primera cuenta maestra (SUPER_ADMIN):**
   - Define `APP_MAESTRO_CORREO` y `APP_MAESTRO_CLAVE` **solo en el entorno privado** (App Service Configuration → Application settings, GitHub Actions Secrets, o `.env` local). **Nunca** en variables de repositorio ni en el frontend.
   - Usa un correo dedicado (ej. `<correo-maestro>`) y una contraseña de al menos 12 caracteres (ej. `<clave-maestra>`).
   - Si la migración 6 (`migracion_solicitudes_tienda.sql`) **no se ha aplicado aún**, pon temporalmente `SPRING_JPA_HIBERNATE_DDL_AUTO=update` para que Hibernate cree la tabla `solicitud_tienda` y los roles `SOLICITANTE`/`SUPER_ADMIN`. Si la migración ya está aplicada, déjalo en `validate`.
   - Arranca el backend. Al primer inicio, `MaestroInicial` (ApplicationRunner) detecta las variables y llama a `AuthServiceImpl.aprovisionarMaestro()`.
   - **Comportamiento idempotente:** Si la cuenta ya existe (mismo correo), **no se duplica ni rota la contraseña**. Se conserva el hash BCrypt existente. Las variables solo sirven para la **creación inicial**.
   - Verifica en logs: `Maestro aprovisionado: <correo-maestro> (SUPER_ADMIN)` o consulta:
     ```sql
     SELECT u.usuario, u.id_rol, u.id_tienda, p.correo
     FROM usuario u JOIN persona p ON p.id_persona = u.id_persona
     WHERE u.id_rol = 'SUPER_ADMIN';
     -- Debe devolver 1 fila con id_tienda = NULL
     ```
   - **Inmediatamente después:** elimina `APP_MAESTRO_CORREO`, `APP_MAESTRO_CLAVE` y (si lo cambiaste) `SPRING_JPA_HIBERNATE_DDL_AUTO` del entorno. La app reinicia con `validate`.
5. Arranca `frontend-react` con `npm ci` y `npm run dev`. Usa una ventana de incógnito o un perfil de navegador distinto para cada una de las dos cuentas (solicitante y maestro).

---

## Demostración paso a paso

1. Visita la página pública, abre la demo e intenta agregar y vender un producto.
2. En **Crear mi tienda** completa los datos ficticios, indica dos celulares de prueba distintos y confirma la tarjeta ficticia incorporada. No se introducen datos bancarios ni se realiza un cobro.
3. El solicitante ve su estado en `/solicitud-tienda`. El maestro entra por el login común (`/admin/login`) y revisa la bandeja en `/maestro/solicitudes`.
4. Si el maestro solicita información, el solicitante puede responder en la misma pantalla (`POST /api/solicitudes/mia/respuesta`). Una aprobación crea la tienda privada, actualiza el rol de la cuenta existente a `ADMIN` y asigna `id_tienda`.
5. El solicitante pulsa **Actualizar** y, tras la aprobación, **Configurar mi tienda**. Inicia sesión con el **mismo correo y contraseña** (ahora con rol `ADMIN`). Puede preparar su marca e inventario y publicar voluntariamente el catálogo (`PUT /tiendas/{slug}/publicacion`).
6. Comprueba que la URL pública `/tienda/{slug}` muestra una tienda inexistente hasta publicar. Tiendas que ya existían quedan publicadas tras migrar (campo `tienda.publicada` default `TRUE`).

La bandeja se actualiza desde el botón **Actualizar**. El sistema conserva la referencia simulada, dos teléfonos de contacto y los últimos cuatro dígitos del DNI. El DNI no se contrasta con un proveedor de identidad, los teléfonos no actúan como factor de autenticación y no se envían correos.

---

## Variables de entorno involucradas

| Variable | Dónde | Propósito | Rotación |
|----------|-------|-----------|----------|
| `APP_MAESTRO_CORREO` | App Service / `.env` / GitHub Secret (solo deploy) | Correo de la primera cuenta `SUPER_ADMIN` | **No**: solo creación inicial |
| `APP_MAESTRO_CLAVE` | App Service / `.env` / GitHub Secret (solo deploy) | Contraseña maestra (mín. 12 chars) | **No**: solo creación inicial |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | App Service / `.env` | `update` temporal si falta migración 6; si no, `validate` | Quitar tras aprovisionar |

> **Importante:** Estas variables **no rotan la contraseña**. Si la cuenta maestra ya existe, el aprovisionamiento es no-op. Para cambiar la clave, genera un nuevo BCrypt en BD o usa el flujo de "olvidé contraseña" (no implementado aún: TODO).

---

## Endpoints clave del flujo

| Acción | Método + Ruta | Rol | Descripción |
|--------|---------------|-----|-------------|
| Crear solicitud | `POST /api/solicitudes` | Público | Registra negocio, slug, 2 teléfonos, DNI-4 |
| Ver mi solicitud | `GET /api/solicitudes/mia` | `SOLICITANTE` | Estado, mensaje del maestro, botón responder |
| Responder | `POST /api/solicitudes/mia/respuesta` | `SOLICITANTE` | Envía información adicional |
| Bandeja maestro | `GET /api/solicitudes/maestro` | `SUPER_ADMIN` | Lista paginada con filtros |
| Aprobar/Rechazar | `PUT /api/solicitudes/maestro/{id}` | `SUPER_ADMIN` | `{estado: "APROBADA"\|"RECHAZADA", respuesta?}` |
| Publicar tienda | `PUT /tiendas/{slug}/publicacion` | `ADMIN` | `{publicada: true\|false}` |

---

## Notas de implementación (para desarrolladores)

- **Tabla `solicitud_tienda`** (migración 6): `estado` ∈ `PENDIENTE`, `REQUIERE_DATOS`, `APROBADA`, `RECHAZADA`. Único por `id_usuario` (una solicitud por cuenta) y por `slug`.
- **Rol `SOLICITANTE`**: solo accede a `/api/solicitudes/mia*`. No ve catálogo ni panel admin.
- **Rol `SUPER_ADMIN`**: accede a `/api/solicitudes/maestro*`. `id_tienda = NULL`.
- **Aprobación** (`SolicitudService.aprobar`): transaccional → crea `tienda`, crea `persona` si no existe, actualiza `usuario` (set `id_tienda`, `id_rol=ADMIN`), devuelve `id_tienda` creado.
- **Seguridad**: `SecurityConfig` protege `/api/solicitudes/maestro/**` con `.hasRole("SUPER_ADMIN")` y `/api/solicitudes/mia/**` con `.hasRole("SOLICITANTE")`. `POST /api/solicitudes` es `.permitAll()`.
- **Frontend**: `PanelSolicitud.jsx` (solicitante) y ruta `/maestro/solicitudes` (maestro) consumen estos endpoints. El botón "Actualizar" hace refetch de `GET /api/solicitudes/mia` o `GET /api/solicitudes/maestro`.

---

## Limitaciones conocidas / TODOs

- [ ] No hay envío de correo real (simulado en demo).
- [ ] No hay flujo "olvidé contraseña" para maestro ni solicitante.
- [ ] No hay UI para revocar/borrar cuenta maestra (solo BD manual).
- [ ] DNI y teléfonos son declarativos, no verificados.
- [ ] Storage static website devuelve 404 en rutas profundas (`/maestro/solicitudes`, `/solicitud-tienda`); el SPA pinta bien pero monitoreo sintético verá 404. Ver [Despliegue en Azure → Limitación conocida](despliegue-azure.md#limitación-conocida-rutas-profundas-en-storage-static-website).