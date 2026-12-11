# Functional Requirements: View Trains Between Stations

Spec: [`_specs/view-trains-between-stations.md`](../_specs/view-trains-between-stations.md)

Related: [Plan](view-trains-between-stations-plan.md), [Software Design](02-software-design.md)

Keywords: **must** is mandatory, **should** is recommended.

## 1. Purpose

Let a user find the trains that run between two stations on a given date, and narrow the list by departure time and train type.

## 2. Users and use cases

Primary user: a traveller on a phone, tablet or desktop browser, including keyboard and screen-reader users.

| ID | Use case |
|---|---|
| UC-1 | Search trains between two stations for a date. |
| UC-2 | Correct a mistake after a validation error. |
| UC-3 | Swap From and To to look up the return journey. |
| UC-4 | Reload or share a results page and see the same search. |
| UC-5 | Retry after a temporary failure. |
| UC-6 | Narrow the results by departure time and train type. |

## 3. Functional requirements

### 3.1 Search form

| ID | Requirement |
|---|---|
| FR-01 | The page must show a search form with From station, To station and Journey date. |
| FR-02 | The station fields must suggest stations while the user types, matching station name and station code, ignoring case. |
| FR-03 | A station field must only accept a station chosen from the list. Free text matching no station must be rejected with an inline error. |
| FR-04 | The Journey date must default to today in `Asia/Kolkata`, whatever the browser's time zone. |
| FR-05 | Dates must be displayed as `dd/mm/yyyy` and sent to the API as `yyyy-mm-dd`. |
| FR-06 | The Journey date must not be earlier than today (`Asia/Kolkata`) and must not be later than today plus 90 days. The limit is one shared constant. |
| FR-07 | A swap control must exchange From and To and keep the date. |
| FR-08 | The form must show an inline error next to each invalid field. A failed submit must move focus to an error summary that links to each field. |
| FR-09 | The Search button must be disabled while a request is in flight. |

### 3.2 Validation

| ID | Requirement |
|---|---|
| FR-10 | These rules must be implemented once in `shared/` and used by both client and server: stations exist in the station data; From and To differ; the date is a real calendar date; the date is within the allowed range. |
| FR-11 | The server must validate every request itself and must not rely on client validation. |
| FR-12 | Invalid input must never reach the provider. |

### 3.3 Search and results

| ID | Requirement |
|---|---|
| FR-13 | Submitting a valid search must request the trains for the two stations and the date from the server. |
| FR-14 | The server must get trains from the train provider and return a normalised result. The client must not call the provider. |
| FR-15 | Each result must show: train number, train name, train type, From and To stations, departure time, arrival time, total duration, and the weekdays the train runs. |
| FR-16 | When a train arrives on a later day than it departs, the result must say so (for example "+1 day"). |
| FR-17 | The server must remove trains that do not run on the weekday of the chosen date. |
| FR-18 | Results must be sorted by departure time, earliest first. |
| FR-19 | The result list must handle long lists without freezing the page. |
| FR-20 | A newer search must cancel an older search still in flight, and an old response must never replace a newer one. |

### 3.4 Filters

| ID | Requirement |
|---|---|
| FR-21 | After a search the page must offer filters for departure time and train type. |
| FR-22 | The departure-time filter must offer four bands of the departure time at the From station: before 06:00, 06:00 to 11:59, 12:00 to 17:59, and 18:00 or later. Several bands may be selected. |
| FR-23 | The train-type filter must list the train types present in the current results. Several types may be selected. |
| FR-24 | With no selection in a filter, that filter must not restrict the list. When both filters have selections, a train must match both (a band and a type). |
| FR-25 | Filters must apply immediately to the loaded list without a new request, and the count of shown trains out of loaded trains must be visible. |
| FR-26 | When filters exclude every train, the page must show a "no trains match the filters" state with a Clear filters action. This state must be different from the "no trains found" state. |
| FR-27 | Filters must reset when a new search is submitted. |

### 3.5 States

| ID | Requirement |
|---|---|
| FR-28 | While a search is in flight the page must show a loading state and tell assistive technology that results are loading. |
| FR-29 | When no trains match the search, the page must show an empty state that suggests changing the stations or date. |
| FR-30 | When the search fails, the page must show a generic, friendly error with a Retry action and no provider or system details. |
| FR-31 | When a search finishes or a filter changes the count, assistive technology must be told the outcome (for example "12 trains found", "5 of 12 trains shown"). |

### 3.6 URL

| ID | Requirement |
|---|---|
| FR-32 | A search must be reflected in the page URL as `?from=<code>&to=<code>&date=<yyyy-mm-dd>`. |
| FR-33 | Opening such a URL must fill the form and run the same search. |
| FR-34 | A URL with missing or invalid parameters must show the form with valid values filled in and invalid ones flagged, and must not call the provider. |
| FR-35 | The browser Back and Forward buttons must restore earlier searches. |

