# Lab — Gestión de incidentes con Jira y GitHub Issues

**Curso:** Herramientas de Desarrollo · **Equipo:** NovaCommerce
**Informe completo:** [Lab_Incidentes_Jira_GitHub.docx](Lab_Incidentes_Jira_GitHub.docx)

## 1. Objetivo

Practicar el ciclo de vida de un incidente: detección, registro, priorización,
asignación, resolución y verificación, usando Jira como tablero y GitHub Issues
como canal de reporte vinculado al código.

## 2. Flujo de trabajo

```
Reporte (Issue) → Triage (etiqueta + prioridad) → Tarea Jira (SCRUM-n)
      → Rama feature/SCRUM-n → Pull Request → CI verde → Merge → Cierre
```

1. **Reporte:** cualquier integrante abre un issue con la plantilla del repositorio
   (`.github/ISSUE_TEMPLATE`), describiendo pasos para reproducir y resultado esperado.
2. **Triage:** se etiqueta (`bug`, `enhancement`, `docs`) y se asigna prioridad.
3. **Trazabilidad:** el issue se enlaza a una tarea del tablero Jira con clave `SCRUM-n`.
4. **Resolución:** la rama `feature/SCRUM-n` referencia la clave; el PR la cierra al mergear.

## 3. Priorización

| Prioridad | Criterio | Tiempo objetivo |
|---|---|---|
| Alta | Bloquea compra, login o facturación | Mismo día |
| Media | Degrada una función sin bloquearla | 3 días |
| Baja | Cosméticos o mejoras | Sprint |

## 4. Herramientas

- **Jira (SCRUM):** tablero <https://utp-team-factura.atlassian.net/jira/software/projects/SCRUM/boards/1>
- **GitHub Issues:** pestaña *Issues* del repositorio.
- **Plantillas:** [`.github/ISSUE_TEMPLATE`](../.github/ISSUE_TEMPLATE) y
  [`pull_request_template.md`](../.github/pull_request_template.md).

## 5. Resultados

- Los incidentes quedan con historial completo (quién, cuándo, qué cambió).
- La clave `SCRUM-n` conecta issue, rama, PR y despliegue.
- El pipeline de CI actúa como verificación objetiva del cierre.

## 6. Evidencia

- Issues y pull requests del repositorio (con claves `SCRUM-n`).
- Tablero de Jira del equipo.
- Historial de commits enlazado a cada tarea.
