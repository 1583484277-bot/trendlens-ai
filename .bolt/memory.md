# Project memory

## Product intent & audience

- Project: TrendLens AI (imported from GitHub) — 短视频日度数据分析应用，含行为分析、互动率趋势、留存分层、分析报告生成等功能。
- User communicates in Chinese and expects concise, factual reports; wants direct implementation (not just suggestions), plus a summary of changed files, formulas, and test results after work.

## Brand personality & voice

- No explicit brand/voice signals yet; product copy is in Chinese, uses 「无法计算」 for undefined ratios rather than 0%.

## Visual design & UX direction

- Pages observed: 首页概览卡、行为分析页（互动率指标卡）、互动次数率趋势图（四线：综合互动次数率/点赞率/评论率/关注率，图例+旁注提示）、留存页用户分层表、分析报告生成。
- Uses a metrics-definition/口径卡片 pattern: each metric has a definition card and inline tooltip notes; page displays fallback text like 「无法计算（有效播放次数为0）」.
- User forbids changing layout, colors, navigation, or existing functionality; edits must be narrowly scoped.

## Decisions, constraints & rationale

- Stack: Vite + React, managed with Bun originally (`bun.lock`); Bun unavailable in sandbox, **npm fails** parsing `overrides` in package.json — use **pnpm** (~510 packages). Bolt sandbox forces strictly bound dev port 8080 via config wrapper.
- Interaction-rate metric口径 (now fully implemented): 综合互动次数率 = (likes+comments+follows)/plays×100%; separate 点赞率/评论率/关注率 = each/plays×100%. plays=0 → 「无法计算」. Explanation required: counts interactions (not deduped users), may exceed 100%, not inherently an error.
- Key files: `src/lib/metrics.ts` (calculations), `src/lib/metric-definitions.ts` (说明), `src/lib/report-engine.ts` (报告), `src/routes/behavior.tsx` / `index.tsx` / `retention.tsx`, `src/lib/analytics-types.ts`.
- Verification baseline: 24 tests pass (includes interaction-rate >plays-not-error and plays=0 edge tests), type check passes, full build succeeds.
- Platform-managed preview: agent cannot start the resident dev server (sandbox-blocked); user refresh/reopen preview relaunches it. Earlier "Working on it..." root cause was no listener on 8080.
- Constraints honored: no rebuilds, no framework changes, no unrelated refactors, no new features (no login/db), no publishing.

## Open questions & assumptions

- Unknown: styling stack (Tailwind? CSS framework?), routing internals beyond observed route files.
- Unknown: whether `overrides` in package.json is strictly necessary (removal off-limits).
- Assumed: pnpm for all future package ops (unconfirmed).
- Prior resolution path (refresh/reopen preview to relaunch dev server) — assumed fixed; user hasn't explicitly confirmed.
- Latest interaction-rate work was found already present in codebase; verified rather than modified — user has not yet confirmed acceptance of that finding.