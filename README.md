# Komuni — Turismo Sustentable (Arquitectura de Microservicios)

Plataforma de turismo sustentable enfocada en experiencias comunitarias y ecológicas en México, construida con una arquitectura de microservicios sobre Docker Compose.

## Requisitos

- [Docker](https://docs.docker.com/get-docker/) y Docker Compose v2
- WSL2 (en caso de ejecutar desde Windows)

## Estructura del proyecto

- `frontend/`: Aplicación web en React, TypeScript, Vite y Tailwind CSS.
- `gateway/`: Puerta de enlace única con Nginx (`nginx:alpine`) expuesta en el puerto `80`.
- `services/`:
  - `auth-users` (Python): Usuarios, autenticación JWT y login social (OAuth 2.0 con Google y Facebook).
  - `catalog-audit` (Python): Catálogo de experiencias y validación sustentable.
  - `booking-payment` (Python): Reservas, bloqueos de cupo con Redis y pagos con Stripe Checkout (o modo simulado).
  - `social-chat` (Node.js): Reseñas y mensajería sobre MongoDB.
  - `ai-recommender` (Python): Motor de recomendaciones con IA.
  - `bi-analytics` (Python): Analítica y panel de Business Intelligence.
- `infra/`: Scripts de inicialización de bases de datos (`init-dbs.sql`).
- `tests/`: Pruebas end-to-end (`test_e2e_flow.py`).

## Infraestructura y servicios de soporte

- **PostgreSQL + PostGIS** (`db-core`): Base de datos relacional y geoespacial para usuarios, catálogo, reservas y analítica.
- **MongoDB** (`db-social`): Base documental para reseñas y chat.
- **Redis** (`redis`): Caché en memoria para bloqueos temporales de cupo.
- **RabbitMQ** (`rabbitmq`): Mensajería y eventos asíncronos entre microservicios.
- **RustFS** (`minio`): Almacenamiento de objetos compatible con S3 para fotos y documentos.

## Configuración

1. Copiar `.env.example` a un nuevo archivo `.env` en la raíz del proyecto:

```bash
cp .env.example .env
```

2. Ajustar en `.env` las credenciales y llaves necesarias:
   - **Bases de datos, JWT, RabbitMQ y almacenamiento**: `DB_USER`, `DB_PASS`, `JWT_SECRET`, `MQ_USER`, `MQ_PASS`, `MINIO_USER`, `MINIO_PASS`.
   - **Pagos (Stripe)**: `STRIPE_API_KEY` (si se deja `sk_test_placeholder`, `booking-payment` opera en modo simulado) y `STRIPE_WEBHOOK_SECRET`.
   - **Frontend e IA**: `FRONTEND_URL` (por defecto `http://localhost`) y `LLM_API_KEY`.
   - **OAuth 2.0 (opcional)**: `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`.

## Ejecución

Levantar todos los contenedores en segundo plano (con build):

```bash
docker compose up -d --build
```

Una vez iniciados los servicios, la aplicación queda disponible a través del gateway en `http://localhost`.

Detener los contenedores al terminar:

```bash
docker compose down
```

Detener y eliminar volúmenes (borra datos persistidos):

```bash
docker compose down -v
```

Si se utilizó un túnel de Cloudflare (`docker-compose.tunnel.yml`), detener y limpiar con:

```bash
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml rm -sf cloudflared \
  && rm -f docker-compose.tunnel.yml gateway/nginx.tunnel.conf
```

## Credenciales de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Admin | `admin@turismosustentable.mx` | `AdminTS2026!` |
| Proveedor | `proveedor@turismosustentable.mx` | `ProveedorTS2026!` |
| Turista | `turista@turismosustentable.mx` | `TuristaTS2026!` |

## Pruebas

Con el stack levantado, se puede ejecutar el flujo de pruebas end-to-end:

```bash
python3 tests/test_e2e_flow.py
```
