# Project memory

## Product intent & audience

- TrendLens AI — 短视频用户行为分析作品集网站（已完成主体开发，imported from GitHub），非新项目。核心功能：行为分析、互动率趋势、留存分层、分析报告生成、CSV 导入、手动录入。
- User communicates in Chinese and expects concise, factual reports; wants direct implementation (not just suggestions), plus a summary of changed files, formulas, and test results after work.
- Data layer: `DataProvider` 全局共享数据集；演示数据为确定性伪随机生成（SSR/客户端一致）；预留 `AnalyticsDataSource`（MySQL）与 `ReportGenerator`（AI）接口以备后续接入。

## Brand personality & voice

- Product copy is in Chinese; uses 「无法计算」 for undefined ratios rather than 0%.

## Visual design & UX direction

- Pages/routes: `/` 首页概览（卡片 + DAU 走势）、`/behavior` 行为分析（6 指标卡、互动率口径卡、四线趋势图、CSV 导入、模板下载、手动录入、明细表）、`/retention` 留存分析（双轴趋势、用户分层对比、每日回访明细）、`/report` 报告（四段式报告，导出 Markdown + 打印）。
- Metrics-definition/口径卡片 pattern: each metric has a definition card and inline tooltip notes; fallback text like 「无法计算（有效播放次数为0）」.
- Stack visual side: Tailwind CSS 4 + Recharts；TanStack Start/Router。
- User forbids changing layout, colors, navigation, or existing functionality; edits must be narrowly scoped.

## Decisions, constraints & rationale

- Stack: Vite + React 19 + TanStack Start/Router + Tailwind 4 + Recharts; Vitest + Testing Library. Originally Bun (`bun.lock`); **pnpm works**; npm fails parsing `overrides` in package.json; Bun unavailable in sandbox.
- Interaction-rate口径: 综合互动次数率 = (likes+comments+follows)/plays×100%; 分率 = each/plays×100%. plays=0 → 「无法计算」; counts interactions, may exceed 100% — not an error.
- CSV 校验完善：真实日历日期（含闰年）、重复日期整单拒绝、空值/负数/小数、回访分子>分母拦截；互动次数超播放 2 倍仅警告；提示区分「已跳过/已保留」。上传数据与演示数据严格隔离。
- Key files: `src/lib/metrics.ts`, `metric-definitions.ts`, `report-engine.ts`, `analytics-types.ts`, `src/routes/index|behavior|retention|report.tsx`.
- Verification baseline (2025 audit turn): lint 无警告、tsc 无错误、44/44 tests、build 成功（~0.9s）。
- Preview behavior: platform-managed; agent cannot start the resident dev server (sandbox-blocked on port 8080); user refresh/reopen relaunches it.
- **Sandbox restart recovery pattern (observed twice)**: after "Picking up where you left off", node_modules is wiped → reinstall deps with pnpm, re-verify (typecheck/build/tests), then ask user to refresh/reopen preview. No source changes needed.
- Constraints honored: read-only audit turn completed with zero modifications; no new deps; no publishing; no framework changes; no login/db features.

## Open questions & assumptions

- Known minor issues (user-acknowledged priorities, not yet fixed): ① 手动录入日期默认值硬编码 `2026-12-01`（建议改为今天）；② 演示数据起点 `2026-11-01` 会逐渐过时（建议相对当前日期滚动生成）；③ 报告页可加「复制为纯文本」（增强项）。
- Unknown: whether `overrides` in package.json is strictly necessary (removal off-limits); routing internals beyond observed route files.
- Assumed: pnpm remains reliable for all future package ops.
- No functional defects found in audit; user acceptance of audit report not yet confirmed.