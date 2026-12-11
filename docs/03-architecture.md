# Architecture: View Trains Between Stations

Related: [Software Design](02-software-design.md), [Deployment Specification](04-deployment-specification.md), [Plan](view-trains-between-stations-plan.md)

## 1. Context

railgadi shows trains between stations, ticket availability, PNR status and live train running status (`AGENTS.md`). This document covers the architecture for the first feature, trains between stations, and the structure later features will reuse.

```mermaid
flowchart LR
  U[Traveller browser] -- HTTPS --> I[Ingress or route, TLS termination]
  I -- HTTP, internal network --> S[railgadi server, Node.js and Express]
  S --> M[Mock train provider, built in]
  S -. later .-> P[(Real train provider)]
```

The mock provider runs inside the server process. A real provider is a later, optional addition and is shown dashed because it does not exist yet. The application has no database and stores no user data.

## 2. Architectural drivers

| Driver | Consequence |
|---|---|
| WCAG 2.2 AA and keyboard use | Carbon components, tested focus and live-region behaviour, axe-core in CI. |
| Server must not trust the client | One validation module in `shared/`, always re-run on the server. |
| Real provider is not chosen; dummy data is wanted now | Provider interface with a built-in mock implementation. |
| Live station data may come later | Station-source interface with a static implementation now. |
| Time zone correctness | One `Asia/Kolkata` date module in `shared/`. |
| Small, maintainable codebase | npm workspaces, few dependencies, no state library, no router. |
| IBM security policy | Non-root minimal container from the Red Hat registry, no wildcard binding, TLS 1.2+, secrets from the environment, no sensitive data in logs. |

## 3. Architecture style

One deployable web application: a React single-page client served as static files by a stateless Node.js server that also exposes a small JSON API. This is a modular monolith. It is chosen over separate front-end and back-end deployments because there is one team, one release cadence, one origin (no CORS) and the smallest operational surface.

## 4. Logical components

```mermaid
flowchart TB
  subgraph Browser
    UI[React UI with Carbon]
    HK[useSearchUrl, useTrainSearch]
    FL[applyFilters]
    API[trainsApi]
    UI --> HK --> API
    UI --> FL
  end
  subgraph Shared[shared package]
    ST[StationSource, static data]
    DT[Date helpers]
    VL[validateSearch]
    FH[Filter helpers]
  end
  subgraph Server
    MW[Middleware: helmet, rate limit, logging]
    RT[Route: GET /api/trains]
    SV[TrainService: filter, sort, cache]
    PR[TrainProvider interface]
    MK[Mock provider and sample data]
    RT --> SV --> PR
    PR --> MK
    MW --> RT
  end
  API -- HTTPS --> MW
  UI --> VL
  RT --> VL
  VL --> ST
  VL --> DT
  FL --> FH
```

| Component | Responsibility | Depends on |
|---|---|---|
| UI | Rendering, accessibility, focus handling | Carbon, hooks, shared |
| Hooks and API client | URL state, request lifecycle, cancellation | Browser APIs |
| `shared` | Station data, dates, validation, filter helpers, types | Nothing |
| Middleware | Security headers, rate limit, logging, errors | Express |
| Route | HTTP mapping, validation, error codes | `shared`, service |
| `TrainService` | Weekday filter, sort, cache, in-flight sharing | Provider interface |
| Mock provider | Sample trains and stop-order matching | Station data |

Dependency rule: `shared` depends on nothing. `client` and `server` depend on `shared` and never on each other. The route and service depend on the provider interface, never on the mock provider directly; the mock is chosen in one place, the app start-up.

## 5. Key flows

### 5.1 Successful search with filtering

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server
  participant C as Cache
  participant P as Provider
  B->>B: validateSearch (shared)
  B->>S: GET /api/trains?from&to&date
  S->>S: rate limit, validateSearch (shared)
  S->>C: lookup key
  alt cache miss
    S->>P: findTrains (timeout)
    P-->>S: trains
    S->>S: filter by weekday, sort
    S->>C: store (24 h)
  end
  S-->>B: 200 trains
  B->>B: render list, announce count
  B->>B: user selects filters, applyFilters, announce X of Y
```

### 5.2 Provider failure

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server
  participant P as Provider
  B->>S: GET /api/trains
  S->>P: findTrains
  P--xS: timeout or error
  S->>S: log category and request id only
  S-->>B: 504 or 502 with generic code
  B->>B: show friendly error and Retry
```

### 5.3 Load from a shared URL

The browser loads the static client, `useSearchUrl` reads the query string, validates it with the shared function, fills the form, and runs flow 5.1 when valid. When invalid, it shows the form with errors and makes no API call.

## 6. Data

