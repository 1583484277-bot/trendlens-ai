import type { DailyRecord, DataIssue, NumKey } from "./analytics-types";

export const CSV_HEADERS = [
  "date",
  "plays",
  "watchMinutes",
  "likes",
  "comments",
  "follows",
  "dau",
  "newUsers",
  "eligibleUsers",
  "returnedUsers",
] as const;
export const HEADER_LABELS: Record<(typeof CSV_HEADERS)[number], string> = {
  date: "日期",
  plays: "观看次数",
  watchMinutes: "总观看时长(分钟)",
  likes: "点赞",
  comments: "评论",
  follows: "新增关注",
  dau: "DAU",
  newUsers: "新增用户",
  eligibleUsers: "次日回访符合条件用户数",
  returnedUsers: "次日再次活跃用户数",
};

export function recordsToCsv(rows: DailyRecord[]): string {
  return [CSV_HEADERS.join(","), ...rows.map((r) => CSV_HEADERS.map((h) => r[h]).join(","))].join(
    "\n",
  );
}

const INTERACTION_REVIEW_MULTIPLIER = 2;
const MAX_LISTED = 5;
const list = (xs: string[]) =>
  xs.slice(0, MAX_LISTED).join("、") + (xs.length > MAX_LISTED ? ` 等 ${xs.length} 处` : "");

