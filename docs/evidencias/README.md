# Evidencias de despliegue en contenedores

Capturas de terminal tomadas durante la validación de la pila con Docker Compose.
Los archivos son texto plano (sin credenciales ni tokens) para que se puedan revisar
directamente en GitHub.

| Archivo | Qué demuestra |
|---|---|
| [`docker-compose-ps.txt`](docker-compose-ps.txt) | Los 3 servicios (`db`, `frontend` y 2 réplicas de `backend`) en estado `healthy`. |
| [`compose-validacion.txt`](compose-validacion.txt) | `docker compose config` válido: red `app-net`, volumen `mysql_data` y `replicas: 2`. |
| [`dns-round-robin.txt`](dns-round-robin.txt) | Resolución del servicio `backend` a varias IPs (balanceo por DNS de Docker). |

## Comandos reproducibles

```bash
cp .env.example .env
docker compose config --quiet          # validación de sintaxis
docker compose up --build -d           # 3 servicios, backend x2
docker compose up -d --scale backend=4 # escalado horizontal
docker compose ps                      # todos deben figurar healthy
docker compose down
```

## Resultado de la verificación

- `docker compose config --quiet` → exit 0 (sin errores).
- `frontend` construido en dos etapas (Node/Vite → nginx) y arrancando `healthy`.
- `backend` construido en dos etapas (Maven → JRE), usuario `app` (no-root) y healthcheck.
- Proxy verificado: `GET http://localhost:5173/healthz` → `200` y
  `GET http://localhost:5173/actuator/health` → `{"status":"UP"}`.
- Login de extremo a extremo a través del proxy con la cuenta seed `admin`.
