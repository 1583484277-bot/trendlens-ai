export interface DailyRecord {
  date: string; // YYYY-MM-DD
  plays: number; // 有效播放事件数
  watchMinutes: number; // 有效观看事件时长之和（分钟）
  likes: number;
  comments: number;
  follows: number;
  dau: number; // 当日发生至少一次有效行为的去重用户数
  newUsers: number;
  eligibleUsers: number; // 当日活跃且次日可观察的用户数（次日回访率分母）
  returnedUsers: number; // 上述用户中次日再次活跃的用户数（分子）
  nextDayReturnRate: number | null; // 由 returnedUsers / eligibleUsers 计算，分母为 0 时为 null
}

export type NumKey = Exclude<keyof DailyRecord, "date" | "nextDayReturnRate">;

export interface SegmentStat {
  name: string;
  users: number;
  avgWatchMinutes: number;
  nextDayReturnRate: number;
  comprehensiveInteractionRate: number; // 综合互动次数率（%），分子为行为次数而非去重用户数
}

export interface DataIssue {
  level: "error" | "warning";
  message: string;
}

export type DataKind = "demo" | "upload" | "mixed";

export interface Dataset {
  records: DailyRecord[];
  segments: SegmentStat[];
  kind: DataKind;
  isDemo: boolean;
  sourceLabel: string;
  issues: DataIssue[];
}

/** 预留：后续接入 MySQL 时，实现此接口（通过 createServerFn 在服务端查询）。 */
export interface AnalyticsDataSource {
  loadDataset(range: { from: string; to: string }): Promise<Dataset>;
}

export interface ReportItem {
  title: string;
  detail: string;
  evidence: string; // 数据依据
  level?: "high" | "medium" | "low";
}
export interface AnalysisReport {
  generatedAt: string;
  engine: string;
  scope: string;
  summary: string;
  facts: ReportItem[];
  causes: ReportItem[];
  suggestions: ReportItem[];
  limitations: string[];
}

/** 预留：后续接入 AI 模型时，实现此接口替换本地规则引擎。 */
export interface ReportGenerator {
  generate(dataset: Dataset): Promise<AnalysisReport>;
}
