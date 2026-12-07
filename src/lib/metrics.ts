import type { DailyRecord, NumKey } from "./analytics-types";

export function sum(rows: DailyRecord[], k: NumKey) {
  return rows.reduce((a, r) => a + r[k], 0);
}
export function avg(rows: DailyRecord[], k: NumKey) {
  return rows.length ? sum(rows, k) / rows.length : 0;
}
/** 后半段相对前半段的均值变化百分比；不足 2 天或前半段为 0 时返回 null */
export function periodChange(rows: DailyRecord[], k: NumKey): number | null {
  const half = Math.floor(rows.length / 2);
  if (half === 0) return null;
  const a = avg(rows.slice(0, half), k),
    b = avg(rows.slice(-half), k);
  return a ? ((b - a) / a) * 100 : null;
}
/** 有效播放为 0 时无法计算；观看时长的真实 0 值仍返回 0。 */
export function avgWatchPerPlay(rows: DailyRecord[]): number | null {
  const p = sum(rows, "plays");
  return p > 0 ? sum(rows, "watchMinutes") / p : null;
}
export type InteractionBehaviorKey = "likes" | "comments" | "follows";
/** 单项互动行为次数率；分子是行为次数而非去重用户数，因此允许超过 100%。 */
export function interactionBehaviorRate(
  rows: DailyRecord[],
  key: InteractionBehaviorKey,
): number | null {
  const p = sum(rows, "plays");
  return p > 0 ? (sum(rows, key) / p) * 100 : null;
}
/** 综合互动次数率 = (点赞次数 + 评论次数 + 关注次数) ÷ 有效播放次数 × 100%。 */
export function comprehensiveInteractionRate(rows: DailyRecord[]): number | null {
  const p = sum(rows, "plays");
  return p > 0
    ? ((sum(rows, "likes") + sum(rows, "comments") + sum(rows, "follows")) / p) * 100
    : null;
}
/** 加权次日回访率（%）；符合条件用户数合计为 0 时返回 null，不等于真实的 0%。 */
export function retentionRate(rows: DailyRecord[]): number | null {
  const e = sum(rows, "eligibleUsers");
  return e > 0 ? (sum(rows, "returnedUsers") / e) * 100 : null;
}
/** 后半段相对前半段回访率变化（百分点） */
export function retentionChangePts(rows: DailyRecord[]): number | null {
  const half = Math.floor(rows.length / 2);
  if (half === 0) return null;
  const a = retentionRate(rows.slice(0, half)),
    b = retentionRate(rows.slice(-half));
  return a === null || b === null ? null : b - a;
}
export function dateRange(rows: DailyRecord[]) {
  if (!rows.length) return "无数据";
  return `${rows[0]!.date} 至 ${rows[rows.length - 1]!.date}`;
}
export function fmt(n: number) {
  if (n >= 1e8) return (n / 1e8).toFixed(2) + " 亿";
  if (n >= 1e4) return (n / 1e4).toFixed(1) + " 万";
  return Math.round(n).toLocaleString("zh-CN");
}
export const pct = (v: number | null, d = 1) =>
  v === null ? "无法计算（样本数为0）" : v.toFixed(d) + "%";
