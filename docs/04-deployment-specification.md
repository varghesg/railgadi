# Deployment Specification: View Trains Between Stations

Related: [Architecture](03-architecture.md), [Software Design](02-software-design.md), [Plan](view-trains-between-stations-plan.md)

This specification describes how railgadi is built, configured, deployed and operated. It targets a container platform (Kubernetes or OpenShift). Items marked **Confirm** depend on a platform decision that is not in the repository.

## 1. Overview

railgadi is deployed as one stateless container that serves the built React client and the JSON API. It needs no database, volume or queue. With the built-in mock provider it makes no outbound calls and holds no secrets.

## 2. Environments

| Environment | Purpose | Train provider | Replicas | Notes |
|---|---|---|---|---|
| Local | Development | Mock | 1 | `npm run dev`, loopback binding only. |
| CI | Automated checks and end-to-end tests | Mock | n/a | No secrets. |
| Staging | Pre-release verification | Mock | 2 | Same image and manifests as production. |
| Production | Live | Mock for now | 2 minimum | Autoscaling enabled. |

The same image is promoted from staging to production. Only configuration differs.

## 3. Runtime topology

```mermaid
flowchart LR
  U[Browser] -- HTTPS, TLS 1.2+ --> R[Route or Ingress]
  R -- HTTP --> SVC[Service]
  SVC --> P1[Pod 1: railgadi]
  SVC --> P2[Pod 2: railgadi]
```

| Object | Purpose |
|---|---|
| `Deployment` | Runs the container with rolling updates. |
| `Service` | Internal load balancing to the pods. |
| `Route` or `Ingress` | Public hostname, TLS termination, HTTP redirected to HTTPS. |
| `ConfigMap` | Non-secret configuration. |
| `HorizontalPodAutoscaler` | Scales on CPU. |
| `PodDisruptionBudget` | Keeps at least one pod during node maintenance. |
| `NetworkPolicy` | Allows ingress only from the route or ingress controller; egress only to cluster DNS (no other egress while the mock provider is used). |
| `ServiceAccount` | Dedicated account with no extra permissions and no mounted API token. |

A `Secret` and an egress rule for the provider host are added only when a real provider is introduced.

## 4. Container image

### 4.1 Rules

- Base images come from the Red Hat registry, minimal variant: `registry.redhat.io/ubi9/nodejs-22-minimal` for both build and runtime stages. Pin the tag and record the digest at build time; use the current patched release.
- Multi-stage build: the first stage installs all dependencies and builds `shared`, `server` and `client`; the final stage contains only production dependencies, the compiled server and the built client.
- The container runs as a non-root user (UID 1001) and sets `USER 1001`.
- No secrets, `.env` files, tests, or development dependencies in the final image.
- The root filesystem is read-only. The process writes nothing to disk; scratch space, if needed, is an in-memory `emptyDir` at `/tmp`.
- The image is scanned before promotion and signed; deployment verifies the signature.

### 4.2 Build outline

```
FROM registry.redhat.io/ubi9/nodejs-22-minimal:<pinned> AS build
  copy manifests and lock file, clean install from the lock file
  copy sources, build shared, server and client

FROM registry.redhat.io/ubi9/nodejs-22-minimal:<pinned>
  copy production dependencies, server build output and client build output
  set NODE_ENV=production
  USER 1001
  EXPOSE 8080
  CMD run the compiled server entry point
```

A `.dockerignore` excludes `.git`, `node_modules`, `.env*`, `tests/`, `_specs/` and `docs/`.

Pulling from `registry.redhat.io` needs registry credentials in CI and on the cluster. **Confirm** the pull secret arrangement.

## 5. Configuration

All configuration comes from environment variables and is validated at start-up. The process exits with a non-zero code on an invalid value and logs the variable name only, not its value.

| Variable | Required | Example | Description |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Runtime mode. |
| `HOST` | Yes when deployed | the pod's internal IP | Address to bind. Defaults to `127.0.0.1` for local use. `0.0.0.0` and `::` are rejected. In the cluster it is set from the pod IP through the downward API. |
| `PORT` | No | `8080` | Port to listen on. |
| `TRUST_PROXY` | Yes behind an ingress | `1` | Number of proxy hops, so rate limiting sees the real client address. |
| `PROVIDER` | No | `mock` | Train provider. Only `mock` exists now. |
| `CACHE_TTL_SECONDS` | No | `86400` | Cache lifetime (24 hours). |
| `CACHE_MAX_ENTRIES` | No | `500` | Cache size cap. |
| `RATE_LIMIT_PER_MINUTE` | No | `30` | Per-client limit for `/api/trains`. |
| `LOG_LEVEL` | No | `info` | `debug`, `info`, `warn` or `error`. |

When a real provider is added, new variables (base URL, API key, timeout) will be added here; the API key must come from a platform secret.

A committed `.env.example` lists every variable with placeholder values. Real `.env` files are in `.gitignore` and never committed.

## 6. Security and network

### 6.1 Network

