import type { DailyRecord, NumKey } from "./analytics-types";

export function sum(rows: DailyRecord[], k: NumKey) { return rows.reduce((a, r) => a + r[k], 0); }
export function avg(rows: DailyRecord[], k: NumKey) { return rows.length ? sum(rows, k) / rows.length : 0; }
/** 后半段相对前半段的均值变化百分比；不足 2 天返回 null */
export function periodChange(rows: DailyRecord[], k: NumKey): number | null {
  const half = Math.floor(rows.length / 2);
  if (half === 0) return null;
  const a = avg(rows.slice(0, half), k), b = avg(rows.slice(-half), k);
  return a ? ((b - a) / a) * 100 : null;
}
export function avgWatchPerPlay(rows: DailyRecord[]) { const p = sum(rows, "plays"); return p ? sum(rows, "watchMinutes") / p : 0; }
export function interactionRate(rows: DailyRecord[]) {
  const p = sum(rows, "plays");
  return p ? ((sum(rows, "likes") + sum(rows, "comments") + sum(rows, "follows")) / p) * 100 : 0;
}
/** 加权次日回访率（%）；无可观察用户时返回 null */
export function retentionRate(rows: DailyRecord[]): number | null {
  const e = sum(rows, "eligibleUsers");
  return e ? (sum(rows, "returnedUsers") / e) * 100 : null;
}
/** 后半段相对前半段回访率变化（百分点） */
export function retentionChangePts(rows: DailyRecord[]): number | null {
  const half = Math.floor(rows.length / 2);
  if (half === 0) return null;
  const a = retentionRate(rows.slice(0, half)), b = retentionRate(rows.slice(-half));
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
export const pct = (v: number | null, d = 1) => (v === null ? "—" : v.toFixed(d) + "%");
