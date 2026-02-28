# Changes Report

## `deployment/production/core/docker-compose.yml`

| Change | Why |
|--------|-----|
| Removed `version: "3"` | Obsolete attribute causes Docker Compose warnings |
| `BASE_URL: https://${API_BASE_URL}` → `BASE_URL: ${API_BASE_URL}` | `.env` already includes the protocol (`http://localhost:8080`), so the old value produced `https://http://localhost:8080` |
| Added `depends_on: db: condition: service_healthy` to all backend services | Services crashed on startup because the database wasn't ready yet |
| Added `LTI_SERVICE_DOMAIN`, `BOOKING_SERVICE_DOMAIN`, `FORWARDING_SERVICE_DOMAIN` to common config | Gateway's nginx image requires these upstream variables at startup; missing values caused nginx to fail to start |
| Added `frontend` service | UI was not included in the deployment |
| Added gateway `volumes` to mount `api_gateway.conf` and `update_service.conf` | The gateway's baked-in nginx config has no route for the update service; volume mounts override the templates at startup |
| Added `update` service | Update service was never deployed; pre-built Docker image (`crosslab/update-service:latest`) is a newer incompatible version requiring JWKS-based JWT auth, so a minimal custom service was built locally instead |

## `deployment/production/core/.env`

| Change | Why |
|--------|-----|
| Set default values for all secrets (`ADMIN_PASSWORD`, `DB_ROOT_PASSWORD`, etc.) | All secrets were empty, causing compose to refuse to start (`:?` enforces non-empty values) |
| Added `FRONTEND_PORT=8082` | Required by the new frontend service |

## `deployment/production/core/config/mariadb/00_init_dbs_and_users.sql`

| Change | Why |
|--------|-----|
| Added `update` database, user, and privileges | The update service needs its own isolated MariaDB database; omitting it caused the service to fail on startup |

## `deployment/production/core/config/nginx/api_gateway.conf` *(new file)*

Copy of the gateway's built-in `api_gateway.conf` with `include update_service.conf;` added. Mounted into the gateway container to override the baked-in template, because the gateway Docker image has no update service route and cannot be modified directly.

## `deployment/production/core/config/nginx/update_service.conf` *(new file)*

Nginx location blocks routing `/update/status` and `/updates` to the update service container. The `/updates` block uses `auth_request @auth` so the gateway validates the token before forwarding.

## `deployment/production/core/update-service/` *(new directory)*

Minimal self-contained update service (`index.js`, `package.json`, `Dockerfile`) using Express and mysql2. Implements `GET/POST /updates` and `PATCH/DELETE /updates/:device_id`. Authentication is handled upstream by the gateway — any request that reaches this service has already been validated. Required because the official pre-built image is incompatible with the symmetric-key JWT auth used by `crosslab/auth-service:latest`.

## `frontend/update/Dockerfile`

| Change | Why |
|--------|-----|
| Rewritten to use project root as build context, explicitly copying `common/node/` tsconfig files | Docker does not follow symlinks that point outside the build context |
| `npm ci` → `npm install` | `package-lock.json` was out of sync with `package.json` (missing `fsevents`), causing `npm ci` to abort |

## `frontend/update/tsconfig.webpack.json` *(new file)*

Standalone tsconfig for webpack. The existing `tsconfig.json` is a symlink to `../../common/node/tsconfig.json`, which Docker cannot resolve. This file provides equivalent compiler options without any symlink dependency.

## `frontend/update/webpack.config.js`

Configured `ts-loader` to use `tsconfig.webpack.json` with `transpileOnly: true` to avoid declaration/declarationMap conflicts during bundling.

## `frontend/update/default.conf.template` *(new file)*

Nginx config for the frontend container. Without it, nginx has no server block and serves nothing on port 80.

## `frontend/update/index.html`

Restored to the original styled version (recovered from git stash). Our earlier session had overwritten it with unstyled HTML.

## `frontend/update/src/index.ts`

| Change | Why |
|--------|-----|
| Replaced all `apiClient.postUpdates/getUpdates/patchUpdatesByDeviceId/deleteUpdatesByDeviceId` calls with direct `fetch()` calls | These methods do not exist on `@cross-lab-project/api-client` v0.2.8; the update service was never part of this client version |
| `apiClient.postLogin({...})` → `apiClient.login(username, password, { method: "tui" })` | `postLogin` does not exist on the client; the correct method is `login` and it takes three separate arguments, not an object |
| Used `latest_version` / `latest_version_link` field names | The update service model uses these names; the original frontend used `newest_version` / `newest_version_link` which would have returned `undefined` |
| Removed `document.getElementById("error-msg")` reference | That element does not exist in the original HTML; accessing it caused an immediate null-reference crash on login |
