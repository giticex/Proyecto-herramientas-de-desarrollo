# Guía de migraciones de base de datos

Este documento describe el orden, procedimientos y precauciones para aplicar migraciones al esquema MySQL del proyecto. El código es la fuente de verdad: los archivos SQL en `database/` definen el estado real.

---

## Orden de migraciones (acumulativo)

| Orden | Archivo | Qué añade | Dependencia |
|-------|---------|-----------|-------------|
| 0 | `database/script_mysql.sql` | Esquema base + datos de desarrollo (tienda demo, usuarios ADMIN, productos, ventas de ejemplo) | Instalación nueva |
| 1 | `database/migracion_roles.sql` | Tabla `rol`, FK `id_rol` en `usuario` y `cliente`, roles `ADMIN`, `CLIENTE` | Base 0 |
| 2 | `database/migracion_venta_tienda.sql` | Columna `id_tienda` en `venta`, FK e índice | Base 0 |
| 3 | `database/migracion_facturacion_por_tienda.sql` | Tablas `emisor_tienda`, `correlativo_emisor`, columnas fiscales en `venta`/`detalle_venta` | Migración 2 |
| 4 | `database/migracion_facturacion_sunat.sql` | Columnas UBL 2.1, tabla `correlativo`, parámetros emisor, catálogo productos | Migración 3 |
| 5 | `database/migracion_sku_productos.sql` | Columna `sku` en `producto` + UNIQUE `(id_tienda, sku)` | Base 0 o 4 |
| 6 | `database/migracion_solicitudes_tienda.sql` | `usuario.id_tienda` NULLABLE, `tienda.publicada`, roles `SOLICITANTE`/`SUPER_ADMIN`, tabla `solicitud_tienda` | Migración 1 |

> **Nota:** Para una instalación nueva basta con ejecutar `script_mysql.sql` (ya incluye SKU, roles, facturación, solicitudes). Las migraciones 1–6 son **solo para bases existentes** que arrancaron con una versión anterior.

---

## Advertencia crítica: `script_mysql.sql` **destruye datos**

El archivo `database/script_mysql.sql` contiene sentencias `DROP TABLE IF EXISTS` para **todas** las tablas del esquema antes de recrearlas. **Nunca lo ejecutes sobre una base con datos de producción o que quieras conservar.**

- Úsalo **solo** para:
  - Instalaciones nuevas (volumen Docker vacío, base recién creada).
  - Reinicio total en desarrollo: `docker compose down -v` y vuelves a levantar.
- Para actualizar una base existente: **aplica solo las migraciones incrementales (1–6) en orden**.

---

## Procedimiento de backup verificable (antes de cualquier migración)

```bash
# 1. Backup completo (estructura + datos)
mysqldump -u root -p --single-transaction --routines --triggers --events proyecto > backup-$(date +%F-%H%M).sql

# 2. Verificar que el dump se puede restaurar (en base distinta)
mysql -u root -p proyecto_restaurada < backup-20261203-1430.sql

# 3. Comparar conteos de filas clave
mysql -u root -p -e "
  SELECT 'tienda', COUNT(*) FROM tienda
  UNION ALL SELECT 'usuario', COUNT(*) FROM usuario
  UNION ALL SELECT 'venta', COUNT(*) FROM venta
  UNION ALL SELECT 'producto', COUNT(*) FROM producto
  UNION ALL SELECT 'solicitud_tienda', COUNT(*) FROM solicitud_tienda;" proyecto
```

Guarda el backup en ubicación segura (no solo en el contenedor). El backup creado en este proyecto se llama `pre-solicitudes-20261203` (ver `backup-proyecto-20261203.sql` en la raíz).

---

## Preflight / validación antes de migrar

Ejecuta estas consultas en la base **antes** de aplicar cada migración para confirmar el estado actual:

```sql
-- 1. ¿Existe la tabla/columna objetivo?
SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'proyecto' AND TABLE_NAME = 'venta' AND COLUMN_NAME = 'id_tienda';

-- 2. ¿Hay FK o índices que la migración intentará crear?
SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
WHERE TABLE_SCHEMA = 'proyecto' AND TABLE_NAME = 'venta' AND CONSTRAINT_NAME = 'fk_venta_tienda';

-- 3. Validar integridad referencial previa (ej. migración venta_tienda)
SELECT v.id_venta FROM venta v
LEFT JOIN detalle_venta d ON d.id_venta = v.id_venta
LEFT JOIN producto p ON p.id_producto = d.id_producto
GROUP BY v.id_venta
HAVING COUNT(DISTINCT p.id_tienda) <> 1;
-- Debe devolver 0 filas. Si devuelve >0, hay ventas con productos de varias tiendas: NO migrar.
```