- The server binds to the explicit `HOST` address, never to all interfaces.
- External traffic is HTTPS only, TLS 1.2 or higher (1.3 preferred), with a valid platform certificate. Certificate validation is never disabled.
- HTTP is redirected to HTTPS at the route or ingress.
- `NetworkPolicy` limits ingress to the ingress controller and egress to cluster DNS.

### 6.2 Pod security

```
runAsNonRoot: true
runAsUser: 1001
allowPrivilegeEscalation: false
readOnlyRootFilesystem: true
capabilities: drop ALL
seccompProfile: RuntimeDefault
automountServiceAccountToken: false
```

### 6.3 Security headers

Set by the application through `helmet` and checked in the smoke test: `Strict-Transport-Security`, `Content-Security-Policy` (self only), `X-Content-Type-Options`, `Referrer-Policy`, and no `X-Powered-By`.

### 6.4 Secrets

None are needed now. If a real provider is added, store its key in the platform secret store (**Confirm** which), inject it as an environment variable, restrict read access to the production service account, rotate at least every 90 days, and never log it.

## 7. Runtime settings

### 7.1 Probes

| Probe | Path | Settings |
|---|---|---|
| Startup | `/healthz` | Every 2 s, up to 30 failures. |
| Liveness | `/healthz` | Every 10 s, 3 failures restart the pod. |
| Readiness | `/readyz` | Every 5 s, 2 failures remove the pod from the service. |

### 7.2 Resources (starting values, tune after load testing)

| | Request | Limit |
|---|---|---|
| CPU | 100m | 500m |
| Memory | 128Mi | 256Mi |

Set the Node.js old-space limit below the memory limit.

### 7.3 Scaling and availability

- Minimum 2 replicas, maximum 6 (**Confirm**), scale up at 70% average CPU.
- Pods are spread across nodes or zones.
- Rolling update with `maxUnavailable: 0` and `maxSurge: 1`.
- Graceful shutdown: on `SIGTERM` the server stops accepting connections, finishes in-flight requests and exits within 30 seconds; `terminationGracePeriodSeconds` is 40.

## 8. Build and release pipeline

Every pull request and every merge to `main` runs:

| Stage | Check | Fails the build when |
|---|---|---|
| 1 | Install from the lock file | Lock file and manifests disagree. |
| 2 | Lint and format check | Any warning or error. |
| 3 | Type check, strict mode | Any error. |
| 4 | Unit and component tests | Any failure. |
| 5 | Build all workspaces | Any error. |
| 6 | End-to-end tests with axe-core | Any failure or accessibility violation. |
| 7 | Dependency vulnerability scan (the project's automated scanner) | High or critical finding without a documented mitigation. |
| 8 | Static application security testing | High or critical finding. |
| 9 | Secret scan | Any finding. |

On merge to `main` the pipeline also builds the image, scans it, signs it, pushes it to the registry, and deploys to staging. Production deployment needs manual approval after the staging smoke test passes.

Security patch targets: critical within 24 hours, high within 30 days, medium within 90 days.

## 9. Data refresh

| Data | How it changes now | Later |
|---|---|---|
| Station list | Edit the static file in `shared/`, run the station data tests, release through the normal pipeline. | Live data through a new station source behind the server API. |
| Sample trains | Edit the mock data in the server, run the mock provider tests (every station must exist), release through the normal pipeline. | Replaced by a real provider. |

Review both at least every quarter while they are static.

## 10. Release, rollback and configuration changes

| Task | Procedure |
|---|---|
| Release | Promote the signed image digest from staging to production after approval. |
| Rollback | Redeploy the previous image digest. Keep at least the last five images. No data or schema change is involved. |
| Config change | Update the `ConfigMap` and roll the deployment. Treat it as a release. |
| Cache reset | Restart the pods. The cache is in memory only. |

## 11. Smoke test (after every deployment)

1. `GET /healthz` and `GET /readyz` return 200.
2. The home page loads over HTTPS, and plain HTTP redirects to HTTPS.
3. The response includes the security headers in section 6.3.
4. A search between two stations known to have sample trains, on a valid date, returns 200 with a non-empty list.
5. A search with the same From and To returns 400 with the generic body.
6. A search with a date more than 90 days ahead returns 400.
7. Logs for the test requests contain no query string, client address or error message text.

## 12. Monitoring and operations

| Signal | Source | Alert |
|---|---|---|
| Error rate (5xx) | Server metrics or ingress | Above 5% for 5 minutes. |
| Latency p95 for `/api/trains` | Server metrics | Above 1 s for 10 minutes. |
| Rate-limit rejections | Server metrics | Sudden rise; investigate abuse. |
| Pod restarts and readiness | Platform | Any crash loop. |
| Repeated 429s or spikes in 400s | Logs and metrics | Alert to the on-call team. |

Logs are structured JSON on standard output, kept at least 90 days, and readable only by the operations team. They contain no secrets, user input or error message text.

## 13. Open deployment items

- Target platform and registry (Kubernetes or OpenShift, cluster, namespace).
- Registry pull secret arrangement for `registry.redhat.io`.
- Hostname, certificate source and any web application firewall.
- Maximum replica count and expected traffic.
- On-call ownership and escalation path.
- Whether the interface should show a notice that sample data is in use.
- Secret store and egress rules, needed only when a real provider is added.
