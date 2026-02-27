# Changes Report

## `deployment/production/core/docker-compose.yml`

| Change | Why |
|--------|-----|
| Removed `version: "3"` | Obsolete attribute causes Docker Compose warnings |
| `BASE_URL: https://${API_BASE_URL}` → `BASE_URL: ${API_BASE_URL}` | `.env` already includes the protocol (`http://localhost:8080`), so the old value produced `https://http://localhost:8080` |
| Added `depends_on: db: condition: service_healthy` to all backend services | Services crashed on startup because the database wasn't ready yet |
| Added `LTI_SERVICE_DOMAIN`, `BOOKING_SERVICE_DOMAIN`, `FORWARDING_SERVICE_DOMAIN` to common config | Gateway's nginx image requires these upstream variables at startup; missing values caused nginx to fail to start |
| Added `frontend` service | UI was not included in the deployment |

## `deployment/production/core/.env`

| Change | Why |
|--------|-----|
| Set default values for all secrets (`ADMIN_PASSWORD`, `DB_ROOT_PASSWORD`, etc.) | All secrets were empty, causing compose to refuse to start (`:?` enforces non-empty values) |
| Added `FRONTEND_PORT=8082` | Required by the new frontend service |

## `frontend/update/Dockerfile`

Rewritten to use the project root as build context and explicitly copy shared files from `common/node/` instead of relying on symlinks. Docker does not follow symlinks that point outside the build context, so the build would fail.

## `frontend/update/tsconfig.webpack.json` *(new file)*

Standalone tsconfig for webpack. The existing `tsconfig.json` is a symlink to `../../common/node/tsconfig.json`, which Docker cannot resolve. This file provides equivalent compiler options without any symlink dependency.

## `frontend/update/webpack.config.js`

Configured `ts-loader` to use `tsconfig.webpack.json` with `transpileOnly: true` to avoid declaration/declarationMap conflicts during bundling.

## `frontend/update/default.conf.template` *(new file)*

Nginx config for the frontend container. Without it, nginx has no server block and serves nothing on port 80.
