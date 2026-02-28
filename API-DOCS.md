

Based on my investigation, here's the situation:

## What Exists

There is a **RapiDoc-based API viewer** at `services/openapi/` — but it's a **local dev tool only**, not served by any running service. It works like this:

1. `services/openapi/openapi.yml` aggregates all service specs into one combined OpenAPI spec
2. `services/openapi/rapidoc.html` renders it using RapiDoc (a Swagger UI alternative)
3. Two npm scripts provide a live-reloading dev workflow

## How to Use It (Local Dev — No Docker Needed)

```bash
cd services/openapi

# 1. Generate the bundled spec
npm run openapi-bundle     # produces dist/openapi.json

# 2. Launch the interactive docs in your browser
npm run watch-rapidoc      # opens rapidoc.html via browser-sync
```

This starts a local server (typically at `http://localhost:3000`) showing the full API documentation with all endpoints from every service.

If you want live-reload while editing specs:

```bash
# In terminal 1:
npm run watch-openapi      # rebuilds dist/openapi.json on .yml changes

# In terminal 2:
npm run watch-rapidoc      # auto-refreshes browser on dist changes
```

## What's Missing

- The `dist/` folder hasn't been built yet (no `openapi.json` exists)
- **No Docker service or gateway route** exposes these docs in the deployed stack — so when you `docker compose up`, there's no `/docs` or `/swagger` endpoint available
- The RapiDoc page hardcodes `server-url="http://localhost:3000"` which won't match the gateway at `:8080`

## Summary

| Aspect | Status |
|--------|--------|
| OpenAPI specs per service | Exist (`services/*/api/openapi.yml`) |
| Combined spec | Exists (`services/openapi/openapi.yml`) |
| Browser-based viewer | Exists (RapiDoc, local dev only) |
| Served in Docker deployment | **Not implemented** |

So the docs viewer exists and works — you just need to build it with `npm run openapi-bundle` and then `npm run watch-rapidoc` from `services/openapi/`.
