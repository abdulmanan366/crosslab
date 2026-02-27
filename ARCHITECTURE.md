# CrossLab Architecture

## Service Overview

| Service | Internal Port | Purpose |
|---------|--------------|---------|
| **Gateway** | 80 (→ 8080) | Nginx reverse proxy. Single entry point for all API traffic. Validates JWT on every request before forwarding to backend services. |
| **Authentication** | 3000 | Issues and validates JWT tokens. Manages users, login/logout, and token refresh. The gateway calls this service on every authenticated request. |
| **Authorization** | 3010 | Fine-grained access control using OPA (Open Policy Agent) and OpenFGA. Called internally by other services to check whether a user is allowed to perform an action. |
| **Device** | 3001 | Manages device registration, availability, and WebRTC peer connections. Handles WebSocket signaling between devices. |
| **Experiment** | 3002 | Manages the full lifecycle of experiments (create → start → running → terminate). Links devices together and establishes their connections. |
| **Federation** | 3003 | Enables cross-institution communication. Acts as a proxy for outbound requests to other CrossLab instances and manages institution registry. |
| **LTI** | 3009 (→ 8081) | Integrates with Learning Management Systems (e.g., Moodle) via the LTI 1.3 standard. Allows launching experiments from within an LMS. |
| **Database (MariaDB)** | 3306 | Central relational database. Each service has its own isolated database and user. |
| **Frontend** | 80 (→ 8082) | Static admin UI for device update management, served by nginx. Communicates with the API via the gateway. |

---

## Architecture Diagram

```
                        ┌─────────────────────────────────────────────────────────────────────┐
                        │                        EXTERNAL ACCESS                               │
                        └────────────────────────────┬────────────────────────────────────────┘
                                                      │
                 ┌────────────────────┬───────────────┴────────────────┬─────────────────────┐
                 │                    │                                 │                     │
          :8082  ▼           :8080   ▼                          :8081  ▼                     │
    ┌─────────────────┐  ┌─────────────────────────────────┐  ┌──────────────┐               │
    │    Frontend     │  │            Gateway               │  │     LTI      │               │
    │  (nginx static) │  │   (nginx reverse proxy)          │  │   Service    │               │
    │                 │  │                                  │  │              │               │
    │  Admin UI for   │  │  • Routes all /api/* traffic     │  │ LTI 1.3      │               │
    │  device updates │  │  • Validates JWT on every        │  │ integration  │               │
    └────────┬────────┘  │    request via @auth sub-request │  │ for LMS      │               │
             │           │  • Adds X-Request-Authentication │  │ (e.g.Moodle) │               │
             │           │    header to forwarded requests  │  └──────┬───────┘               │
             │           │  • Handles CORS                  │         │                       │
             │           │  • WebSocket upgrades for        │         │                       │
             │ HTTP       │    /devices/websocket            │         │                       │
             └───────────►                                  ◄─────────┘                       │
                         └──────────────────┬──────────────┘                                  │
                                            │                                                  │
          ┌─────────────────────────────────┼────────────────────────────────────┐            │
          │                                 │  BACKEND NETWORK                   │            │
          │    ┌──────────────────────────── ┼ ─────────────────────────────┐    │            │
          │    │                            │                               │    │            │
          │    │  ┌─── auth_request ────────►                               │    │            │
          │    │  │                         │                               │    │            │
          │    ▼  │                         ▼                               │    │            │
          │ ┌──────────────┐         ┌─────────────┐    ┌───────────────┐  │    │            │
          │ │ Auth Service │         │   Device    │    │  Experiment   │  │    │            │
          │ │   :3000      │         │   Service   │    │   Service     │  │    │            │
          │ │              │         │   :3001     │    │   :3002       │  │    │            │
          │ │ • JWT issue  │         │             │    │               │  │    │            │
          │ │ • JWT verify │         │ • Register  │    │ • Create /    │  │    │            │
          │ │ • User mgmt  │         │   devices   │◄───│   start /     │  │    │            │
          │ │ • Login/out  │         │ • WebSocket │    │   terminate   │  │    │            │
          │ │ • Token      │         │   signaling │    │   experiments │  │    │            │
          │ │   refresh    │         │ • WebRTC    │    │ • Bind devices│  │    │            │
          │ └──────┬───────┘         │   peer conn │    │   to          │  │    │            │
          │        │                 └──────┬──────┘    │   experiments │  │    │            │
          │        │                        │           └───────┬───────┘  │    │            │
          │        │                        │                   │          │    │            │
          │        │       ┌────────────────┼───────────────────┘          │    │            │
          │        │       │                │                               │    │            │
          │        │       │         ┌──────┘                               │    │            │
          │        │       │         │                                       │    │            │
          │        ▼       ▼         ▼                                       │    │            │
          │ ┌──────────────────┐  ┌──────────────┐   ┌───────────────────┐  │    │            │
          │ │  Authorization   │  │  Federation  │   │      MariaDB      │  │    │            │
          │ │   Service :3010  │  │   Service    │   │      :3306        │  │    │            │
          │ │                  │  │   :3003      │   │                   │  │    │            │
          │ │ • OPA policies   │  │              │   │  Separate DB per  │  │    │            │
          │ │ • OpenFGA        │  │ • Institution│   │  service:         │  │    │            │
          │ │   relationship   │  │   registry   │   │  • authentication │  │    │            │
          │ │   model          │  │ • Proxy to   │   │  • authorization  │  │    │            │
          │ │ • "Can user X    │  │   other      │   │  • device         │  │    │            │
          │ │   do action Y    │  │   CrossLab   │   │  • experiment     │  │    │            │
          │ │   on resource Z?"│  │   instances  │   │  • federation     │  │    │            │
          │ └──────────────────┘  └──────┬───────┘   │  • lti            │  │    │            │
          │                              │            └─────────┬─────────┘  │    │            │
          └──────────────────────────────┼──────────────────────┼────────────┘    │            │
                                         │                      │                  │            │
                                         │ HTTPS                │ SQL              │            │
                                         ▼                      │                  │            │
                               ┌──────────────────┐            │                  │            │
                               │  Other CrossLab  │            └──────────────────┘            │
                               │   Institutions   │                                             │
                               │  (federation)    │                                             │
                               └──────────────────┘                                             │
                                                                                                │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Request Authentication Flow

Every API call that requires authentication goes through this flow:

```
Client                  Gateway                 Auth Service            Target Service
  │                        │                         │                        │
  │── GET /devices ────────►                         │                        │
  │   Authorization: Bearer <token>                  │                        │
  │                        │── auth_request ─────────►                        │
  │                        │   (sub-request, no body) │                        │
  │                        │                         │ Validate JWT           │
  │                        │◄── 200 OK ──────────────│                        │
  │                        │   X-Request-Auth: {...}  │                        │
  │                        │                         │                        │
  │                        │── GET /devices ─────────────────────────────────►│
  │                        │   X-Request-Authentication: {...}                 │
  │                        │                         │                        │
  │◄───────────────────────────────────────────────────── 200 Response ───────│
