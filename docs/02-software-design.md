# Software Design: View Trains Between Stations

Related: [Functional Requirements](01-functional-requirements.md), [Architecture](03-architecture.md), [Plan](view-trains-between-stations-plan.md)

This document describes modules, types, rules and contracts. It contains no production code; type sketches show shape only.

## 1. Repository layout

```
package.json                npm workspaces root
tsconfig.base.json
shared/                     @railgadi/shared
  src/stations/             station data, StationSource interface, lookup
  src/dates/                date helpers
  src/validation/           validateSearch
  src/filters/              departure-time bands, train-type helpers, applyFilters
  src/types/                domain and API types
server/
  src/index.ts              reads config, starts the server
  src/app.ts                createApp(deps): Express app factory
  src/config.ts             environment parsing and validation
  src/routes/trains.ts      GET /api/trains
  src/routes/health.ts      /healthz, /readyz
  src/services/trainService.ts
  src/providers/            TrainProvider interface, mock provider, sample data
  src/middleware/           rate limit, request id, error handler
  src/logging/logger.ts
client/
  src/main.tsx, App.tsx
  src/features/search/      SearchForm, StationCombo, SwapButton
  src/features/results/     TrainResults, TrainCard, state components
  src/features/filters/     FilterPanel
  src/hooks/                useTrainSearch, useSearchUrl
  src/api/trainsApi.ts
  src/styles/               SCSS Modules
tests/
  unit/, component/, e2e/
```

## 2. Shared package

### 2.1 Types (shape only)

```
StationCode        string, 2 to 5 uppercase letters or digits
Station            { code, name, state }
ApiDate            string, yyyy-mm-dd
Weekday            "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"
TrainType          "RAJDHANI" | "SHATABDI" | "DURONTO" | "SUPERFAST" | "EXPRESS" | "PASSENGER"
SearchParams       { from: StationCode, to: StationCode, date: ApiDate }
Train              { number, name, type: TrainType,
                     from: { code, departureTime },
                     to:   { code, arrivalTime, dayOffset },
                     durationMinutes, runsOn: Weekday[] }
DepartureBand      "BEFORE_6" | "6_TO_12" | "12_TO_18" | "18_OR_LATER"
TrainFilters       { bands: DepartureBand[], types: TrainType[] }
SearchFieldErrors  { from?, to?, date? }  values are error codes, not sentences
ApiError           { error: { code } }
```

`departureTime` and `arrivalTime` are `HH:mm` strings in 24-hour local station time. `dayOffset` is the number of calendar days after departure (0, 1, 2 and so on). `runsOn` is the weekdays on which the train departs from the From station.

The train types are the initial set for the mock data and can be extended.

### 2.2 Date helpers

| Function | Behaviour |
|---|---|
| `todayInKolkata(now?)` | Returns today's `ApiDate` using `Intl.DateTimeFormat` with `timeZone: "Asia/Kolkata"`. `now` is injectable for tests. |
| `isValidCalendarDate(apiDate)` | True only for real dates. Rejects 2026-02-31. |
| `addDays(apiDate, n)` | Calendar arithmetic on the string date. |
| `toDisplayDate(apiDate)` and `toApiDate(display)` | `yyyy-mm-dd` to and from `dd/mm/yyyy`. Round-trips. |
| `weekdayOf(apiDate)` | Weekday of a calendar date, independent of the runtime time zone. |

Dates are never stored or compared through a local-time `Date` object, which avoids off-by-one errors near midnight.

### 2.3 `validateSearch(input, now?)`

Input is untrusted `{ from, to, date }` of unknown type. Output is `{ ok: true, value }` or `{ ok: false, errors: SearchFieldErrors }`.

Rules, applied per field so all errors are reported together:

1. `from` and `to` must be strings, match the code pattern, and exist in the station data. Codes are upper-cased before lookup.
2. `to` must differ from `from`.
3. `date` must match `yyyy-mm-dd`, be a real date, be `>= today` and be `<= today + MAX_ADVANCE_DAYS`.

Error codes: `REQUIRED`, `UNKNOWN_STATION`, `SAME_STATION`, `INVALID_DATE`, `DATE_IN_PAST`, `DATE_TOO_FAR`. The client turns codes into user text; the server never echoes input.

