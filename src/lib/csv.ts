import type { DailyRecord } from "./analytics-types";

export const CSV_HEADERS = ["date","plays","watchMinutes","likes","comments","follows","dau","newUsers","nextDayReturnRate"] as const;

export function recordsToCsv(rows: DailyRecord[]): string {
  return [CSV_HEADERS.join(","), ...rows.map((r) => CSV_HEADERS.map((h) => r[h]).join(","))].join("\n");
}

export function parseCsv(text: string): { records: DailyRecord[]; errors: string[] } {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const errors: string[] = [];
  if (lines.length < 2) return { records: [], errors: ["文件至少需要表头和一行数据"] };
  const head = (lines[0] ?? "").split(",").map((s) => s.trim());
  const missing = CSV_HEADERS.filter((h) => !head.includes(h));
  if (missing.length) return { records: [], errors: [`缺少列：${missing.join(", ")}`] };
  const records: DailyRecord[] = [];
  lines.slice(1).forEach((line, i) => {
    const cells = line.split(",").map((s) => s.trim());
    const get = (k: string) => cells[head.indexOf(k)] ?? "";
    const date = get("date");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { errors.push(`第 ${i + 2} 行日期格式错误`); return; }
    const num = (k: string) => Number(get(k));
    const rec: DailyRecord = {
      date, plays: num("plays"), watchMinutes: num("watchMinutes"), likes: num("likes"), comments: num("comments"),
      follows: num("follows"), dau: num("dau"), newUsers: num("newUsers"), nextDayReturnRate: num("nextDayReturnRate"),
    };
    if (Object.values(rec).some((v) => typeof v === "number" && (Number.isNaN(v) || v < 0))) { errors.push(`第 ${i + 2} 行存在无效数字`); return; }
    records.push(rec);
  });
  records.sort((a, b) => a.date.localeCompare(b.date));
  return { records, errors };
}

export function downloadText(filename: string, content: string, type = "text/plain") {
  const blob = new Blob(["\ufeff" + content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
