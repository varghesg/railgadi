# Plan: View Trains Between Stations

Spec: [`_specs/view-trains-between-stations.md`](../_specs/view-trains-between-stations.md)
Branch: `bob/feature/view-trains-between-stations-01`

Companion documents:

- [Functional Requirements](01-functional-requirements.md)
- [Software Design](02-software-design.md)
- [Architecture](03-architecture.md)
- [Deployment Specification](04-deployment-specification.md)

## Top-Level Overview

**Goal.** A user chooses a From station, a To station and a journey date, and sees the trains that run between the two stations on that date. The user can narrow the list by departure time and train type.

**Starting point.** The repository contains only `AGENTS.md`, `README.md`, `_specs/` and `agents/`. The `client/`, `server/`, `shared/` and `tests/` folders named in `AGENTS.md` do not exist yet, so this feature also creates the project structure.

**Decisions taken from the spec's Open Questions and from the user.**

| Topic | Decision |
|---|---|
| Train data | A built-in mock provider inside the server, with realistic sample trains (train type, running days, trains arriving the next day), behind a provider interface. A real provider can replace it later without other changes. No external call, no provider secret. |
| Trains not running on the chosen weekday | Hidden. |
| How far ahead a date can be chosen | 90 days from today in `Asia/Kolkata`. |
| Station list | Static data in `shared/`, behind a small station-source interface so live data can be added later. |
| Filters | Included: departure time and train type. Applied in the browser to the already loaded list. |
| Server cache | In memory, 24 hours. |
| Recent searches | Not included. |

**Approach.** Build bottom-up: shared rules first, then the mock provider and API, then the user interface, then accessibility and end-to-end tests, then packaging. Each sub-task ends with lint, type check and tests passing.

**Out of scope.** Ticket availability, PNR status, live running status, accounts, recent searches, a real provider integration, live station data, and filters stored in the URL.

**Assumptions to confirm during plan validation.**

- Departure-time filter uses four bands of the departure time at the From station: before 06:00, 06:00 to 11:59, 12:00 to 17:59, 18:00 and later.
- Train types in the mock data are: Rajdhani, Shatabdi, Duronto, Superfast, Express and Passenger. The filter lists only types present in the current results.
- Filters reset when a new search is submitted.
- The mock provider is allowed in every environment including production for now, because the spec asks for dummy data.

## Sub-Tasks

### 1. Project scaffolding

**Intent.** Create the npm workspaces structure and tooling that every later task depends on, following `AGENTS.md`.

**Expected Outcomes.**
- `shared/`, `server/`, `client/` and `tests/` exist as workspaces with strict TypeScript.
- `lint`, `typecheck`, `test`, `build` and `dev` scripts run from the root and pass on the empty project.
- `.gitignore` excludes `node_modules`, build output and `.env` files; `.env.example` exists with placeholder values.

**Todo List.**
1. Create the root `package.json` with workspaces and shared scripts.
2. Add a base strict TypeScript configuration and one per workspace.
3. Add ESLint and Prettier configuration, with a rule against `console.log`.
4. Add Vitest configuration, and a Playwright configuration placeholder.
5. Add `.gitignore` and `.env.example`.
6. Install the latest stable versions of the dependencies listed in [Software Design](02-software-design.md), section 7; check each is maintained and has no high or critical advisories.
7. Commit the lock file.

**Relevant Context.** `AGENTS.md` (planned structure and standards); security rules on package versions and `.gitignore`.

**Status.** [x] done

**Notes for the next sub-tasks.**
- TypeScript is pinned to `~6.0.3`, the newest release that `typescript-eslint` supports (its peer range is below 6.1.0). Move to TypeScript 7 once `typescript-eslint` supports it.
- `eslint-plugin-jsx-a11y` is not installed because it does not yet support ESLint 10; accessibility is covered by axe-core in sub-task 7 and the accessibility reviewer.
- `shared` is compiled with `tsc -b` to `shared/dist`; `server` and `client` use that output. Run `npm run build -w shared` (or `npm run typecheck`) after changing `shared` so they see the change. Vitest maps `@railgadi/shared` to `shared/src` so tests do not need a build.
- `shared` and `server` use NodeNext module resolution, so relative imports there must end in `.js`.
- `tests/unit/scaffold.test.ts` is a temporary smoke test. Delete it when the first real tests are added in sub-task 2.
- Scripts at the root: `build`, `lint`, `format`, `typecheck`, `test`, `test:e2e`, `dev:server`, `dev:client`.
- npm 12 blocks install scripts of `esbuild` and `fsevents` by default; the build, tests and `tsx` work without them. Revisit if `tsx` fails on a platform.

### 2. Shared package: stations, dates and validation

