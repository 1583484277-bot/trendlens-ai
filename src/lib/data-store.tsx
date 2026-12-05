import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { DailyRecord, Dataset } from "./analytics-types";
import { buildDemoDataset } from "./demo-data";

interface Store {
  dataset: Dataset;
  importRecords: (records: DailyRecord[], label: string) => void;
  addRecord: (r: DailyRecord) => void;
  resetDemo: () => void;
}
const Ctx = createContext<Store | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset>(buildDemoDataset);
  const store = useMemo<Store>(() => ({
    dataset,
    importRecords: (records, label) => setDataset((d) => ({ ...d, records, isDemo: false, sourceLabel: label })),
    addRecord: (rec) => setDataset((d) => {
      const records = [...d.records.filter((x) => x.date !== rec.date), rec].sort((a, b) => a.date.localeCompare(b.date));
      return { ...d, records, isDemo: false, sourceLabel: d.isDemo ? "演示数据 + 手动录入" : d.sourceLabel };
    }),
    resetDemo: () => setDataset(buildDemoDataset()),
  }), [dataset]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useData() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useData must be used within DataProvider");
  return s;
}