export function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** 读取文件真实内容并校验；只返回通过校验的行，不填充任何模拟值。 */
export function parseCsv(text: string): { records: DailyRecord[]; issues: DataIssue[] } {
  const issues: DataIssue[] = [];
  const lines = text
    .replace(/^\ufeff/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "");
  if (lines.length < 2)
    return { records: [], issues: [{ level: "error", message: "文件至少需要表头和一行数据" }] };
  const split = (l: string) =>
    l.split(",").map((s) =>
      s
        .trim()
        .replace(/^"(.*)"$/, "$1")
        .trim(),
    );
  const firstLine = lines[0];
  if (firstLine === undefined) return { records: [], issues };
  const head = split(firstLine);
  const missing = CSV_HEADERS.filter((h) => !head.includes(h));
  if (missing.length) {
    return {
      records: [],
      issues: [
        {
          level: "error",
          message: `缺少必需字段：${missing.map((m) => `${m}（${HEADER_LABELS[m]}）`).join("、")}`,
        },
      ],
    };
  }
  // 日度汇总模板要求一天一行。重复日期不能自动覆盖或求和，否则指标口径不明确。
  const dateRows = new Map<string, number[]>();
  lines.slice(1).forEach((line, i) => {
    const date = split(line)[head.indexOf("date")] ?? "";
    if (date) dateRows.set(date, [...(dateRows.get(date) ?? []), i + 2]);
  });
  const duplicateDates = [...dateRows.entries()].filter(([, rows]) => rows.length > 1);
  if (duplicateDates.length) {
    const details = duplicateDates.map(([date, rows]) => `${date}（第 ${rows.join("、")} 行）`);
    return {
      records: [],
      issues: [
        {
          level: "error",
          message: `存在重复日期，已取消导入，当前分析数据未更改。请确认或修正数据后重新上传；系统不会自动保留最后一条或求和。重复日期：${details.join("、")}`,
        },
      ],
    };
  }

  const empty: string[] = [],
    invalid: string[] = [],
    badDate: string[] = [],
    fractionalCounts: string[] = [],
    badRet: string[] = [];
  const anomalies: string[] = [];
  const validRecords: DailyRecord[] = [];

  lines.slice(1).forEach((line, i) => {
    const row = i + 2;
    const cells = split(line);
    const get = (k: string) => cells[head.indexOf(k)] ?? "";
    const blanks = CSV_HEADERS.filter((h) => get(h) === "");
    if (blanks.length) {
      empty.push(`第 ${row} 行（${blanks.join(",")}）`);
      return;
    }
    const date = get("date");
    if (!isValidCalendarDate(date)) {
      badDate.push(`第 ${row} 行`);
      return;
    }
    const nums = Object.fromEntries(CSV_HEADERS.slice(1).map((h) => [h, Number(get(h))])) as Record<
      NumKey,
      number
    >;
    const bad = Object.entries(nums)
      .filter(([, v]) => !Number.isFinite(v) || v < 0)
      .map(([k]) => k);
    if (bad.length) {
      invalid.push(`第 ${row} 行（${bad.join(",")}）`);
      return;
    }
    const fractions = CSV_HEADERS.filter(
      (key) => key !== "date" && key !== "watchMinutes" && !Number.isInteger(nums[key]),
    );
    if (fractions.length) {
      fractionalCounts.push(`第 ${row} 行（${fractions.join(",")}）`);
      return;
    }
    const rec: DailyRecord = {
      date,
      plays: nums.plays,
      watchMinutes: nums.watchMinutes,
      likes: nums.likes,
      comments: nums.comments,
      follows: nums.follows,
      dau: nums.dau,
      newUsers: nums.newUsers,
      eligibleUsers: nums.eligibleUsers,
      returnedUsers: nums.returnedUsers,
      nextDayReturnRate:
        nums.eligibleUsers > 0
          ? +((nums.returnedUsers / nums.eligibleUsers) * 100).toFixed(2)
          : null,
    };
    if (rec.returnedUsers > rec.eligibleUsers) {
      badRet.push(`第 ${row} 行`);
      return;
    }
    if (rec.eligibleUsers > rec.dau) anomalies.push(`${date} 符合条件用户数大于 DAU`);
    if (rec.newUsers > rec.dau) anomalies.push(`${date} 新增用户大于 DAU`);
    const interactionCount = rec.likes + rec.comments + rec.follows;
    if (interactionCount > rec.plays * INTERACTION_REVIEW_MULTIPLIER)
      anomalies.push(
        `${date} 综合互动次数 ${interactionCount}，有效播放次数 ${rec.plays}，超过 ${INTERACTION_REVIEW_MULTIPLIER} 倍；请检查数据口径、统计周期和数据重复问题（数据已保留，超过 100% 本身不代表错误）`,
      );
    if (rec.plays > 0 && rec.watchMinutes / rec.plays > 30)
      anomalies.push(`${date} 单次观看超过 30 分钟`);
    if (rec.dau === 0 && rec.plays > 0) anomalies.push(`${date} DAU 为 0 但有播放`);
    validRecords.push(rec);
  });

  if (empty.length) issues.push({ level: "error", message: `存在空值，已跳过：${list(empty)}` });
  if (badDate.length)
    issues.push({
      level: "error",
      message: `日期必须为真实存在的日历日期，格式为 YYYY-MM-DD，已跳过：${list(badDate)}`,
    });
  if (invalid.length)
    issues.push({ level: "error", message: `存在非数字或负数，已跳过：${list(invalid)}` });
  if (fractionalCounts.length)
    issues.push({
      level: "error",
      message: `计数类字段必须为非负整数，watchMinutes 可保留小数，已跳过：${list(fractionalCounts)}`,
    });
  if (badRet.length)
    issues.push({
      level: "error",
      message: `次日再次活跃用户数大于符合条件用户数，已跳过：${list(badRet)}`,
    });
  if (anomalies.length)
    issues.push({
      level: "warning",
      message: `疑似异常数据（已保留，请核对）：${list(anomalies)}`,
    });
  const records = validRecords.sort((a, b) => a.date.localeCompare(b.date));
  const nullRet = records.filter((r) => r.nextDayReturnRate === null).length;
  if (nullRet)
    issues.push({
      level: "warning",
      message: `${nullRet} 天符合条件用户数为 0，这些日期的次日回访率显示为“无法计算（样本数为0）”，不按 0% 处理`,
    });
  return { records, issues };
}

export function downloadText(filename: string, content: string, type = "text/plain") {
  const blob = new Blob(["\ufeff" + content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
