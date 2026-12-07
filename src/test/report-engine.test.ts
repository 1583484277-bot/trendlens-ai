import { describe, expect, it } from "vitest";
import { buildDemoDataset } from "@/lib/demo-data";
import { parseCsv, recordsToCsv } from "@/lib/csv";
import { buildRuleReport } from "@/lib/report-engine";
import {
  avgWatchPerPlay,
  comprehensiveInteractionRate,
  interactionBehaviorRate,
  pct,
  retentionRate,
} from "@/lib/metrics";
import type { Dataset } from "@/lib/analytics-types";

const H = "date,plays,watchMinutes,likes,comments,follows,dau,newUsers,eligibleUsers,returnedUsers";
const uploadDataset = (records: ReturnType<typeof parseCsv>["records"]): Dataset => ({
  records,
  segments: [],
  kind: "upload",
  isDemo: false,
  sourceLabel: "用户上传数据",
  issues: [],
});

describe("demo data", () => {
  it("is labeled as demo data", () => {
    const ds = buildDemoDataset();
    expect(ds.kind).toBe("demo");
    expect(ds.sourceLabel).toContain("演示数据");
  });
});

describe("csv import", () => {
  it.each(["2022-02-31", "2023-02-29", "1900-02-29", "2026-04-31", "2026-13-01", "2026-01-00"])(
    "rejects nonexistent calendar date %s",
    (date) => {
      const result = parseCsv(`${H}\n${date},100,50,5,2,1,40,4,40,10`);
      expect(result.records).toHaveLength(0);
      expect(result.issues.some((issue) => issue.level === "error")).toBe(true);
    },
  );

  it.each(["2024-02-29", "2000-02-29", "2022-02-28", "2026-04-30"])(
    "accepts valid calendar date %s",
    (date) => {
      const result = parseCsv(`${H}\n${date},100,50,5,2,1,40,4,40,10`);
      expect(result.records[0]?.date).toBe(date);
      expect(result.issues).toHaveLength(0);
    },
  );

  it.each([
    "plays",
    "likes",
    "comments",
    "follows",
    "dau",
    "newUsers",
    "eligibleUsers",
    "returnedUsers",
  ])("rejects fractional counts in %s", (field) => {
    const cells = "2026-01-01,100,50,5,2,1,40,4,40,10".split(",");
    cells[H.split(",").indexOf(field)] = "40.5";
    const result = parseCsv(`${H}\n${cells.join(",")}`);
    expect(result.records).toHaveLength(0);
    expect(result.issues.some((issue) => issue.level === "error")).toBe(true);
  });

  it("preserves fractional watch minutes", () => {
    const result = parseCsv(`${H}\n2026-01-01,100,50.75,5,2,1,40,4,40,10`);
    expect(result.records[0]?.watchMinutes).toBe(50.75);
    expect(result.issues).toHaveLength(0);
  });

  it("imports the normal demo template without changing any values", () => {
    const original = buildDemoDataset().records;
    const result = parseCsv(recordsToCsv(original));
    expect(result.records).toEqual(original);
    expect(result.issues.some((issue) => issue.level === "error")).toBe(false);
  });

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

  it("rejects duplicate dates without keeping the last row or summing them", () => {
    const text = `${H}\n2026-01-01,100,50,5,2,1,40,4,40,10\n2026-01-02,120,60,5,2,1,40,4,40,10\n2026-01-01,200,50,5,2,1,40,4,40,10`;
    const { records, issues } = parseCsv(text);
    expect(records).toHaveLength(0);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.level).toBe("error");
    expect(issues[0]?.message).toContain("2026-01-01");
    expect(issues[0]?.message).toContain("第 2、4 行");
    expect(issues[0]?.message).toContain("不会自动保留最后一条或求和");
  });

  it("reports blank values separately from zero values", () => {
    const blank = parseCsv(`${H}\n2026-01-02,,50,5,2,1,40,4,40,10`);
    const zero = parseCsv(`${H}\n2026-01-02,0,50,5,2,1,40,4,40,10`);
    expect(blank.records).toHaveLength(0);
    expect(blank.issues.some((i) => i.message.includes("空值"))).toBe(true);
    expect(zero.records[0]?.plays).toBe(0);
    expect(zero.issues.some((i) => i.message.includes("空值"))).toBe(false);
  });

  it("allows interaction counts above plays without treating 100% as an error", () => {
    const { records, issues } = parseCsv(`${H}\n2026-01-01,100,50,100,30,20,40,4,40,10`);
    expect(records).toHaveLength(1);
    expect(records[0]?.likes).toBe(100);
    expect(issues.some((i) => i.message.includes("检查数据口径"))).toBe(false);
  });

  it("does not warn at exactly twice the plays", () => {
    const { records, issues } = parseCsv(`${H}\n2026-01-01,100,50,150,40,10,40,4,40,10`);
    expect(records).toHaveLength(1);
    expect(issues.some((i) => i.message.includes("检查数据口径"))).toBe(false);
  });

  it("warns above twice the plays but keeps the uploaded record", () => {
    const { records, issues } = parseCsv(`${H}\n2026-01-01,100,50,150,40,11,40,4,40,10`);
    expect(records).toHaveLength(1);
    expect(records[0]?.likes).toBe(150);
    const warning = issues.find((i) => i.message.includes("超过 2 倍"));
    expect(warning?.level).toBe("warning");
    expect(warning?.message).toContain("检查数据口径、统计周期和数据重复问题");
    expect(warning?.message).toContain("数据已保留");
  });

  it("rejects returned users above eligible users", () => {
    const result = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,10,20`);
    expect(result.records).toHaveLength(0);
    expect(result.issues[0]?.message).toContain("次日再次活跃用户数大于符合条件用户数");
  });

  it("keeps a true zero return rate when eligible users exist", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,10,0`);
    expect(records[0]?.nextDayReturnRate).toBe(0);
    expect(retentionRate(records)).toBe(0);
    expect(pct(retentionRate(records))).toBe("0.0%");
  });

  it("marks next-day return rate uncomputable when eligible users are zero", () => {
    const { records, issues } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,0,0`);
    expect(records[0]?.nextDayReturnRate).toBeNull();
    expect(retentionRate(records)).toBeNull();
    expect(pct(retentionRate(records))).toBe("无法计算（样本数为0）");
    expect(
      issues.some(
        (i) => i.message.includes("无法计算（样本数为0）") && i.message.includes("不按 0% 处理"),
      ),
    ).toBe(true);
  });
});

describe("metrics", () => {
  it("calculates comprehensive interaction count rate", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    expect(comprehensiveInteractionRate(records)).toBeCloseTo(5);
  });

  it("calculates like rate from like count and plays", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    expect(interactionBehaviorRate(records, "likes")).toBeCloseTo(3);
  });

  it("calculates comment rate from comment count and plays", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    expect(interactionBehaviorRate(records, "comments")).toBeCloseTo(1.5);
  });

  it("calculates follow rate from follow count and plays", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    expect(interactionBehaviorRate(records, "follows")).toBeCloseTo(0.5);
  });

  it("weights next-day return rate by eligible users", () => {
    const text = `${H}\n2026-01-01,1,1,0,0,0,100,1,100,50\n2026-01-02,1,1,0,0,0,300,1,300,60`;
    const { records } = parseCsv(text);
    expect(retentionRate(records)).toBeCloseTo(27.5);
  });

  it("keeps real zero watch and interaction rates", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,100,0,0,0,0,40,4,40,10`);
    expect(avgWatchPerPlay(records)).toBe(0);
    expect(comprehensiveInteractionRate(records)).toBe(0);
  });

  it("marks watch and interaction rates uncomputable when plays are zero", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,0,0,0,0,0,0,0,0,0`);
    expect(avgWatchPerPlay(records)).toBeNull();
    expect(comprehensiveInteractionRate(records)).toBeNull();
  });
});

describe("report", () => {
  it("includes all four interaction count rates with their calculated values", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,1000,50,30,15,5,40,4,40,10`);
    const rep = buildRuleReport(uploadDataset(records));
    expect(rep.facts.some((f) => f.title === "综合互动次数率 5.00%")).toBe(true);
    expect(rep.facts.some((f) => f.title === "点赞率 3.00%")).toBe(true);
    expect(rep.facts.some((f) => f.title === "评论率 1.50%")).toBe(true);
    expect(rep.facts.some((f) => f.title === "关注率 0.50%")).toBe(true);
  });

  it("makes no trend conclusions with fewer than 14 days", () => {
    const csvRows = recordsToCsv(buildDemoDataset().records.slice(0, 5))
      .split("\n")
      .slice(1)
      .join("\n");
    const { records } = parseCsv(`${H}\n${csvRows}`);
    const rep = buildRuleReport(uploadDataset(records));
    expect(rep.facts.some((f) => f.title.includes("较前"))).toBe(false);
    expect(rep.limitations.some((l) => l.includes("不足以判断"))).toBe(true);
    expect(rep.facts.every((f) => f.evidence.length > 0)).toBe(true);
  });

  it("states the daily aggregate analysis boundary", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,40,10`);
    const rep = buildRuleReport(uploadDataset(records));
    const limitation = rep.limitations.find((l) => l.includes("日度汇总数据"));
    expect(limitation).toContain("每行代表一天");
    expect(limitation).toContain("用户个体行为、用户画像和用户分群分析");
  });

  it("does not report zero return rate when the sample is zero", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,100,50,5,2,1,40,4,0,0`);
    const rep = buildRuleReport(uploadDataset(records));
    expect(rep.facts.some((f) => f.title.startsWith("次日回访率"))).toBe(false);
    expect(
      rep.limitations.some(
        (l) => l.includes("无法计算（样本数为0）") && l.includes("不代表次日回访率为 0%"),
      ),
    ).toBe(true);
  });

  it("does not turn zero plays into zero watch or interaction rates", () => {
    const { records } = parseCsv(`${H}\n2026-01-01,0,0,0,0,0,0,0,10,2`);
    const rep = buildRuleReport(uploadDataset(records));
    expect(
      rep.facts.some(
        (f) => f.title.startsWith("平均观看时长") || f.title.startsWith("综合互动次数率"),
      ),
    ).toBe(false);
    expect(rep.limitations.some((l) => l.includes("平均观看时长无法计算"))).toBe(true);
    expect(
      rep.limitations.some((l) => l.includes("综合互动次数率、点赞率、评论率和关注率均无法计算")),
    ).toBe(true);
  });
});