### 3.7 Server behaviour

| ID | Requirement |
|---|---|
| FR-36 | The server must rate-limit the search endpoint per client and answer limit breaches with HTTP 429. |
| FR-37 | The server must apply a timeout to every provider call. |
| FR-38 | The server must cache successful results in memory for 24 hours per From, To and date, with a size limit. Failures must never be cached. |
| FR-39 | The server must log request outcomes and error categories only. Logs must never contain secrets, user input or provider error messages. |
| FR-40 | The server must return only generic error messages to the client. |

### 3.8 Data sources

| ID | Requirement |
|---|---|
| FR-41 | Train data must come from a built-in mock provider with realistic sample trains: several train types, different running days, trains arriving the next day, and journeys over 24 hours. |
| FR-42 | The mock provider must sit behind the provider interface so a real provider can replace it without changes to the route, service or client. |
| FR-43 | Station data must be static data in `shared/`, accessed through a station-source interface so live data can be added later. |

## 4. Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Accessibility | WCAG 2.2 AA, fully keyboard operable, usable with a screen reader. |
| NFR-02 | Responsive | Works from 320 px wide up, using the Carbon 2x grid. |
| NFR-03 | Performance | Server response p95 under 200 ms excluding provider time; cached responses p95 under 50 ms; filters respond without noticeable delay for at least 500 trains. |
| NFR-04 | Security | OWASP guidance; secrets only from environment variables; HTTPS only when deployed; security headers through `helmet`. |
| NFR-05 | Reliability | The server stays up when the provider is slow or failing. |
| NFR-06 | Browser support | The two latest versions of Chrome, Edge, Firefox and Safari on desktop and mobile. |
| NFR-07 | Maintainability | TypeScript strict mode, no inline styles, no `console.log`, few dependencies. |
| NFR-08 | Privacy | The server must not store searches or personal data. |

## 5. External interface summary

`GET /api/trains?from=<code>&to=<code>&date=<yyyy-mm-dd>`

| Status | Meaning | Body |
|---|---|---|
| 200 | Search succeeded; the list may be empty | `{ "trains": [ ... ] }` |
| 400 | Invalid input | `{ "error": { "code": "INVALID_REQUEST" } }` |
| 429 | Rate limit exceeded | `{ "error": { "code": "RATE_LIMITED" } }` |
| 502 | Provider failed or returned bad data | `{ "error": { "code": "UPSTREAM_ERROR" } }` |
| 504 | Provider timed out | `{ "error": { "code": "UPSTREAM_TIMEOUT" } }` |

The full contract is in [Software Design](02-software-design.md), section 5.

## 6. Edge-case handling

| Edge case from the spec | Handling | Requirements |
|---|---|---|
| From and To are the same | Validation error on To | FR-10 |
| Station not in the data | Validation error | FR-03, FR-10 |
| Date is today and some trains have left | Shown as normal; real-time filtering is out of scope | FR-17 |
| Past, malformed or impossible date (31/02) | Validation error | FR-06, FR-10 |
| Midnight difference between user and `Asia/Kolkata` | "Today" always from the shared Kolkata helper | FR-04 |
| Train crosses midnight or runs over 24 hours | Day offset and duration shown | FR-16 |
| Train does not run that weekday | Removed by the server | FR-17 |
| No trains | Empty state | FR-29 |
| Filters exclude all trains | Separate state with Clear filters | FR-26 |
| Very long result lists | Efficient rendering | FR-19, NFR-03 |
| Provider timeout, error or bad data | Generic error with Retry | FR-30, FR-37, FR-40 |
| Double submit or change while in flight | Disabled button; older request cancelled | FR-09, FR-20 |
| URL with missing or invalid parameters | Form shown, no provider call | FR-34 |

## 7. Traceability to acceptance criteria

| Spec acceptance criterion | Requirements | Verified by |
|---|---|---|
| Valid stations and date show a list of trains | FR-01 to FR-03, FR-13 to FR-15 | Component test, end-to-end test |
| Every row shows number, name, times, duration, running days | FR-15, FR-16 | Results component test |
| Invalid input shows an accessible inline error and does not call the provider | FR-08, FR-10, FR-12 | Shared validation test, form test |
| Server rejects the same invalid input | FR-11 | Endpoint test |
| Loading, empty and error states | FR-28 to FR-31 | Results component test |
| Swap keeps the date | FR-07 | Form test |
| Result URL reproduces the search | FR-32 to FR-34 | End-to-end test |
| "Today" follows `Asia/Kolkata` | FR-04 | Date helper test |
| Accessibility checks and keyboard only | NFR-01 | End-to-end test with axe-core |
| No secrets, user input or provider messages in logs or client errors | FR-39, FR-40 | Endpoint test |
| Filters (added by the Open Questions answers) | FR-21 to FR-27 | Results component test, end-to-end test |
