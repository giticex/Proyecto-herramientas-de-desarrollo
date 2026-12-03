---
marp: true
theme: default
paginate: true
size: 16:9
---

<!-- _class: lead -->

# NovaCommerce
## Plataforma de ventas multi-tienda (SaaS)

**Herramientas de Desarrollo — UTP**

Kiara Padilla · Anelhi Marcos · Ghelytza Arrieta · Adrian Salcedo

---

## El problema

Un negocio pequeño que quiere vender en línea necesita:

- Una tienda y un catálogo
- Cobrar y controlar stock
- Emitir comprobantes válidos

> Montarlo por separado cuesta tiempo, dinero y errores.

---

## La propuesta

**Una plataforma, muchos negocios, datos aislados por tienda.**

- Registro y aprobación de tiendas
- Catálogo, carrito y checkout
- Boletas y facturas con PDF + XML UBL 2.1 + QR
- Dashboard ejecutivo con alertas de stock

---

## Roles y segregación de funciones

| Rol | Puede |
|---|---|
| `ADMIN` | Gestionar su tienda, productos y ventas |
| `CLIENTE` | Comprar y ver sus compras |
| `SOLICITANTE` | Consultar su solicitud |
| `SUPER_ADMIN` | Aprobar o rechazar negocios |

El `ADMIN` **no** opera el punto de venta: oculto en el menú y bloqueado en el router.

---

## Arquitectura de contenedores

```
Navegador ─▶ frontend (nginx :5173) ─/api,/auth─▶ backend (x2 :8080) ─▶ db (MySQL 8)
                  │                                    │
              estáticos React                    red app-net (bridge)
```

- `db` → volumen persistente `mysql_data`
- `backend` → multi-stage Maven → JRE, usuario no-root
- `frontend` → multi-stage Node/Vite → nginx + reverse proxy

---

## Escalabilidad horizontal

```bash
docker compose up -d --scale backend=2   # 2 réplicas
docker compose ps                        # estado y salud
```

- El backend no publica puertos → se puede replicar
- nginx resuelve `backend:8080` y balancea round-robin vía DNS de Docker
- Sesión *stateless* con token Bearer
- Verificado en vivo con **4 réplicas** todas `healthy`

---

## Healthchecks y resiliencia

| Servicio | Healthcheck |
|---|---|
| `db` | `mysqladmin ping` |
| `backend` | `GET /actuator/health` |
| `frontend` | `GET /healthz` |

- `restart: unless-stopped` en los tres servicios
- `depends_on` con `condition: service_healthy`
- nginx usa *resolver* dinámico: no muere si el backend aún no arrancó

---

## Datos y migraciones

- Esquema base: `database/script_mysql.sql`
- Migraciones: `database/migracion_*.sql` (idempotentes)
- El contenedor aplica esquema + migración en el primer arranque
- `ddl-auto=validate`: si el esquema no coincide, **falla rápido**

> Un arranque reproducible vale más que un arranque "que a veces funciona".

---

## Demo: administrador

1. Login `admin` / `123456`
2. Dashboard: ventas de hoy, ingresos, producto estrella, alertas de stock
3. Top 5 productos con unidades y porcentaje
4. Accesos rápidos de gestión

---

## Demo: venta y comprobante

1. Punto de venta (rol vendedor)
2. Descuento de stock
3. Boleta en PDF, XML UBL 2.1 y QR
4. Historial de ventas

---

## Calidad y CI/CD

- Pruebas TDD y suite de backend con MySQL en GitHub Actions
- Pipeline: `verify` backend → lint + tests + build frontend
- Nada llega a `develop` sin CI verde
- Azure: App Service (backend) + Storage static website (frontend)

---

## Resultados

- 3 servicios orquestados en una red propia
- Backend escalable a N réplicas con balanceo real
- Arranque en frío reproducible y documentado
- Healthchecks en toda la pila
- Réplica con 3 comandos: `cp .env.example .env` → `up --build -d` → `ps`

---

<!-- _class: lead -->

# Gracias

**¿Preguntas?**

`docker compose up --build -d`