| Data | Location | Lifetime |
|---|---|---|
| Station list | Static file in `shared/`, bundled into client and server | Per release |
| Sample trains | Static data in the server | Per release |
| Search parameters | URL query string and component state | Page session |
| Filter selections | Component state only | Until the next search |
| Train lists | Server memory cache | 24 hours, at most 500 entries |

No personal data is collected. Client addresses are used by the rate limiter in memory only and are not logged.

## 7. Cross-cutting concerns

### 7.1 Security

- Threats considered: untrusted query strings, abuse and scraping, dependency vulnerabilities, accidental exposure of internal errors.
- Controls: allowlist validation, rate limiting, generic errors, `helmet` and a strict CSP, TLS 1.2+ at the ingress, non-root container with read-only filesystem, dependency, code and image scanning.
- Service binding: the server binds to an explicit address from configuration (loopback locally, the pod's internal address when deployed) and never to all interfaces.
- With the mock provider there is no outbound call and no provider secret. When a real provider is added, its key must come from an environment variable, and egress must be limited to its host.

### 7.2 Accessibility

Landmarks (`header`, `main`), a skip link, labelled fields, an error summary with focus management, polite live regions for results and filter counts, reduced motion respected, colour never the only signal, tested at 200% zoom and 320 px width.

### 7.3 Observability

- Structured JSON logs to standard output, collected by the platform.
- Health endpoints: `/healthz` (process is up) and `/readyz` (configuration loaded).
- Metrics when the platform supports it: request count and latency by route template and status class, cache hit ratio, rate-limit rejections, provider error rate (relevant when a real provider is added).
- Alerts: 5xx rate above 5% for 5 minutes; readiness failing.

### 7.4 Performance

- Client: no heavy libraries; filtering is an in-memory pass over the loaded list; stations are filtered in memory.
- Server: cache and in-flight sharing mean repeated searches are cheap; the mock provider is in-process.

### 7.5 Resilience

- Provider timeout on every call, even for the mock, so the behaviour is already correct when a network provider replaces it.
- Failures are not cached, so recovery is immediate.
- At least two replicas for availability. The cache is per replica, which is acceptable because it is only an optimisation.

### 7.6 Scalability

The server is stateless, so it scales horizontally without coordination. A shared cache can replace the in-memory one behind its interface if a real provider's quota ever requires it.

## 8. Technology choices

| Area | Choice | Reason |
|---|---|---|
| Client | React 19, Vite | Project standard. |
| UI kit | Carbon Design System, `@carbon/react` | Project standard; accessible components and tokens. |
| Styling | SCSS Modules with Carbon tokens | No inline styles; theme compatible. |
| Server | Node.js 22 or newer, Express 5 | Project standard; async errors reach the error handler. |
| Language | TypeScript, strict mode | Project standard; shared types. |
| Logging | `pino` | Structured JSON output. |
| Tests | Vitest, Testing Library, Playwright, axe-core | Project standard. |

## 9. Architecture decisions

| ID | Decision | Alternatives considered | Reason |
|---|---|---|---|
| AD-1 | One deployable serving client and API | Separate static host and API | Fewer parts, no CORS, one release. |
| AD-2 | Browser never calls a provider | Direct browser calls | Keeps future keys secret, enables caching and generic errors. |
| AD-3 | Provider interface with a built-in mock provider | Separate mock service; public sandbox API | No extra service or network dependency; the real provider can replace the mock without other changes. |
| AD-4 | Shared validation, always re-run on the server | Duplicate rules | One source of truth; server still never trusts the client. |
| AD-5 | Dates as strings, "today" in `Asia/Kolkata` | JavaScript `Date` objects | Avoids time-zone and off-by-one errors. |
| AD-6 | In-memory cache, 24 hours | Shared cache; no cache | Required by the spec; simple; replaceable. |
| AD-7 | No router and no state library | `react-router`, Redux | One page; fewer dependencies; revisit with more pages. |
| AD-8 | Hide trains not running on the chosen weekday | Show as disabled | Decision recorded in the spec. |
| AD-9 | Filters applied in the browser to the loaded list | Filter on the server through query parameters | Keeps the API and cache simple and one entry per search. Revisit if lists become too large for the browser. |
| AD-10 | Station-source interface with static data | Read the static file directly everywhere | Live station data is expected later; limits the change to one place. |

## 10. Constraints, risks and open points

- The mock data is not real schedules; it must not be presented as real timetable data. Consider a visible "sample data" notice in the interface while the mock provider is in use (**to confirm**).
- A 24-hour cache is acceptable for static mock data but may show stale schedules with a real provider; revisit then.
- The in-memory cache and rate limiter are per replica, so limits are approximate across replicas.
- Later features (availability, PNR, live status) will add provider calls; extend the provider interface per feature rather than growing one large interface.
- Live station data needs a server-side API, because `shared/` is bundled into the browser; this is a later design.
