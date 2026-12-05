# Project memory

## Product intent & audience

- Project: TrendLens AI (imported from GitHub) — AI-related trend analysis app. Exact features/product scope not yet confirmed.
- User's goal this phase: get the Preview panel loading; communicates in Chinese, expects concise factual diagnostic reports before any changes.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- No layout/aesthetic details inferred (user forbade touching layout/functionality during diagnosis).

## Decisions, constraints & rationale

- Stack: Vite + React. Dev command is `vite dev`; project has a config wrapper that, in the Bolt sandbox, forces a **strictly bound fixed port 8080**.
- Project managed with **Bun** originally (`bun.lock`); Bun unavailable here. **npm fails** parsing the `overrides` block in `package.json` — do not retry npm. **pnpm works** (~510 packages installed).
- Health verified: type check passes, full build succeeds, **24 tests pass**, no runtime errors.
- Root cause of persistent "Working on it...": no Vite dev server was running and nothing listened on port 8080, so the preview proxy had nothing to connect to. Deps are now installed; code/config are fine. Platform dev server likely failed to start once (before deps were ready) and never auto-retried.
- The agent **cannot start the resident dev server** (blocked by sandbox security; the Bolt platform manages the preview dev server itself, launching it when the preview opens). Resolution path: user refreshes the browser page or reopens the preview panel to relaunch it.
- Constraints honored across turns: no rebuilds, no layout changes, no feature removal/replacement, no publishing; diagnosis limited to environment/config inspection.

## Open questions & assumptions

- Assumption: a user-initiated browser refresh / preview reopen will relaunch the dev server and load the preview — awaiting user confirmation.
- Unknown: full feature set, page structure, styling stack (CSS framework/Tailwind?).
- Unknown: whether `overrides` block in `package.json` is strictly necessary; removing it could simplify installs but was off-limits.
- Unobserved: actual dev-server startup logs after pnpm install (agent cannot observe a platform-managed preview session from inside).
- Future package operations should likely use pnpm consistently (assumed yes, unconfirmed by user).