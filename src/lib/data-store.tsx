import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { DailyRecord, DataIssue, Dataset } from "./analytics-types";
import { buildDemoDataset } from "./demo-data";

interface Store {
  dataset: Dataset;
  importRecords: (records: DailyRecord[], fileName: string, issues: DataIssue[]) => void;
  addRecord: (r: DailyRecord) => void;
  resetDemo: () => void;
}
const Ctx = createContext<Store | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset>(buildDemoDataset);
  const store = useMemo<Store>(
    () => ({
      dataset,
      // 上传数据完全替换演示数据；上传文件不含用户分层，因此清空演示分层，避免混入模拟数字
      importRecords: (records, fileName, issues) =>
        setDataset({
          records,
          segments: [],
          kind: "upload",
          isDemo: false,
          sourceLabel: `用户上传数据：${fileName}`,
          issues,
        }),
      addRecord: (rec) =>
        setDataset((d) => {
          const records = [...d.records.filter((x) => x.date !== rec.date), rec].sort((a, b) =>
            a.date.localeCompare(b.date),
          );
          return d.kind === "demo" || d.kind === "mixed"
            ? {
                ...d,
                records,
                kind: "mixed",
                isDemo: true,
                sourceLabel: "演示数据 + 手动录入（含模拟数据，非真实平台数据）",
              }
            : { ...d, records };
        }),
      resetDemo: () => setDataset(buildDemoDataset()),
    }),
    [dataset],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider
export function useData() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useData must be used within DataProvider");
  return s;
}