`MAX_ADVANCE_DAYS` is 90 and lives in one constants file.

### 2.4 Station data and source

- `StationSource` is an interface with `getAll()` and `find(query, limit)`.
- The only implementation for now is `StaticStationSource`, reading a typed array in `shared/src/stations/` into a `Map` keyed by code.
- `find` is case-insensitive and ranks code prefix, then name prefix, then name substring.
- A unit test checks that codes are unique and well formed.
- Adding live station data later means a new `StationSource` implementation; validation and the UI use the interface only. Live data needs an API (server-side) because `shared/` is bundled into the browser; the design for that is a later change.

### 2.5 Filter helpers

- `bandOf(departureTime)` returns the `DepartureBand`: before 06:00, 06:00 to 11:59, 12:00 to 17:59, 18:00 or later.
- `availableTypes(trains)` returns the train types present, in a fixed display order.
- `applyFilters(trains, filters)` keeps a train when (no bands selected or its band is selected) and (no types selected or its type is selected). Order is preserved.

## 3. Server

### 3.1 App factory

`createApp({ provider, config, logger, clock })` returns an Express 5 app. Dependencies are injected so tests use fake providers and a fixed clock.

Middleware order:

1. Request id.
2. `helmet` with a strict Content Security Policy (self only, no inline scripts).
3. Structured request logging (method, route template, status, duration, request id).
4. Rate limiter on `/api`. No body parser is needed; the endpoint is `GET` only.
5. Routes.
6. Static client files and single-page fallback (production only).
7. Not-found handler.
8. Error handler.

Express 5 forwards rejected promises from async handlers to the error handler, so handlers need no try/catch wrappers.

### 3.2 Route: `GET /api/trains`

1. Read `from`, `to`, `date` from the query string. Reject repeated parameters.
2. Run `validateSearch`. On failure respond `400 INVALID_REQUEST` with no field detail and no input.
3. Call `trainService.search(params)`.
4. Respond `200` with `{ trains }`.

### 3.3 `TrainService.search`

- Cache key `from|to|date`. On a hit return the cached list.
- On a miss, if the same search is already in flight, wait for that promise; otherwise call the provider with a timeout.
- Keep trains whose `runsOn` includes `weekdayOf(date)`.
- Sort by `departureTime`, then by train number.
- Store the final list in the cache: 24 hour TTL, at most 500 entries, oldest evicted first. Errors are never cached.
- The cache is behind a small interface so a shared cache can replace it later.

Note: the cache stores the unfiltered-by-user list. User filters are applied in the browser, so the cache and the API are not affected by filters.

### 3.4 Provider interface and mock provider

```
TrainProvider.findTrains(params, signal): Promise<ProviderTrain[]>
```

**Mock provider.** The sample data is a list of trains, each with:

- number, name, type;
- `originRunsOn`: weekdays on which the train leaves its first station;
- ordered stops: station code, arrival time, departure time and the day offset from the first departure.

Matching for a search from A to B:

1. Keep trains that have both A and B as stops, with A before B.
2. Departure at A is the stop's departure time; arrival at B is the stop's arrival time.
3. `dayOffset` is the day offset of B minus the day offset of A.
4. Duration is the difference in minutes between the two absolute times.
5. `runsOn` at A is `originRunsOn` shifted forward by A's day offset, so the weekday filter uses the weekday on which the train leaves A.

Sample data requirements: every type in the `TrainType` list appears; at least one train runs only on some weekdays; at least one arrives the next day; at least one journey is longer than 24 hours; at least one popular pair has many trains to exercise long lists; every station code exists in the station data (checked by a test).

**Real provider later.** A new class implementing `TrainProvider`, registered by configuration. It is expected to apply the timeout, validate the response and map it into the same `ProviderTrain` shape. No other module changes. It is not built now.

Provider failures are converted into two internal error types, `UpstreamTimeoutError` and `UpstreamError`. Original messages are discarded at the provider boundary.

### 3.5 Error mapping