```

If the auth sub-request returns **401**, the gateway rejects the original request immediately without forwarding it to the backend.

---

## Service Dependency Map

```
                ┌────────────┐
                │  Frontend  │
                └─────┬──────┘
                      │ HTTP (via gateway)
                      ▼
                ┌────────────┐      auth_request      ┌────────────────┐
  Clients ─────►│  Gateway   │ ─────────────────────► │ Authentication │◄─── All services
                └─────┬──────┘                         └────────┬───────┘     (JWT verify)
                      │                                         │
          ┌───────────┼───────────┬──────────┐                 │ DB read/write
          │           │           │          │                  ▼
          ▼           ▼           ▼          ▼          ┌──────────────┐
   ┌──────────┐ ┌──────────┐ ┌────────┐ ┌───────┐      │              │
   │  Device  │ │ Exprmnt  │ │ Fedrtn │ │  LTI  │      │   MariaDB    │
   └────┬─────┘ └────┬─────┘ └───┬────┘ └───┬───┘      │              │
        │             │           │          │           │  (one DB     │
        └─────────────┴───────────┴──────────┘          │  per service)│
                      │                                  │              │
                      │ PSK-authenticated                └──────────────┘
                      ▼
              ┌───────────────┐
              │ Authorization │
              └───────────────┘
```

**Dependency rules:**
- Every service depends on **MariaDB** being healthy before starting
- Every service calls **Authorization** (via PSK) to check permissions on sensitive operations
- **Gateway** calls **Authentication** on every non-public request
- **Experiment** calls **Device** to create and manage peer connections
- **Federation** proxies calls to remote CrossLab instances on behalf of all services

---

## Network Topology

Two Docker networks isolate traffic:

```
┌─────────────────────────────────────────────────────┐
│  frontend network                                    │
│                                                      │
│   Gateway (:8080)    LTI (:8081)    Frontend (:8082)│
└───────────┬──────────────┬──────────────────────────┘
            │              │
┌───────────▼──────────────▼──────────────────────────┐
│  backend network                                     │
│                                                      │
│   Gateway   Authentication   Authorization           │
│   Device    Experiment       Federation              │
│   LTI       MariaDB                                  │
└─────────────────────────────────────────────────────┘
```

- **Frontend network**: Only gateway, LTI, and frontend are reachable from outside
- **Backend network**: All services communicate internally; database is not exposed to host

---

## Experiment Lifecycle

```
User                  Experiment Svc          Device Svc
 │                         │                       │
 │── POST /experiments ───►│                       │
 │◄── experiment created ──│                       │
 │                         │                       │
 │── PATCH /experiments/id ►│  (add devices)        │
 │── PATCH /experiments/id ►│  (set connections)    │
 │                         │                       │
 │── POST /experiments/id  ►│  (start)              │
 │   (start)               │── create peerconn ───►│
 │                         │                       │── WebRTC signaling
 │                         │◄── peer established ──│   between devices
 │◄── experiment running ──│                       │
 │                         │                       │
 │── DELETE /experiments/id►│  (terminate)          │
 │                         │── close peerconn ────►│
 │◄── experiment finished ─│                       │
```

---

## API Routes Summary

| Route Prefix | Handled By | Auth Required |
|-------------|-----------|---------------|
| `/gateway/status` | Gateway itself | No |
| `/login` | Authentication | No |
| `/auth/*` | Authentication | Partial |
| `/users/*`, `/identity`, `/token` | Authentication | Yes |
| `/device/status` | Device | No |
| `/devices/*`, `/peerconnections/*` | Device | Yes |
| `/experiment/status` | Experiment | No |
| `/experiments/*`, `/templates/*` | Experiment | Yes |
| `/federation/status` | Federation | No |
| `/institutions/*`, `/proxy` | Federation | Yes |
| `/authorization/status` | Authorization | No |
| `/lti/*` | LTI | Yes |
