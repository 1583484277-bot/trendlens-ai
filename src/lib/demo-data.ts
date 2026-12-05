import type { AnalyticsDataSource, DailyRecord, Dataset, SegmentStat } from "./analytics-types";

// 确定性伪随机，保证 SSR 与客户端一致
function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

export function buildDemoRecords(days = 30): DailyRecord[] {
  const r = rng(42);
  const start = new Date(Date.UTC(2026, 10, 1));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000);
    const weekend = [0, 6].includes(d.getUTCDay()) ? 1.18 : 1;
    const trend = 1 + i * 0.008 - (i > 20 ? (i - 20) * 0.015 : 0);
    const dau = Math.round(52000 * weekend * trend * (0.95 + r() * 0.1));
    const plays = Math.round(dau * (11 + r() * 2));
    return {
      date: d.toISOString().slice(0, 10),
      dau,
      plays,
      watchMinutes: Math.round(plays * (0.62 + r() * 0.1 - (i > 20 ? 0.04 : 0))),
      likes: Math.round(plays * (0.045 + r() * 0.01)),
      comments: Math.round(plays * (0.006 + r() * 0.002)),
      follows: Math.round(plays * (0.0025 + r() * 0.001)),
      newUsers: Math.round(dau * (0.08 + r() * 0.03)),
      nextDayReturnRate: +(41 + r() * 4 - (i > 20 ? (i - 20) * 0.5 : 0)).toFixed(1),
    };
  });
}

export const demoSegments: SegmentStat[] = [
  { name: "新用户（7日内）", users: 38200, avgWatchMinutes: 14.2, nextDayReturnRate: 28.5, interactionRate: 3.1 },
  { name: "轻度用户", users: 96500, avgWatchMinutes: 22.8, nextDayReturnRate: 39.7, interactionRate: 4.6 },
  { name: "中度用户", users: 61300, avgWatchMinutes: 41.5, nextDayReturnRate: 58.2, interactionRate: 6.9 },
  { name: "重度用户", users: 18700, avgWatchMinutes: 86.3, nextDayReturnRate: 79.4, interactionRate: 11.2 },
];

export function buildDemoDataset(): Dataset {
  return { records: buildDemoRecords(), segments: demoSegments, isDemo: true, sourceLabel: "演示数据（模拟生成，非真实平台数据）" };
}

export const demoDataSource: AnalyticsDataSource = {
  async loadDataset() { return buildDemoDataset(); },
};
