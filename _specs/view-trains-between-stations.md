# Spec for View Trains Between Stations

branch: bob/feature/view-trains-between-stations-01
figma_component (if used): n/a

## Summary
Let a user pick a source station, a destination station and a journey date, and see the list of trains that run between those two stations on that date. Each train in the list shows enough information to decide which train to take: name and number, departure and arrival times, journey duration and the days of the week it runs. This is the first search flow of railgadi and the entry point for later features such as ticket availability.

## Functional Requirements
- A search form with three inputs: From station, To station and Journey date.
- Station inputs offer type-ahead suggestions from the shared station data. Suggestions match on station name and station code. The user must choose a station from the list; free text that matches no station is not accepted.
- The journey date defaults to today, calculated in `Asia/Kolkata`. Dates are shown as `dd/mm/yyyy` and sent to the API as `yyyy-mm-dd`.
- The journey date cannot be in the past. A reasonable upper limit on how far ahead a date can be chosen is applied (see Open Questions).
- A control lets the user swap the From and To stations.
- Validation rules live in `shared/` and run on both the client and the server. The server never trusts client validation and rejects invalid requests with a generic error.
- Submitting a valid search requests the list of trains between the two stations for the date. The server calls the train data provider and returns a normalised result to the client.
- Each result row shows: train number, train name, source and destination stations, departure time, arrival time, total duration, and the days of the week the train runs.
- Trains that do not run on the chosen date's weekday are either hidden or clearly marked as not running that day (see Open Questions).
- Results are sorted by departure time by default.
- While the search is in progress the page shows a loading state. When there are no trains, the page shows an empty state that suggests changing the stations or date. When the provider fails or is unavailable, the page shows a generic, friendly error with a retry action.
- The search values are reflected in the page URL so a result page can be refreshed or shared and shows the same search.
- The page is fully usable with a keyboard and a screen reader, and meets WCAG 2.2 AA.
- Server rate-limits the endpoint. Server logs never include user input, secrets or provider error messages.

## Figma Design Reference (only if referenced)
- File: n/a
- Component Name: n/a
- Key visual constraints: Use Carbon Design System components and tokens; layout follows the Carbon 2x grid and works on mobile, tablet and desktop widths.

## Possible Edge Cases
- From and To are the same station.
- Station code or name that is not in the station data.
- Journey date is today and some trains have already departed.
- Journey date is in the past, malformed, or not a real calendar date (for example 31/02).
- Date near midnight where the user's local date differs from the `Asia/Kolkata` date.
- Trains that cross midnight, or run for more than 24 hours, so the arrival day differs from the departure day.
- Trains that do not run on the chosen weekday.
- No trains between the two stations.
- Very long result lists.
- Provider timeout, error response, or malformed data.
- User double-submits or changes the search while a request is in flight.
- Direct URL access with missing or invalid search parameters.

## Acceptance Criteria
- A user can select two different valid stations and a valid date and see a list of trains between them.
- Every result row shows train number, name, departure time, arrival time, duration and running days.
- Invalid input (same stations, unknown station, past or invalid date) shows an inline, accessible error message and does not call the provider.
- The server rejects the same invalid input independently of the client.
- Loading, empty and error states are each shown in the right situation.
- Swapping stations updates both fields and keeps the date.
- Opening a result URL directly reproduces the same search.
- "Today" and the default date follow `Asia/Kolkata`.
- The page passes automated accessibility checks and can be completed with the keyboard alone.
- No secrets, user input or provider error messages appear in server logs or client-visible errors.

## Open Questions
- Which train data provider and API will be used, and how are its credentials and rate limits managed? For now use the dummy APIs
- Should trains not running on the chosen weekday be hidden or shown as disabled? hidden
- How far ahead can a user pick a journey date (for example 60 or 120 days)? 90 days
- Is the station list bundled as static data in `shared/`, and how is it kept up to date? now we will keep static data. Keep the provision to get the live data for a later stage
- Should the results support filters (departure time, train type) or alternative sorting in this first version? Yes support filters (departure time, train type)
- Should results be cached on the server, and for how long?  Cache for 24 hours 
- Should the page remember the user's recent searches? no

## Testing Guidelines
Create a test file(s) in the ./tests folder (create it if it does not exist) for the new feature, and create meaningful tests for the following cases, without going too heavy:
- Shared validation: accepts a valid search; rejects same From and To, unknown station codes, past dates, malformed and impossible dates.
- Date helpers: "today" is calculated in `Asia/Kolkata`, and `dd/mm/yyyy` and `yyyy-mm-dd` conversion round-trips correctly.
- Server endpoint: returns normalised trains for a valid request, returns a generic 400 for invalid input, and returns a generic error without provider details when the provider fails.
- Search form component: station suggestions filter by name and code, swap works, and inline errors are shown and announced for invalid input.
- Results component: renders loading, empty, error and populated states, including a train that arrives on a later day.
- End-to-end: a user completes a search by keyboard and sees results; the page has no axe-core violations.