**Intent.** Put every rule that both the client and the server need in one place, so the server can re-run the same validation and never trust the client.

**Expected Outcomes.**
- Static station data and lookup helpers.
- Date helpers that treat dates as strings and calculate "today" in `Asia/Kolkata`.
- A single search validation function with per-field error codes.
- Shared types for stations, trains, the API response and API errors.
- Unit tests for validation and date helpers pass.

**Todo List.**
1. Define the shared types and the 90-day limit constant.
2. Add the station data and the station-source interface used for lookup.
3. Implement the date helpers (today, real-date check, add days, weekday, display and API conversion).
4. Implement search validation (known stations, different stations, real date, not in the past, not beyond 90 days).
5. Implement the departure-time band and train-type helpers used by the filters.
6. Write unit tests for the "Shared validation" and "Date helpers" groups of the spec, using a fixed clock.

**Relevant Context.** Spec sections Functional Requirements, Edge Cases and Testing Guidelines; [Software Design](02-software-design.md), section 2.

**Status.** [x] done

### 3. Mock train provider

**Intent.** Supply realistic dummy train data through a provider interface that the real provider can implement later.

**Expected Outcomes.**
- A provider interface with one operation: find trains between two stations for a date.
- A mock provider backed by a set of sample trains with ordered stops, covering all train types, different running days, overnight journeys and journeys over 24 hours.
- The mock returns only trains whose From stop comes before the To stop, with times, duration and day offset worked out.
- Unit tests prove the mock's results, including the weekday and day-offset rules.

**Todo List.**
1. Define the provider interface and the two internal error types (timeout, upstream failure).
2. Create the sample train data and make sure every station used exists in the station data.
3. Implement stop-order matching, departure and arrival times, day offset, duration and running days at the From station.
4. Add a way for tests to inject a failing or slow provider.
5. Write unit tests.

**Relevant Context.** [Software Design](02-software-design.md), section 3.4; [Architecture](03-architecture.md), decision AD-3.

**Status.** [x] done

### 4. Server API

**Intent.** Expose `GET /api/trains` safely: validate, look up through the provider, filter, sort, cache, and return only generic errors.

**Expected Outcomes.**
- Valid requests return a normalised list sorted by departure time, with trains not running on that weekday removed.
- Invalid requests return a generic 400 and never reach the provider.
- Provider failure or timeout returns a generic 502 or 504 with no provider details.
- Results are cached in memory for 24 hours with a size cap; failures are never cached; identical simultaneous searches share one provider call.
- Rate limiting, security headers, structured logging without user input, health endpoints and start-up configuration checks are in place.
- Endpoint tests pass.

**Todo List.**
1. Add configuration parsing with validation and the rule that the bind address is explicit and never all interfaces.
2. Build the Express app factory with request id, `helmet`, rate limiting, logging and the error handler.
3. Implement the train service (weekday filter, sort, cache, in-flight sharing).
4. Implement the route with shared validation and the error mapping.
5. Add `/healthz` and `/readyz`.
6. Serve the built client and single-page fallback in production.
7. Write endpoint tests for success, 400, 429, provider failure, provider timeout, cache hit and no sensitive data in responses or logs.

**Relevant Context.** [Software Design](02-software-design.md), section 3; [Functional Requirements](01-functional-requirements.md), sections 3.3 and 3.6.

**Status.** [x] done

### 5. Client: search form and URL state

**Intent.** Let the user build a valid search with accessible Carbon components, and make every search shareable.

**Expected Outcomes.**
- From and To combo boxes with suggestions by name and code, a swap control, and a date picker limited to today through 90 days ahead, shown as `dd/mm/yyyy`.
- Inline errors and a focused error summary for invalid input, using the shared validation.
- The search is written to the URL and restored from it, including Back and Forward.
- A URL with missing or invalid values shows the form with errors and makes no request.
- Component tests pass.

**Todo List.**
1. Create the app shell with Carbon theme, header, skip link and content area.
2. Build the station combo box and the swap control.
3. Build the date picker with the shared limits.
4. Run shared validation on blur and submit; show inline errors and the error summary; move focus on failure.
5. Implement URL reading and writing.
6. Disable the Search button while a request is in flight.
7. Write component tests for suggestions, swap and announced errors.

**Relevant Context.** [Software Design](02-software-design.md), section 4; Carbon component and accessibility guidance.

**Status.** [x] done

### 6. Client: results, states and filters

**Intent.** Show the trains clearly and let the user narrow them, with every state handled and announced.

