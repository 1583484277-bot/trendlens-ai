import type { AnalysisReport, Dataset, ReportGenerator, ReportItem } from "./analytics-types";
import { avg, avgWatchPerPlay, fmt, interactionRate, periodChange } from "./metrics";

/** 本地规则引擎：不调用任何付费 AI API。接入模型时实现 ReportGenerator 替换即可。 */
export function buildRuleReport(ds: Dataset): AnalysisReport {
  const r = ds.records;
  const dauChg = periodChange(r, "dau");
  const retChg = periodChange(r, "nextDayReturnRate");
  const watchChg = periodChange(r, "watchMinutes");
  const ret = avg(r, "nextDayReturnRate");
  const ir = interactionRate(r);
  const wpp = avgWatchPerPlay(r);
  const last7 = r.slice(-7), prev7 = r.slice(-14, -7);
  const recentRet = avg(last7, "nextDayReturnRate") - avg(prev7, "nextDayReturnRate");
  const segs = [...ds.segments].sort((a, b) => a.nextDayReturnRate - b.nextDayReturnRate);
  const weakest = segs[0], strongest = segs[segs.length - 1];

  const findings: ReportItem[] = [
    { title: `日均 DAU ${fmt(avg(r, "dau"))}，周期内变化 ${dauChg >= 0 ? "+" : ""}${dauChg.toFixed(1)}%`, detail: "以前后半周期均值对比计算，周末活跃普遍高于工作日。" },
    { title: `平均次日回访率 ${ret.toFixed(1)}%`, detail: `后半周期较前半周期变化 ${retChg >= 0 ? "+" : ""}${retChg.toFixed(1)}%。` },
    { title: `单次播放平均观看 ${wpp.toFixed(2)} 分钟，互动率 ${ir.toFixed(2)}%`, detail: "互动率 =（点赞 + 评论 + 关注）/ 播放次数。" },
  ];
  if (weakest && strongest) findings.push({ title: `用户群体回访差异显著`, detail: `${strongest.name}次日回访 ${strongest.nextDayReturnRate}%，${weakest.name}仅 ${weakest.nextDayReturnRate}%。` });

  const problems: ReportItem[] = [];
  if (recentRet < -1) problems.push({ level: "high", title: "近 7 日留存下滑", detail: `近 7 日次日回访率较前 7 日下降 ${Math.abs(recentRet).toFixed(1)} 个百分点，需排查推荐策略或版本变更影响。` });
  if (watchChg < 0) problems.push({ level: "medium", title: "观看时长走弱", detail: `总观看时长后半周期下降 ${Math.abs(watchChg).toFixed(1)}%，内容吸引力或完播率可能降低。` });
  if (ir < 6) problems.push({ level: "medium", title: "互动转化偏低", detail: `整体互动率 ${ir.toFixed(2)}%，评论与关注占比低，社区氛围有提升空间。` });
  if (weakest && weakest.nextDayReturnRate < 35) problems.push({ level: "high", title: `${weakest.name}留存薄弱`, detail: "新用户早期体验（冷启动推荐、引导流程）可能存在流失点。" });
  if (!problems.length) problems.push({ level: "low", title: "暂未发现明显异常", detail: "核心指标整体平稳，建议持续监控。" });

  const suggestions: ReportItem[] = [
    { title: "优化新用户冷启动", detail: "首日推送兴趣选择 + 高完播率内容池，配合 3 日任务引导，目标次日回访提升 3–5 个百分点。" },
    { title: "建立留存预警看板", detail: "对次日回访率设置连续 3 日下降告警，联动版本发布记录定位问题。" },
    { title: "提升互动引导", detail: "在视频 70% 进度处展示评论引导与关注提示，A/B 测试互动按钮样式。" },
    { title: "分层运营", detail: "对轻度用户推送个性化召回；对重度用户开放创作者激励，提高内容供给。" },
  ];

  return {
    generatedAt: new Date().toISOString(),
    engine: "本地规则引擎 v1（未接入 AI 模型）",
    summary: `基于 ${r.length} 天${ds.isDemo ? "演示" : "导入"}数据：活跃${dauChg >= 0 ? "整体增长" : "有所回落"}，${recentRet < -1 ? "近期留存出现下滑，需优先关注" : "留存基本稳定"}。`,
    findings, problems, suggestions,
  };
}

export const localReportGenerator: ReportGenerator = { async generate(ds) { return buildRuleReport(ds); } };

export function reportToMarkdown(rep: AnalysisReport, ds: Dataset) {
  const sec = (t: string, items: ReportItem[]) => `## ${t}\n\n` + items.map((i) => `- **${i.title}**：${i.detail}`).join("\n");
  return [`# TrendLens AI 分析报告`, `> 数据来源：${ds.sourceLabel}`, `> 生成时间：${rep.generatedAt}　引擎：${rep.engine}`, ``, rep.summary, ``,
    sec("主要发现", rep.findings), ``, sec("潜在问题", rep.problems), ``, sec("优化建议", rep.suggestions)].join("\n");
}
