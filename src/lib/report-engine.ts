import type { AnalysisReport, Dataset, ReportGenerator, ReportItem } from "./analytics-types";
import {
  avg,
  avgWatchPerPlay,
  comprehensiveInteractionRate,
  dateRange,
  fmt,
  interactionBehaviorRate,
  pct,
  retentionRate,
  sum,
} from "./metrics";

const MIN_TREND_DAYS = 14;
const MIN_WEEK_DAYS = 4;

/**
 * 本地规则引擎：仅基于当前数据集实际计算出的指标生成结论，不调用任何付费 AI API。
 * 结论分为数据事实 / 可能原因（假设）/ 优化建议，并逐条给出数据依据。
 */
export function buildRuleReport(ds: Dataset): AnalysisReport {
  const r = ds.records;
  const n = r.length;
  const kindTxt =
    ds.kind === "upload"
      ? "用户上传数据"
      : ds.kind === "mixed"
        ? "演示数据 + 手动录入"
        : "演示数据";
  const scope = `${kindTxt} · ${dateRange(r)} · ${n} 条日记录`;
  const facts: ReportItem[] = [],
    causes: ReportItem[] = [],
    suggestions: ReportItem[] = [],
    limitations: string[] = [];

  limitations.push(
    "当前 CSV 模板属于日度汇总数据（每行代表一天），只能支持日度指标分析，不支持用户个体行为、用户画像和用户分群分析。",
  );
  if (ds.kind !== "upload")
    limitations.push(
      "当前分析基于演示/模拟数据，所有结论仅用于演示分析流程，不代表任何真实平台的经营情况。",
    );
  if (n === 0) {
    limitations.push("当前没有可用数据，无法生成任何结论。");
    return {
      generatedAt: new Date().toISOString(),
      engine: "本地规则引擎 v2（未接入 AI 模型）",
      scope,
      summary: "暂无数据。",
      facts,
      causes,
      suggestions,
      limitations,
    };
  }

  // —— 数据事实：汇总指标 ——
  const plays = sum(r, "plays"),
    wm = sum(r, "watchMinutes");
  const likes = sum(r, "likes"),
    comments = sum(r, "comments"),
    follows = sum(r, "follows");
  const ir = comprehensiveInteractionRate(r),
    wpp = avgWatchPerPlay(r);
  facts.push({
    title: `日均 DAU ${fmt(avg(r, "dau"))}`,
    detail: "每日 DAU 的算术平均。",
    evidence: `Σ DAU ${fmt(sum(r, "dau"))} ÷ ${n} 天`,
  });
  if (wpp === null)
    limitations.push("有效播放次数为 0，平均观看时长无法计算；这不代表平均观看时长为 0。");
  else
    facts.push({
      title: `平均观看时长 ${wpp.toFixed(2)} 分钟/次`,
      detail: "按周期汇总值计算。",
      evidence: `总观看时长 ${fmt(wm)} 分钟 ÷ 有效播放 ${fmt(plays)} 次`,
    });
  const interactionMetrics = [
    {
      name: "综合互动次数率",
      value: ir,
      numerator: `(${fmt(likes)} + ${fmt(comments)} + ${fmt(follows)})`,
    },
    { name: "点赞率", value: interactionBehaviorRate(r, "likes"), numerator: fmt(likes) },
    { name: "评论率", value: interactionBehaviorRate(r, "comments"), numerator: fmt(comments) },
    { name: "关注率", value: interactionBehaviorRate(r, "follows"), numerator: fmt(follows) },
  ];
  if (plays === 0)
    limitations.push(
      "有效播放次数为 0，综合互动次数率、点赞率、评论率和关注率均无法计算；这不代表这些指标为 0%。",
    );
  else
    interactionMetrics.forEach(({ name, value, numerator }) => {
      if (value !== null)
        facts.push({
          title: `${name} ${value.toFixed(2)}%`,
          detail: "分子为行为次数而非去重用户数，分母为有效播放次数；结果允许超过 100%。",
          evidence: `${numerator} ÷ ${fmt(plays)} × 100%`,
        });
    });
  const ret = retentionRate(r);
  const elig = sum(r, "eligibleUsers"),
    back = sum(r, "returnedUsers");
  if (ret === null)
    limitations.push(
      "符合条件用户数合计为 0，次日回访率无法计算（样本数为0），未生成任何留存率数值或留存趋势结论；这不代表次日回访率为 0%。",
    );
  else
    facts.push({
      title: `次日回访率 ${ret.toFixed(1)}%`,
      detail: "按用户数加权汇总。",
      evidence: `次日再次活跃 ${fmt(back)} ÷ 符合条件用户 ${fmt(elig)}`,
    });

  // —— 趋势：数据量不足时不下结论 ——
  if (n < MIN_TREND_DAYS) {
    limitations.push(
      `仅有 ${n} 天记录（少于 ${MIN_TREND_DAYS} 天），不足以判断活跃、观看或留存的变化趋势，报告不包含增长/下滑结论。`,
    );
  } else {
    const half = Math.floor(n / 2);
    const A = r.slice(0, half),
      B = r.slice(-half);
    const dauA = avg(A, "dau"),
      dauB = avg(B, "dau");
    if (dauA === 0)
      limitations.push(
        "前半周期日均 DAU 为 0，无法计算后半周期相对变化率，未生成 DAU 增长或下滑结论。",
      );
    else {
      const dauChg = ((dauB - dauA) / dauA) * 100;
      facts.push({
        title: `日均 DAU 后半周期较前半周期 ${dauChg >= 0 ? "+" : ""}${dauChg.toFixed(1)}%`,
        detail: Math.abs(dauChg) < 2 ? "变化幅度小于 2%，视为基本持平。" : "前后各取相同天数对比。",
        evidence: `前 ${half} 天日均 ${fmt(dauA)}（${A[0]!.date}–${A[half - 1]!.date}） vs 后 ${half} 天日均 ${fmt(dauB)}（${B[0]!.date}–${B[half - 1]!.date}）`,
      });
    }

    const wA = avgWatchPerPlay(A),
      wB = avgWatchPerPlay(B);
    if (wA === null || wB === null)
      limitations.push("前后周期中至少一段有效播放次数为 0，无法比较平均观看时长变化。");
    else if (wA === 0)
      limitations.push("前半周期平均观看时长为真实的 0 分钟，无法以其为分母计算变化率。");
    else {
      const wChg = ((wB - wA) / wA) * 100;
      if (wChg <= -5) {
        facts.push({
          level: "medium",
          title: `平均观看时长下降 ${Math.abs(wChg).toFixed(1)}%`,
          detail: "后半周期单次观看时长明显缩短。",
          evidence: `前半 ${wA.toFixed(2)} 分钟/次 → 后半 ${wB.toFixed(2)} 分钟/次`,
        });
        causes.push({
          title: "可能原因：内容吸引力或推荐匹配度下降",
          detail: "属于假设，当前数据无法验证；需结合内容类型、完播率、推荐策略变更记录核实。",
          evidence: "依据上一条事实：平均观看时长下降",
        });
        suggestions.push({
          title: "排查观看时长下降",
          detail: "按内容分类和时长区间拆分完播率，对比同期推荐策略或版本变更。",
          evidence: `平均观看时长 ${wA.toFixed(2)} → ${wB.toFixed(2)} 分钟/次`,
        });
      }
    }

    const l7 = r.slice(-7),
      p7 = r.slice(-14, -7);
    const rl = retentionRate(l7),
      rp = retentionRate(p7);
    if (rl !== null && rp !== null) {
      const d = rl - rp;
      facts.push({
        ...(d <= -1 ? { level: "high" as const } : {}),
        title: `近 7 日次日回访率 ${rl.toFixed(1)}%，较前 7 日 ${d >= 0 ? "+" : ""}${d.toFixed(1)} 个百分点`,
        detail: d <= -1 ? "下降超过 1 个百分点，需关注。" : "变化在 ±1 个百分点内或上升。",
        evidence: `前 7 日 ${pct(rp)}（${p7[0]!.date}–${p7[6]!.date}） vs 近 7 日 ${pct(rl)}（${l7[0]!.date}–${l7[6]!.date}）`,
      });
      if (d <= -1) {
        causes.push({
          title: "可能原因：近期版本、推送或推荐策略变化",
          detail: "属于假设；当前数据集不含版本与运营活动信息，无法确认。",
          evidence: "依据：近 7 日次日回访率下降",
        });
        suggestions.push({
          title: "建立留存预警并定位变化时间点",
          detail: "对每日次日回访率设置连续下降告警，并与版本发布、活动日历对照。",
          evidence: `近 7 日回访率 ${pct(rl)}，前 7 日 ${pct(rp)}`,
        });
      }
    } else limitations.push("近 14 天中存在无法计算回访率的区间，未比较近期留存变化。");

    const isWe = (d: string) => [0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());
    const we = r.filter((x) => isWe(x.date)),
      wd = r.filter((x) => !isWe(x.date));
    if (we.length >= MIN_WEEK_DAYS && wd.length >= MIN_WEEK_DAYS) {
      const a = avg(we, "dau"),
        b = avg(wd, "dau");
      if (b === 0) limitations.push("工作日日均 DAU 为 0，无法计算周末相对工作日的变化率。");
      else {
        const diff = ((a - b) / b) * 100;
        facts.push({
          title: `周末日均 DAU 较工作日 ${diff >= 0 ? "高" : "低"} ${Math.abs(diff).toFixed(1)}%`,
          detail: "按日期星期几分组。",
          evidence: `周末 ${we.length} 天日均 ${fmt(a)} vs 工作日 ${wd.length} 天日均 ${fmt(b)}`,
        });
      }
    }
  }

  // —— 用户分层 ——
  if (ds.segments.length >= 2) {
    limitations.push(
      "报告中的群体差异仅来自独立演示分群示例，并非由日度汇总 CSV 推导；用户上传数据不包含此类结论。",
    );
    const s = [...ds.segments].sort((a, b) => a.nextDayReturnRate - b.nextDayReturnRate);
    const lo = s[0]!,
      hi = s[s.length - 1]!;
    facts.push({
      title: `用户群体回访差距 ${(hi.nextDayReturnRate - lo.nextDayReturnRate).toFixed(1)} 个百分点`,
      detail: `${hi.name}最高，${lo.name}最低。`,
      evidence: `${hi.name} ${hi.nextDayReturnRate}% vs ${lo.name} ${lo.nextDayReturnRate}%（演示分层数据）`,
    });
    causes.push({
      title: `可能原因：${lo.name}早期体验不足`,
      detail: "属于假设；需要新手引导漏斗、首日观看内容等数据验证。",
      evidence: `${lo.name}次日回访 ${lo.nextDayReturnRate}%、人均观看 ${lo.avgWatchMinutes} 分钟，均为各群体最低`,
    });
    suggestions.push({
      title: `针对${lo.name}做定向实验`,
      detail: "如兴趣选择、优质内容池、首日任务等，用 A/B 测试衡量对次日回访的影响。",
      evidence: `${lo.name}次日回访 ${lo.nextDayReturnRate}%`,
    });
  } else limitations.push("当前数据不包含用户分层信息，无法分析不同用户群体之间的差异。");

  if (ds.issues.length)
    limitations.push(
      `数据导入时存在 ${ds.issues.length} 类提示（见用户行为分析页），包括已跳过、无法计算或需核对的记录，可能影响结论。`,
    );
  if (!suggestions.length)
    suggestions.push({
      title: "持续监控核心指标",
      detail: "未检测到触发规则的明显问题，建议积累更多天数数据后再评估。",
      evidence: `当前数据范围 ${dateRange(r)}，共 ${n} 天`,
    });

  const flagged = facts.filter((f) => f.level === "high" || f.level === "medium").length;
  const summary = `基于${kindTxt}（${n} 天）计算：${flagged ? `发现 ${flagged} 项需关注的指标变化` : "未发现触发预警规则的指标变化"}${n < MIN_TREND_DAYS ? "；数据天数不足，未做趋势判断" : ""}。`;
  return {
    generatedAt: new Date().toISOString(),
    engine: "本地规则引擎 v2（未接入 AI 模型）",
    scope,
    summary,
    facts,
    causes,
    suggestions,
    limitations,
  };
}

export const localReportGenerator: ReportGenerator = {
  async generate(ds) {
    return buildRuleReport(ds);
  },
};

export function reportToMarkdown(rep: AnalysisReport) {
  const sec = (t: string, items: ReportItem[]) =>
    `## ${t}\n\n` +
    (items.length
      ? items.map((i) => `- **${i.title}**：${i.detail}\n  - 数据依据：${i.evidence}`).join("\n")
      : "- 无");
  return [
    `# TrendLens AI 分析报告`,
    `> 数据范围：${rep.scope}`,
    `> 生成时间：${rep.generatedAt}${"\u3000"}引擎：${rep.engine}`,
    ``,
    rep.summary,
    ``,
    sec("数据事实", rep.facts),
    ``,
    sec("可能原因（假设，需验证）", rep.causes),
    ``,
    sec("优化建议", rep.suggestions),
    ``,
    `## 数据局限与未支持的结论\n\n` + (rep.limitations.map((l) => `- ${l}`).join("\n") || "- 无"),
  ].join("\n");
}
