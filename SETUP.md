# CrossLab Setup Guide

A step-by-step guide to running CrossLab locally from scratch.

---

## Prerequisites

You need the following installed on your machine:

- **Docker** — [Install Docker](https://docs.docker.com/get-docker/)
- **Docker Compose** — included with Docker Desktop; on Linux install separately via `apt install docker-compose-plugin`

Verify both are working:
```bash
docker --version
docker compose version
```

---

## Step 1 — Clone the Repository

```bash
git clone <repository-url>
cd crosslab
```

---

## Step 2 — Configure Environment Variables

Navigate to the deployment folder:
```bash
cd deployment/production/core
```

Open the `.env` file in a text editor. It already has default values set for local development:

```
ADMIN_PASSWORD=12345          # Password for the default admin user
DB_ROOT_PASSWORD=rootpassword # MySQL root password (internal, not exposed)
AUTHORIZATION_PSK=...         # Internal service key (pre-set)
JWT_SECRET=...                # Token signing secret (pre-set)
COOKIE_SECRET=...             # LTI cookie secret (pre-set)
```

> **For local development**, the defaults work out of the box.
> **For production**, replace all secrets with strong, randomly generated passwords.

---

## Step 3 — Start the Services

From inside `deployment/production/core/`, run:

```bash
docker compose up -d
```

Docker will pull the required images and start all services. The first run may take a few minutes.

To watch startup progress:
```bash
docker compose logs -f
```

Press `Ctrl+C` to stop watching logs (services keep running).

---

## Step 4 — Verify Everything is Running

Check that all containers are healthy:
```bash
docker compose ps
```

You should see 9 containers all with status `Up`:

| Container | Role |
|-----------|------|
| `core-db-1` | MariaDB database |
| `core-gateway-1` | API gateway (nginx) |
| `core-authentication-1` | Login / JWT service |
| `core-authorization-1` | Access control |
| `core-device-1` | Device management |
| `core-experiment-1` | Experiment lifecycle |
| `core-federation-1` | Multi-institution support |
| `core-lti-1` | LTI integration |
| `core-frontend-1` | Admin web UI |

Test the API is responding:
```bash
curl http://localhost:8080/gateway/status
# Expected: {"status":"up"}
```

---

## Step 5 — Access the UI

Open your browser and go to:

| Interface | URL |
|-----------|-----|
| **Admin Frontend** | http://localhost:8082 |
| **API Gateway** | http://localhost:8080 |
| **LTI Service** | http://localhost:8081 |

**Login credentials:**
- Username: `admin`
- Password: `12345` (or whatever you set in `.env`)

---

## Stopping the Services

```bash
docker compose down
```

To also delete the database volume (wipes all data):
```bash
docker compose down -v
```

---

## Restarting After Changes to `.env`

```bash
docker compose down
docker compose up -d
```

---

## Troubleshooting

**A container keeps restarting:**
```bash
docker compose logs <service-name>
# e.g. docker compose logs gateway
```

**Frontend not loading (port 8082):**
The frontend image is built locally. If it fails to build, run:
```bash
docker compose build frontend
docker compose up -d frontend
```

**Database errors on first start:**
The database needs a few seconds to initialize. Services are configured to wait for it automatically. If a service still fails, just restart it:
```bash
docker compose restart <service-name>
```

**Port already in use:**
Edit `.env` and change `API_PORT`, `LTI_PORT`, or `FRONTEND_PORT` to free ports, then restart.
