# Project memory

## Product intent & audience

- Project: TrendLens AI (imported from GitHub) — 短视频日度数据分析应用，含行为分析、互动率趋势、留存分层、分析报告生成等功能。
- User communicates in Chinese and expects concise, factual reports; wants direct implementation (not just suggestions), plus a summary of changed files, formulas, and test results after work.

## Brand personality & voice

- No explicit brand/voice signals yet; product copy is in Chinese, uses 「无法计算」 for undefined ratios rather than 0%.

## Visual design & UX direction

- Pages observed: 首页概览卡、行为分析页（互动率指标卡）、互动次数率趋势图（四线：综合互动次数率/点赞率/评论率/关注率）、留存页用户分层表、分析报告生成。
- Metrics-definition/口径卡片 pattern: each metric has a definition card and inline tooltip notes; fallback text like 「无法计算（有效播放次数为0）」.
- User forbids changing layout, colors, navigation, or existing functionality; edits must be narrowly scoped.

## Decisions, constraints & rationale

- Stack: Vite + React, originally Bun (`bun.lock`); **pnpm works** for install (~15s, ~510 packages); npm fails parsing `overrides` in package.json; Bun unavailable in sandbox.
- Interaction-rate口径 implemented: 综合互动次数率 = (likes+comments+follows)/plays×100%; 点赞率/评论率/关注率 = each/plays×100%. plays=0 → 「无法计算」; counts interactions (not deduped users), may exceed 100% — not an error.
- Key files: `src/lib/metrics.ts`, `src/lib/metric-definitions.ts`, `src/lib/report-engine.ts`, `src/routes/behavior.tsx` / `index.tsx` / `retention.tsx`, `src/lib/analytics-types.ts`.
- Verification baseline: 24 tests pass, type check passes, full build succeeds.
- Preview behavior: platform-managed; agent cannot start the resident dev server (sandbox-blocked on port 8080); user refresh/reopen relaunches it.
- **Sandbox restart recovery pattern (observed twice)**: after "Picking up where you left off", node_modules is wiped → dev server can't start → preview stays masked. Fix: reinstall deps with pnpm, re-verify (typecheck/build), then ask user to refresh/reopen preview. No source changes needed.
- Constraints honored: no source modifications when not needed, no rebuilds/framework changes, no unrelated refactors, no new features (no login/db), no publishing.

## Open questions & assumptions

- Unknown: styling stack (Tailwind? CSS framework?), routing internals beyond observed route files.
- Unknown: whether `overrides` in package.json is strictly necessary (removal off-limits).
- Assumed: pnpm remains reliable for all future package ops (worked twice, unconfirmed long-term).
- Preview recovery via user refresh/reopen is assumed fixed; user hasn't explicitly confirmed acceptance for either the earlier or the latest (node_modules wipe) incident.
- Latest interaction-rate work was found already present in codebase; verified rather than modified — user acceptance not yet confirmed.