| Condition | Status | Code |
|---|---|---|
| Validation failure | 400 | `INVALID_REQUEST` |
| Rate limit | 429 | `RATE_LIMITED` |
| `UpstreamTimeoutError` | 504 | `UPSTREAM_TIMEOUT` |
| `UpstreamError` or bad provider data | 502 | `UPSTREAM_ERROR` |
| Unknown route under `/api` | 404 | `NOT_FOUND` |
| Anything else | 500 | `INTERNAL_ERROR` |

The error handler logs the error category and request id only, never the original message.

### 3.6 Configuration

Parsed and validated at start-up by `config.ts`; the process exits on invalid configuration, naming the variable but not its value. Variables are listed in the [deployment specification](04-deployment-specification.md), section 5. The bind address must be explicit; `0.0.0.0` and `::` are rejected.

### 3.7 Logging

Structured JSON through `pino`. Allowed fields: time, level, request id, method, route template, status, duration, error category. Not allowed: query string, headers, client address, provider messages.

### 3.8 Rate limiting

`express-rate-limit`: 30 requests per minute per client on `/api`, standard `RateLimit` headers, `429` with the generic body. The `trust proxy` setting comes from configuration.

## 4. Client

### 4.1 Component tree

```mermaid
flowchart TD
  App --> Shell[Header, SkipToContent, Content]
  Shell --> Page[SearchPage]
  Page --> Form[SearchForm]
  Page --> Filters[FilterPanel]
  Page --> Results[TrainResults]
  Form --> FromCombo[StationCombo from]
  Form --> Swap[SwapButton]
  Form --> ToCombo[StationCombo to]
  Form --> Date[DatePicker]
  Form --> Summary[ErrorSummary]
  Results --> States[Loading, Empty, NoMatch, Error, List]
  States --> Card[TrainCard]
```

### 4.2 Components

| Component | Carbon parts | Notes |
|---|---|---|
| `SearchForm` | `Form`, `Button`, `InlineNotification` | Runs `validateSearch` on submit and on blur. Moves focus to the error summary on failure. |
| `StationCombo` | `ComboBox` | Items from `StationSource.find`. Visible label. Selecting stores a station code. |
| `SwapButton` | `IconButton` | Accessible name "Swap From and To stations". Announces the swap in a polite live region. |
| `DatePicker` | `DatePicker`, `DatePickerInput` | Format `d/m/Y`; `minDate` today, `maxDate` today plus 90 days, from the shared helpers. |
| `FilterPanel` | `CheckboxGroup`, `Checkbox`, `Button` | Two groups: departure time bands and train types. Clear filters action. Shown when a search has results. |
| `TrainResults` | `SkeletonText`, `Tile`, `Tag`, `Button` | One polite live region announces outcomes and count changes. |
| `TrainCard` | `Tile`, `Tag` | Number, name, type, times, duration, "+N day" tag, running days as text. |

Custom layout and spacing use Carbon tokens in SCSS Modules. Layout uses Carbon `Grid` and `Column`. No inline styles.

### 4.3 State and data flow

- `useSearchUrl` reads and writes `from`, `to` and `date` with `history.pushState` on submit and listens to `popstate`. On load it validates with the shared function.
- `useTrainSearch(params)` returns `{ status, trains, retry }`; `status` is `idle`, `loading`, `success` or `error`. It owns an `AbortController`; a new search aborts the previous one, and an aborted response never updates state.
- Filter selections are component state, not in the URL. They are cleared when a new search starts. The visible list is `applyFilters(trains, filters)`, computed in the browser.
- `trainsApi.search` builds the URL with `URLSearchParams`, treats any non-200 as an error, reads only the error code, and never shows server text.
- No global state library and no router.

### 4.4 Focus and announcements

| Event | Behaviour |
|---|---|
| Submit with errors | Focus moves to the error summary; each message links to its field. |
| Search starts | Live region: "Searching for trains". |
| Search succeeds | Live region: "N trains found"; the results heading receives focus. |
| Search is empty | Live region: "No trains found". |
| Search fails | Live region: "Could not load trains"; Retry is next in tab order. |
| Filter changes | Live region: "X of Y trains shown". Focus stays on the control. |
| Filters exclude everything | Live region: "No trains match the filters"; Clear filters is reachable. |
| Swap | Live region: "Stations swapped". |

### 4.5 Display rules

