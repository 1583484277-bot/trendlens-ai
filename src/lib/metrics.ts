import type { DailyRecord } from "./analytics-types";

export function sum(rows: DailyRecord[], k: keyof Omit<DailyRecord, "date">) {
  return rows.reduce((a, r) => a + r[k], 0);
}
export function avg(rows: DailyRecord[], k: keyof Omit<DailyRecord, "date">) {
  return rows.length ? sum(rows, k) / rows.length : 0;
}
/** 后半段相对前半段的变化百分比 */
export function periodChange(rows: DailyRecord[], k: keyof Omit<DailyRecord, "date">) {
  const half = Math.floor(rows.length / 2);
  if (half === 0) return 0;
  const a = avg(rows.slice(0, half), k), b = avg(rows.slice(half), k);
  return a ? ((b - a) / a) * 100 : 0;
}
export function avgWatchPerPlay(rows: DailyRecord[]) {
  const p = sum(rows, "plays"); return p ? sum(rows, "watchMinutes") / p : 0;
}
export function interactionRate(rows: DailyRecord[]) {
  const p = sum(rows, "plays");
  return p ? ((sum(rows, "likes") + sum(rows, "comments") + sum(rows, "follows")) / p) * 100 : 0;
}
export function fmt(n: number) {
  if (n >= 1e8) return (n / 1e8).toFixed(2) + " 亿";
  if (n >= 1e4) return (n / 1e4).toFixed(1) + " 万";
  return Math.round(n).toLocaleString("zh-CN");
}