Si alguna validación falla, **detente** y resuelve la inconsistencia antes de continuar.

---

## Idempotencia de las migraciones

Todas las migraciones 1–6 usan patrones `IF NOT EXISTS` / `IF EXISTS` consultando `information_schema` antes de cada `ALTER`. Son **seguras para re-ejecutar** (idempotentes) siempre que:

1. La base no haya sido modificada manualmente rompiendo los supuestos (ej. índices con nombres distintos).
2. No haya datos que violen las nuevas restricciones (FK, UNIQUE, CHECK).

Ejemplo del patrón usado (de `migracion_facturacion_sunat.sql`):

```sql
DROP PROCEDURE IF EXISTS agregar_columna_si_no_existe;
CREATE PROCEDURE agregar_columna_si_no_existe(IN p_tabla VARCHAR(64), IN p_columna VARCHAR(64), IN p_definicion TEXT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = p_tabla AND COLUMN_NAME = p_columna) THEN
        SET @sql = CONCAT('ALTER TABLE `', p_tabla, '` ADD COLUMN `', p_columna, '` ', p_definicion);
        PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
    END IF;
END$$
```

---

## Rollback (deshacer una migración)

No hay scripts de rollback automáticos. Para revertir:

1. **Restaura el backup verificado** (paso anterior).
2. O bien, ejecuta `DROP` manuales en orden inverso (borra FK antes que columnas, tablas antes que FK referenciadas).

Ejemplo rollback migración 6 (solicitudes):

```sql
-- Solo si estás seguro y no hay datos que conservar en solicitud_tienda
ALTER TABLE solicitud_tienda DROP FOREIGN KEY fk_solicitud_usuario;
DROP TABLE IF EXISTS solicitud_tienda;
ALTER TABLE usuario MODIFY COLUMN id_tienda INT NOT NULL;  -- revierte NULLABLE
ALTER TABLE tienda DROP COLUMN IF EXISTS publicada;
DELETE FROM rol WHERE id_rol IN ('SOLICITANTE','SUPER_ADMIN');
```

> **Recomendación:** ante cualquier duda, restaura el backup. Es más rápido y seguro que un rollback manual.

---

## Limitaciones de `spring.jpa.hibernate.ddl-auto=update`

En `application.properties` el valor por defecto es `validate`. **Nunca uses `update` en producción ni en bases compartidas.**

| Modo | Comportamiento | Riesgo |
|------|----------------|--------|
| `validate` | Arranca solo si el esquema coincide exactamente con las entidades JPA. Falla si falta tabla/columna/FK. | **Seguro**: detecta deriva temprano. |
| `update` | Hibernate intenta añadir columnas/índices que falten. **No borra nada**. | **Peligroso**: crea columnas sin FK, índices duplicados, tipos incompatibles con MySQL (ej. `boolean` → `bit(1)`), y **nunca** añade `CHECK` constraints ni procedimientos. |
| `create` / `create-drop` | Borra y recrea todo. | **Destruye datos**. Solo para tests. |

**Regla del proyecto:** en producción y staging **siempre `validate`**. Las migraciones SQL son la única vía para evolucionar el esquema. `update` solo se usa temporalmente (p. ej. aprovisionar maestro en Azure) y se revierte a `validate` inmediatamente.

---

## Checklist de migración en producción

- [ ] Backup verificado guardado fuera del servidor.
- [ ] Aplicación detenida (0 conexiones escribiendo).
- [ ] Migraciones aplicadas en orden (1→6 según lo que falte).
- [ ] Validación post-migración: `SELECT` de conteos, FKs, índices, `CHECK` constraints.
- [ ] Arrancar backend con `ddl-auto=validate` → debe iniciar sin errores.
- [ ] Probar endpoints críticos: `/roles`, `/actuator/health`, `POST /api/solicitudes` (400), `GET /api/solicitudes/maestro` (401 sin token).
- [ ] Si todo OK: etiquetar versión (`git tag`), sincronizar `main`.