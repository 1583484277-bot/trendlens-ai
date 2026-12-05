import { describe, expect, it } from "vitest";
import { buildDemoDataset } from "@/lib/demo-data";
import { parseCsv } from "@/lib/csv";

describe("demo data", () => {
  it("is labeled as demo data", () => {
    const ds = buildDemoDataset();
    expect(ds.isDemo).toBe(true);
    expect(ds.sourceLabel).toContain("演示数据");
  });
});

describe("csv import", () => {
  it("rejects files missing required columns", () => {
    expect(parseCsv("date,plays\n2026-01-01,5").errors[0]).toContain("缺少列");
  });
});
