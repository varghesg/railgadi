# railgadi project rules

railgadi shows trains running between stations, ticket availability, PNR status and live train running status.

## Planned structure (npm workspaces)

- `client/`: React 19 + Vite, Carbon Design System (`@carbon/react`), SCSS Modules
- `server/`: Node.js 22+, Express 5, `helmet`, `express-rate-limit`
- `shared/`: TypeScript used by client and server (`@railgadi/shared`): validation, date helpers, station data
- `tests/`: Vitest + React Testing Library (unit/component), Playwright + axe-core (end-to-end)

None of these folders exist yet. Create them only when a spec calls for them.

## Standards

- TypeScript in strict mode.
- Validation rules live in `shared/` and run on both client and server. The server never trusts client validation.
- Use Carbon components and design tokens. Custom styles go in SCSS Modules, not inline `style` props.
- Dates are plain calendar dates handled as strings (`dd/mm/yyyy` for display, `yyyy-mm-dd` for the API). "Today" is calculated in `Asia/Kolkata`.
- Secrets come from environment variables only. `.env` files stay out of version control.
- Server logs never include secrets, user input or provider error messages.
- No `console.log` or leftover debug code in committed source.
- Keep dependencies minimal.

## Workflow

- `/spec <idea>` creates a branch and a spec in `_specs/`.
- `/review` runs the accessibility and code-quality reviewers in `agents/`.
- `/commit` proposes a commit message for staged changes.
