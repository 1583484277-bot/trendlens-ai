export interface MetricDef {
  name: string;
  definition: string;
  formula: string;
}

const COUNT_RATE_NOTE =
  "分子是行为次数，不是去重用户数，因此结果可能超过 100%；超过 100% 不应自动判定为错误。";

export const METRIC_DEFS = {
  dau: {
    name: "DAU",
    definition:
      "统计日内至少发生一次有效行为（播放、点赞、评论、关注等）的去重用户数。周期内“日均 DAU”为每日 DAU 的算术平均，不等于周期去重用户数。",
    formula: "日均 DAU = Σ 每日 DAU ÷ 天数",
  },
  plays: {
    name: "观看次数",
    definition: "有效播放事件的数量（一次有效播放计 1 次，同一用户多次播放分别计数）。",
    formula: "观看次数 = Σ 有效播放事件",
  },
  watchMinutes: {
    name: "总观看时长",
    definition: "所有有效观看事件的观看时长之和，单位：分钟。",
    formula: "总观看时长 = Σ 每次有效观看时长",
  },
  avgWatch: {
    name: "平均观看时长",
    definition: "每次有效播放的平均观看时长。按周期汇总值计算，不是每日均值的平均。",
    formula: "平均观看时长 = 总观看时长 ÷ 有效播放次数",
  },
  interaction: {
    name: "综合互动次数率",
    definition: `分子为点赞次数 + 评论次数 + 关注次数（不含分享、收藏），分母为有效播放次数。同一次播放产生多个互动会分别计数。${COUNT_RATE_NOTE}`,
    formula: "综合互动次数率 = (点赞数 + 评论数 + 关注数) ÷ 有效播放次数 × 100%",
  },
  likeRate: {
    name: "点赞率",
    definition: `点赞行为次数占有效播放次数的百分比。${COUNT_RATE_NOTE}`,
    formula: "点赞率 = 点赞数 ÷ 有效播放次数 × 100%",
  },
  commentRate: {
    name: "评论率",
    definition: `评论行为次数占有效播放次数的百分比。${COUNT_RATE_NOTE}`,
    formula: "评论率 = 评论数 ÷ 有效播放次数 × 100%",
  },
  followRate: {
    name: "关注率",
    definition: `关注行为次数占有效播放次数的百分比。${COUNT_RATE_NOTE}`,
    formula: "关注率 = 关注数 ÷ 有效播放次数 × 100%",
  },
  retention: {
    name: "次日回访率",
    definition:
      "统计日期 D：D 日活跃且 D+1 日可观察的用户为“符合条件用户数”，其中 D+1 日再次发生有效行为的为“次日再次活跃用户数”。周期值按用户数加权汇总。符合条件用户数为 0 时无法计算，不等于真实的 0%；次日再次活跃用户数不得大于符合条件用户数。",
    formula: "次日回访率 = Σ 次日再次活跃用户数 ÷ Σ 符合条件用户数 × 100%",
  },
  newUsers: {
    name: "新增用户",
    definition: "统计日内首次发生有效行为的用户数。",
    formula: "新增用户 = Σ 当日首次活跃用户",
  },
} satisfies Record<string, MetricDef>;

export type MetricKey = keyof typeof METRIC_DEFS;