**Expected Outcomes.**
- The client calls the API, cancels an older search when a newer one starts, and handles loading, empty, error (with Retry) and success states.
- Each train shows number, name, From and To stations, departure and arrival times, duration, a "+N day" marker when it arrives later, train type and running days.
- A filter panel for departure-time bands and train types, applied instantly in the browser, with a "showing X of Y trains" count, a "no trains match the filters" state and a Clear filters action.
- Outcomes and filter changes are announced to assistive technology.
- Component tests pass.

**Todo List.**
1. Implement the API client and the search hook with cancellation.
2. Build the loading, empty, error and list components.
3. Build the train card with the day-offset marker and running days as text.
4. Build the filter panel and apply the shared filter helpers.
5. Add the live region and focus handling for results.
6. Write component tests for each state, including an overnight train and the filter states.

**Relevant Context.** [Software Design](02-software-design.md), sections 4.3 to 4.5; [Functional Requirements](01-functional-requirements.md), sections 3.3, 3.4 and 3.7.

**Status.** [x] done

### 7. Accessibility review and end-to-end tests

**Intent.** Prove the whole flow works from the keyboard and meets the accessibility requirement.

**Expected Outcomes.**
- A Playwright test completes a search using only the keyboard, uses the filters, and reloads from the URL.
- axe-core finds no violations in the idle, error, loading, empty and results states.
- Layout works from 320 px wide and at 200% zoom.

**Todo List.**
1. Write the end-to-end search test against the built app with the mock provider.
2. Add axe-core scans for each state.
3. Fix any violation found.
4. Check focus order, live-region announcements and reduced-motion behaviour manually.
5. Run the repository's accessibility and code-quality review workflow on the diff.

**Relevant Context.** `agents/a11y-reviewer.md`, `agents/code-quality-reviewer.md`; spec acceptance criteria.

**Status.** [x] done

**Notes.**
- `tests/e2e/searchTrains.spec.ts` covers the keyboard flow, swap, invalid input, axe scans for idle, form-error, loading, results, filtered-empty, empty and error states, and a 320 px overflow check. axe found undersized error-summary links; fixed in `SearchForm.module.scss`.
- Not done: manual checks of focus order, live-region announcements and reduced motion, and the `/review` workflow on the diff.

### 8. Packaging and deployment

**Intent.** Make the app runnable and deployable securely as one container, with a pipeline that enforces the checks.

**Expected Outcomes.**
- A container image built from Red Hat minimal images, running as a non-root user, with a read-only root filesystem.
- Deployment manifests with configuration, probes, resource settings, network policy and pod security settings.
- A pipeline running lint, type check, tests, build, end-to-end tests, dependency scan, SAST, secret scan and image scan.
- The smoke test in the deployment specification passes on a staging deployment.

**Todo List.**
1. Write the container build and `.dockerignore`.
2. Write the deployment manifests described in [Deployment Specification](04-deployment-specification.md).
3. Add the pipeline definition.
4. Run the smoke test and record the result.
5. Confirm the open deployment items listed in section 13 of the deployment specification.

**Relevant Context.** [Deployment Specification](04-deployment-specification.md); security rules on containers, network, secrets and logging.

**Status.** [-] mostly done. `Dockerfile`, `.dockerignore`, `deploy/railgadi.yaml` and `.github/workflows/ci.yml` are written. The image builds, runs as UID 1001 on a read-only root filesystem with all capabilities dropped, and passes the local smoke test (health, security headers, 200 search, 400 for same station and for a date over 90 days, no user input or client address in logs).

**Not done.**
- The image was built from `registry.access.redhat.com/ubi9/nodejs-22-minimal` (pinned by digest) because `registry.redhat.io` needs a Red Hat login. The `Dockerfile` default still points at `registry.redhat.io`.
- Smoke test steps that need the platform were not run: HTTPS and the HTTP redirect.
- No image vulnerability scan, signing or deploy stages in the pipeline, and `deploy/railgadi.yaml` has placeholder image, hostname and TLS secret values. These wait on the open items in section 13 of the deployment specification.
- The manifests were not applied to a cluster.

## Risks

- Mock data may differ from a future real provider; mitigated by mapping everything through one provider interface and one internal train shape.
- Time-zone errors near midnight; mitigated by one shared "today" helper and fixed-clock tests.
- Filters add scope; mitigated by applying them in the browser to the loaded list, so the API and cache are unchanged.
- A 24-hour cache can show stale schedules once a real provider is used; revisit the lifetime then.
- The platform, registry and hostname for deployment are not yet known (see the deployment specification).

## Definition of Done

- Every acceptance criterion in the spec is covered by a test (see the traceability table in the functional requirements).
- Lint, type check and all tests pass with no warnings.
- No `console.log`, debug code, secrets or `.env` files are committed.
- The dependency audit shows no high or critical findings.
- The image builds, runs as a non-root user and passes the smoke test.
