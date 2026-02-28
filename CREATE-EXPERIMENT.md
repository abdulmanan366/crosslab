Here's a concise guide to creating experiments in CrossLab:

---

## Creating an Experiment

The current **Admin Frontend** (`:8082`) only manages device updates — it has no experiment creation UI. Experiments are created via the **REST API** or programmatically via the **Edrys frontend module**.

---

### Option 1 — REST API (curl/Postman)

**Step 1 — Get a JWT token:**
```bash
curl -X POST http://localhost:8080/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"12345"}'
# Response: {"token":"eyJ..."}
```

**Step 2 — Create the experiment:**
```bash
curl -X POST http://localhost:8080/experiments \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "created",
    "devices": [
      { "device": "http://localhost:8080/devices/<device-id>", "role": "base" }
    ],
    "roles": [
      { "name": "base", "description": "Base device role" }
    ],
    "serviceConfigurations": []
  }'
```

**Step 3 — Start it (transition to running):**
```bash
curl -X PATCH http://localhost:8080/experiments/<experiment-id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status": "running"}'
```

**Terminate:**
```bash
curl -X DELETE http://localhost:8080/experiments/<experiment-id> \
  -H "Authorization: Bearer <token>"
```

---

### Option 2 — TypeScript/API Client

```typescript
import { APIClient } from '@cross-lab-project/api-client';

const client = new APIClient('http://localhost:8080');
await client.login('admin', '12345');

const experiment = await client.createExperiment({
  status: 'running',
  devices: [
    { device: 'http://localhost:8080/devices/<device-id>', role: 'base' }
  ],
  roles: [{ name: 'base' }],
  serviceConfigurations: []
});

console.log(experiment.url);    // http://localhost:8080/experiments/<uuid>
console.log(experiment.status); // "setup" or "running"
```

This is how `frontend/edrys/` creates experiments — it uses the API client and sets `status: 'running'` directly.

---

### Experiment Lifecycle Summary

```
POST /experiments        → status: "created"
PATCH /experiments/:id   → status: "running"  (triggers WebRTC peer connections via Device service)
DELETE /experiments/:id  → status: "finished" (closes all peer connections)
```

---

### Key Notes
- You need at least one registered device before creating an experiment (via `POST /devices`)
- The `role` in `devices[]` must match a `name` in `roles[]`
- The requesting user becomes the experiment owner
- Optional: pass `?changedURL=<webhook>` to receive status-change callbacks