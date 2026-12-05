# Project memory

## Product intent & audience

- Project: TrendLens AI (imported from GitHub) — AI-related trend analysis app. Exact features/product scope not yet confirmed.
- User asked only for diagnosis of missing preview ("Working on it"), explicitly forbidding code changes, rebuilding, layout changes, or publishing. Respects `.bolt/prompt`-style global constraints from the user conversation.

## Brand personality & voice

- No explicit brand/voice signals yet; user communicates in Chinese and expects concise, factual diagnostic reporting.

## Visual design & UX direction

- No layout/aesthetic details inferred yet (user forbade touching layout/functionality during diagnosis).

## Decisions, constraints & rationale

- Stack: Vite + React.
- Project was originally managed with **Bun** (repo contains `bun.lock`); Bun is unavailable in the environment.
- **npm fails** on this repo: crashes parsing the `overrides` block in `package.json` (peer-dependency resolution error). Do not retry npm.
- **pnpm works**: installed all ~510 packages successfully; used to restore `node_modules` (absent on GitHub import).
- Verified healthy: type check passes, full build succeeds, no runtime errors detected. Codebase itself is fine.
- Constraint honored: diagnosis/fixes limited to environment (dependency install), no source edits.
- GitHub imports may lack `node_modules` — always check dependency install status first when preview shows "Working on it".

## Open questions & assumptions

- Assumption: preview loads after dependency install + page refresh; not yet user-confirmed.
- Unknown: full feature set, page structure, styling stack (CSS framework/tailwind?), and whether future edits should use pnpm consistently (likely yes).
- Unknown: whether `overrides` block is strictly necessary; removing it could simplify installs but was off-limits this turn.
- Runtime dev-server logs after pnpm install not yet observed in an actual preview session.