# Lab Semana 13 — Integración continua con GitHub Actions

**Curso:** Herramientas de Desarrollo · **Equipo:** NovaCommerce
**Informe completo:** [Lab_Semana13_Integracion_Continua.docx](Lab_Semana13_Integracion_Continua.docx)

## 1. Objetivo

Configurar un pipeline de integración continua que valide cada push y pull request,
de modo que ningún cambio roto llegue a las ramas principales.

## 2. Alcance del pipeline

| Job | Qué valida | Servicios |
|---|---|---|
| `backend` | `./mvnw -B verify` (compilación + pruebas) | MySQL 8 como service container |
| `frontend` | `npm ci`, lint, tests y build de producción | — |

## 3. Disparadores

```yaml
on:
  push:
    branches: [main, develop, 'SCRUM-*']
  pull_request:
    branches: [main, develop, 'release/*']
```

Cada rama de tarea (`SCRUM-n`) se valida al subir, y todo pull request debe pasar
el pipeline antes de integrarse.

## 4. Decisiones técnicas

- **MySQL como service container:** las pruebas del backend corren contra una base
  real, no contra H2, lo que evita divergencias de dialecto.
- **Caché de dependencias:** `setup-java` con `cache: maven` y `setup-node` con
  `cache: npm` reducen el tiempo de ejecución.
- **Concurrencia:** `concurrency.cancel-in-progress` evita ejecuciones duplicadas
  cuando se empuja varias veces a la misma rama.
- **Artefactos en fallo:** los reportes de Surefire se suben automáticamente para
  diagnosticar sin reproducir localmente.

## 5. Resultados

- El pipeline corre en cada push y en cada pull request.
- Los errores de compilación, pruebas y lint se detectan antes del merge.
- Los artefactos permiten auditar fallos pasados.

## 6. Evidencia

- Workflow: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
- Pestaña **Actions** del repositorio.
- Pull request del CI: #19.
