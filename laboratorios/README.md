# Laboratorios

Los dos laboratorios del curso están documentados con su informe en `.docx` y un
resumen en Markdown (visible directamente en GitHub, sin descargar nada).

| Laboratorio | Tema | Informe | Resumen |
|---|---|---|---|
| Semana 13 | Integración continua con GitHub Actions | [Lab_Semana13_Integracion_Continua.docx](Lab_Semana13_Integracion_Continua.docx) | [resumen](Lab_Semana13_Integracion_Continua.md) |
| Incidentes | Gestión de incidentes con Jira y GitHub Issues | [Lab_Incidentes_Jira_GitHub.docx](Lab_Incidentes_Jira_GitHub.docx) | [resumen](Lab_Incidentes_Jira_GitHub.md) |

## Laboratorio 1 — Integración continua (Semana 13)

**Objetivo:** automatizar la verificación de cada cambio mediante un pipeline de CI.

**Evidencia en este repositorio:**

- Workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): backend con
  `./mvnw -B verify` sobre MySQL 8 como servicio, y frontend con `npm ci`, lint,
  tests y build.
- Artefactos publicados en caso de fallo (`surefire-reports`) y build del frontend.
- Pull request del CI: #19.

Detalle completo en [Lab_Semana13_Integracion_Continua.md](Lab_Semana13_Integracion_Continua.md).

## Laboratorio 2 — Gestión de incidentes

**Objetivo:** registrar, priorizar y resolver incidentes usando Jira y GitHub Issues.

**Evidencia en este repositorio:**

- Plantillas de issue y de pull request en [`.github/`](../.github).
- Issues y pull requests con trazabilidad a las tareas `SCRUM-n`.
- Tablero de Jira del equipo: <https://utp-team-factura.atlassian.net/jira/software/projects/SCRUM/boards/1>

Detalle completo en [Lab_Incidentes_Jira_GitHub.md](Lab_Incidentes_Jira_GitHub.md).
