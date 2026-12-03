# Guion de exposición — Plataforma de ventas multi-tienda (SaaS)

**Duración objetivo:** 15 minutos + 5 de preguntas.
**Formato:** 12 diapositivas. El archivo [`diapositivas.md`](diapositivas.md) es la presentación
en Markdown (se puede abrir con Marp/VS Code o exportar a PDF), y este documento es el guion
palabra por palabra con el reparto de tiempos.

| # | Diapositiva | Responsable | Tiempo |
|---|---|---|---|
| 1 | Portada y equipo | Todos | 0:30 |
| 2 | Problema y propuesta de valor | Kiara | 1:30 |
| 3 | Alcance funcional y roles | Kiara | 1:30 |
| 4 | Arquitectura de contenedores | Ghelytza | 2:00 |
| 5 | Escalabilidad horizontal y balanceo | Ghelytza | 1:30 |
| 6 | Modelo de datos y migraciones | Adrian | 1:30 |
| 7 | Demo guiada: registro y catálogo | Anelhi | 2:00 |
| 8 | Demo guiada: venta y comprobante | Anelhi | 1:30 |
| 9 | Calidad: TDD y CI/CD | Adrian | 1:30 |
| 10 | Despliegue en Azure | Ghelytza | 1:00 |
| 11 | Resultados y métricas | Kiara | 0:45 |
| 12 | Retos, aprendizajes y cierre | Todos | 0:45 |

---

## 1. Portada (0:30)

> "Buenos días. Somos el equipo de **NovaCommerce**, una plataforma SaaS multi-tienda.
> Yo soy *[nombre]* y hoy les presentamos cómo cualquier negocio puede vender en línea,
> facturar electrónicamente y operar con roles separados, todo desplegado en contenedores."

## 2. Problema y propuesta de valor (1:30)

> "Un negocio pequeño que quiere vender en línea enfrenta tres barreras: montar una tienda,
> emitir comprobantes válidos y administrar su inventario. Lo que hacemos es darle las tres
> en una sola plataforma: se registra, el maestro aprueba su tienda y en minutos tiene
> catálogo, carrito, checkout y boletas con PDF y XML UBL 2.1."

**Mensaje clave:** una plataforma, muchos negocios, datos aislados por tienda.

## 3. Alcance funcional y roles (1:30)

> "Tenemos cuatro roles. `ADMIN` gestiona su tienda; `CLIENTE` compra; `SOLICITANTE`
> consulta el estado de su solicitud; y `SUPER_ADMIN` aprueba o rechaza negocios.
> La segregación es real: el administrador **no** opera el punto de venta, y esa ruta
> está bloqueada tanto en el menú como en el router."

**Mensaje clave:** seguridad por rol en UI, router y backend.

## 4. Arquitectura de contenedores (2:00)

> "Son tres servicios en una red bridge propia, `app-net`.
> `db` es MySQL 8 con un volumen persistente `mysql_data`.
> `backend` es Spring Boot, construido en dos etapas: Maven compila y el runtime es solo JRE,
> con usuario no-root.
> `frontend` también es multi-stage: Node compila con Vite y nginx sirve los estáticos.
> nginx además hace de **reverse proxy**: el navegador solo conoce el puerto 5173 y
> nginx resuelve `backend:8080` dentro de la red.
> Los tres servicios tienen healthcheck y `restart: unless-stopped`."

**Apoyo visual:** diagrama de la diapositiva 4 + salida de `docker compose ps`.

## 5. Escalabilidad horizontal y balanceo (1:30)

> "El backend no publica puertos: eso permite replicarlo. Con
> `docker compose up -d --scale backend=2` tenemos dos instancias, y el DNS interno de
> Docker devuelve ambas IPs, así que nginx reparte round-robin. En la demo lo llevamos a
> cuatro réplicas y verificamos que el servicio sigue respondiendo `healthy`.
> La sesión es stateless: token Bearer, sin estado en memoria compartida."

**Demo en vivo:** `docker compose ps` y `getent hosts backend`.

## 6. Modelo de datos y migraciones (1:30)

> "El esquema vive en `database/script_mysql.sql` y las migraciones en `database/migracion_*.sql`.
> El contenedor aplica el esquema y la migración idempotente de solicitudes en el primer
> arranque del volumen. Como usamos `ddl-auto=validate`, si el esquema no coincide el
> backend falla rápido en lugar de corromper datos."

**Mensaje clave:** trazabilidad del esquema y arranque reproducible.

## 7. Demo: registro y catálogo (2:00)

> "Entro como `admin` / `123456`. Este es el dashboard ejecutivo: ventas de hoy, ingresos
> del mes, producto estrella y alertas de stock, más el top 5 de productos.
> Desde el sidebar gestiono marca, productos y facturación."

**Checklist:** login → dashboard → productos → crear producto → ver catálogo público.

## 8. Demo: venta y comprobante (1:30)

> "Registro una venta desde el punto de venta, descuento stock y emito el comprobante.
> El PDF y el XML UBL 2.1 se generan con iText y quedan disponibles con QR."

**Checklist:** venta → boleta PDF → XML → historial.

## 9. Calidad: TDD y CI/CD (1:30)

> "Tenemos pruebas TDD iniciales y una suite de backend con MySQL en servicios de GitHub
> Actions. El pipeline corre `verify` del backend, lint, tests y build del frontend.
> Nada llega a `develop` sin CI verde."

## 10. Despliegue en Azure (1:00)

> "En la nube, el backend va a App Service y el frontend a un Storage static website,
> con workflows separados que publican en cada merge a `develop` y dejan trazabilidad
> por SHA en `version.json`."

## 11. Resultados y métricas (0:45)

> "Tres contenedores, backend escalable a N réplicas, arranque en frío reproducible,
> healthchecks en toda la pila y documentación de réplica con comandos exactos."

## 12. Retos, aprendizajes y cierre (0:45)

> "Los retos fueron la coherencia del esquema entre migraciones, el arranque de nginx
> cuando el backend aún no existe (lo resolvimos con resolver dinámico) y la separación
> de roles. Aprendimos que la infraestructura se prueba ejecutándola, no solo escribiéndola.
> Gracias, quedamos atentos a sus preguntas."

---

## Preguntas frecuentes del jurado

| Pregunta | Respuesta corta |
|---|---|
| ¿Por qué nginx y no publicar el backend? | Un único origen evita CORS y permite balancear entre réplicas sin cambiar el cliente. |
| ¿Qué pasa si cae una réplica? | El healthcheck la marca `unhealthy`; el DNS deja de enrutarle tráfico y nginx usa las sanas. |
| ¿Los datos sobreviven a `down`? | Sí, `mysql_data` es un volumen nombrado; solo `down -v` los borra. |
| ¿Dónde están las credenciales? | En `.env` (no versionado); `.env.example` documenta las variables. |
| ¿Cómo replico todo? | `cp .env.example .env` y `docker compose up --build -d`. |
