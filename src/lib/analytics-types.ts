export interface DailyRecord {
  date: string; // YYYY-MM-DD
  plays: number;
  watchMinutes: number; // 总观看分钟
  likes: number;
  comments: number;
  follows: number;
  dau: number;
  newUsers: number;
  nextDayReturnRate: number; // 0-100 (%)
}

export interface SegmentStat {
  name: string;
  users: number;
  avgWatchMinutes: number;
  nextDayReturnRate: number;
  interactionRate: number; // %
}

export interface Dataset {
  records: DailyRecord[];
  segments: SegmentStat[];
  isDemo: boolean;
  sourceLabel: string;
}

/** 预留：后续接入 MySQL 时，实现此接口（通过 createServerFn 在服务端查询）。 */
export interface AnalyticsDataSource {
  loadDataset(range: { from: string; to: string }): Promise<Dataset>;
}

export interface ReportItem { title: string; detail: string; level?: "high" | "medium" | "low" }
export interface AnalysisReport {
  generatedAt: string;
  engine: string;
  summary: string;
  findings: ReportItem[];
  problems: ReportItem[];
  suggestions: ReportItem[];
}

/** 预留：后续接入 AI 模型时，实现此接口替换本地规则引擎。 */
export interface ReportGenerator {
  generate(dataset: Dataset): Promise<AnalysisReport>;
}
