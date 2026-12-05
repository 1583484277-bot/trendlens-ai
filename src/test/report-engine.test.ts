import { describe, expect, it } from "vitest";
import { buildDemoDataset } from "@/lib/demo-data";
import { parseCsv, recordsToCsv } from "@/lib/csv";
import { buildRuleReport } from "@/lib/report-engine";
import { interactionRate, retentionRate } from "@/lib/metrics";
import type { Dataset } from "@/lib/analytics-types";

const H = "date,plays,watchMinutes,likes,comments,follows,dau,newUsers,eligibleUsers,returnedUsers";

describe("demo data", () => {
  it("is labeled as demo data", () => {
    const ds = buildDemoDataset();
    expect(ds.kind).toBe("demo");
    expect(ds.sourceLabel).toContain("演示数据");
  });
});

describe("csv import", () => {
  it("names the missing fields", () => {
    const { records, issues } = parseCsv("date,plays\n2026-01-01,5");
    expect(records).toHaveLength(0);
    expect(issues[0]?.message).toContain("eligibleUsers");
  });
  it("uses the uploaded numbers, not demo numbers", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,40,10`);
    expect(records[0]?.plays).toBe(100);
    expect(records[0]?.nextDayReturnRate).toBe(25);
  });
  it("skips blank rows and keeps the last duplicate date", () => {
    const { records, issues } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,40,10\n2026-01-01,200,50,5,2,1,40,4,40,10\n2026-01-02,,50,5,2,1,40,4,40,10`);
    expect(records).toHaveLength(1);
    expect(records[0]?.plays).toBe(200);
    expect(issues.some((i) => i.message.includes("重复"))).toBe(true);
    expect(issues.some((i) => i.message.includes("空值"))).toBe(true);
  });
  it("rejects returned users above eligible users", () => {
    expect(parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,10,20`).records).toHaveLength(0);
  });
});

describe("metrics", () => {
  it("interaction rate = (likes+comments+follows)/plays", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    expect(interactionRate(records)).toBeCloseTo(5);
  });
  it("next-day return rate is weighted by eligible users", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1,1,0,0,0,100,1,100,50\n2026-01-02,1,1,0,0,0,300,1,300,60`);
    expect(retentionRate(records)).toBeCloseTo(27.5);
  });
});

describe("report", () => {
  it("makes no trend conclusions with fewer than 14 days", () => {
    const { records } = parseCsv(`${H}\n` + recordsToCsv(buildDemoDataset().records.slice(0, 5)).split("\n").slice(1).join("\n"));
    const ds: Dataset = { records, segments: [], kind: "upload", isDemo: false, sourceLabel: "x", issues: [] };
    const rep = buildRuleReport(ds);
    expect(rep.facts.some((f) => f.title.includes("较前"))).toBe(false);
    expect(rep.limitations.some((l) => l.includes("不足以判断"))).toBe(true);
    expect(rep.facts.every((f) => f.evidence.length > 0)).toBe(true);
  });
});