- Times as `HH:mm`; arrival carries "+N day" when `dayOffset > 0`.
- Duration as `Xh Ym`.
- Dates as `dd/mm/yyyy` through `toDisplayDate`.
- User-facing text lives in one messages file so it can be reviewed against the Carbon content guidelines.

## 5. API contract

### Request

`GET /api/trains?from=NDLS&to=BCT&date=2026-12-20`

### 200 response

```
{
  "trains": [
    {
      "number": "12951",
      "name": "Mumbai Rajdhani",
      "type": "RAJDHANI",
      "from": { "code": "NDLS", "departureTime": "16:55" },
      "to":   { "code": "BCT",  "arrivalTime": "08:35", "dayOffset": 1 },
      "durationMinutes": 940,
      "runsOn": ["MON","TUE","WED","THU","FRI","SAT","SUN"]
    }
  ]
}
```

An empty list is a valid `200`: `{ "trains": [] }`.

### Error response

`{ "error": { "code": "INVALID_REQUEST" } }`. The body never includes messages, stack traces or echoed input.

## 6. Security design

| Concern | Control |
|---|---|
| Injection | Query values are validated against an allowlist (codes in the station data, a real date). Nothing is built into a query or command string. |
| Output encoding | React escapes output; `dangerouslySetInnerHTML` is not used. |
| Information disclosure | Fixed generic error bodies. Error messages, stack traces and provider text are never sent to the client and never written to logs. |
| Abuse | Rate limiting, cache, in-flight sharing, timeouts. |
| Transport | HTTPS at the ingress, TLS 1.2 or higher, HSTS through `helmet`. |
| Secrets | None needed now. A future provider key must come from an environment variable and never be logged or sent to the client. |
| Headers | `helmet` defaults plus a strict CSP; `X-Powered-By` removed. |
| Dependencies | Lock file committed, audit in CI, minimal list (section 7). |

## 7. Dependencies

| Package | Workspace | Purpose |
|---|---|---|
| `react`, `react-dom` | client | UI |
| `@carbon/react`, `sass` | client | Components and styles |
| `vite`, `@vitejs/plugin-react` | client | Build and dev server |
| `express`, `helmet`, `express-rate-limit` | server | HTTP, headers, rate limiting |
| `pino` | server | Structured logging |
| `typescript`, `eslint`, `prettier` | root | Tooling |
| `vitest`, `@testing-library/react`, `supertest` | dev | Unit, component and endpoint tests |
| `@playwright/test`, `@axe-core/playwright` | dev | End-to-end and accessibility tests |

Use the latest stable version of each at install time, and confirm it is actively maintained with no high or critical advisories. `zod` is not needed now; add it only when a real provider's responses must be validated. Do not add other packages without a recorded reason.

## 8. Test design

| Test group | Location | Tooling | Key cases |
|---|---|---|---|
| Shared validation | `tests/unit/validation.test.ts` | Vitest | Valid search; same stations; unknown code; past date; 31/02; beyond 90 days; lower-case code accepted. |
| Date helpers | `tests/unit/dates.test.ts` | Vitest, fixed clock | Kolkata "today" just before and after midnight there; round trip; weekday. |
| Filter helpers | `tests/unit/filters.test.ts` | Vitest | Band edges (05:59, 06:00, 11:59, 12:00, 17:59, 18:00); no selection keeps all; band and type combined. |
| Mock provider | `tests/unit/mockProvider.test.ts` | Vitest | Stop order; day offset; duration over 24 hours; weekday shift; all sample stations exist. |
| Server endpoint | `tests/unit/trains.route.test.ts` | Vitest, supertest, fake provider | Success and shape; 400 without provider call; 502 and 504 with no provider text; 429; weekday filter; sort; cache hit; failures not cached. |
| Search form | `tests/component/SearchForm.test.tsx` | Vitest, Testing Library | Suggestions by name and code; swap keeps date; inline errors announced; focus on summary. |
| Results and filters | `tests/component/TrainResults.test.tsx` | Vitest, Testing Library | Loading, empty, error with retry, populated, "+1 day" row, filter count, no-match state, Clear filters. |
| End to end | `tests/e2e/search.spec.ts` | Playwright, axe-core | Keyboard-only search and filtering; URL reload; no axe violations in each state. |
