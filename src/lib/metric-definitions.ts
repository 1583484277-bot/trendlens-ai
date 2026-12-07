export interface MetricDef {
  name: string;
  definition: string;
  formula: string;
  annotations: string;
}

export const METRIC_DEFS = {
  dau: {
    name: "DAU",
    definition:
      "统计日内至少发生一次有效行为（播放、点赞、评论、关注等）的去重用户数。周期内日均 DAU 按每日 DAU 取算术平均。",
    formula: "日均 DAU = Σ 每日 DAU ÷ 天数",
    annotations: "每日 DAU：当天至少发生一次有效行为的去重用户数；Σ：把统计周期内每天的 DAU 相加；天数：统计周期包含的自然日数量；÷：相除。",
  },
  plays: {
    name: "观看次数",
    definition: "播放事件的数量（一次播放计 1 次，同一用户多次播放分别计数）。",
    formula: "观看次数 = Σ 播放事件",
    annotations: "Σ：求和；播放事件：一次用户播放行为，每次播放分别计数。",
  },
  watchMinutes: {
    name: "总观看时长",
    definition: "所有播放事件的观看时长之和，单位：分钟。",
    formula: "总观看时长 = Σ 每次播放观看时长",
    annotations: "Σ：求和；每次播放观看时长：单次播放实际产生的观看时长；分钟：时长单位。",
  },
  avgWatch: {
    name: "平均观看时长",
    definition: "每次播放的平均观看时长，按周期总观看时长与总播放次数计算。",
    formula: "平均观看时长 = 总观看时长 ÷ 播放次数",
    annotations: "总观看时长：统计周期内所有播放产生的观看时长合计；播放次数：统计周期内播放事件总数；÷：相除，得到每次播放的平均时长。",
  },
  interaction: {
    name: "综合互动次数率",
    definition: `分子为点赞次数 + 评论次数 + 关注次数（不含分享、收藏），分母为播放次数。同一次播放产生多个互动会分别计数。`,
    formula: "综合互动次数率 = (点赞数 + 评论数 + 关注数) ÷ 播放次数 × 100%",
    annotations: "点赞数、评论数、关注数：统计周期内对应行为发生的总次数；播放次数：统计周期内播放事件总数；÷：相除；×100%：将比值换算为百分比。",
  },
  likeRate: {
    name: "点赞率",
    definition: `点赞行为次数占播放次数的百分比。`,
    formula: "点赞率 = 点赞数 ÷ 播放次数 × 100%",
    annotations: "点赞数：统计周期内点赞行为总次数；播放次数：统计周期内播放事件总数；×100%：将比值换算为百分比。",
  },
  commentRate: {
    name: "评论率",
    definition: `评论行为次数占播放次数的百分比。`,
    formula: "评论率 = 评论数 ÷ 播放次数 × 100%",
    annotations: "评论数：统计周期内评论行为总次数；播放次数：统计周期内播放事件总数；×100%：将比值换算为百分比。",
  },
  followRate: {
    name: "关注率",
    definition: `关注行为次数占播放次数的百分比。`,
    formula: "关注率 = 关注数 ÷ 播放次数 × 100%",
    annotations: "关注数：统计周期内关注行为总次数；播放次数：统计周期内播放事件总数；×100%：将比值换算为百分比。",
  },
  retention: {
    name: "次日回访率",
    definition:
      "统计日期 D：D 日活跃且 D+1 日可观察的用户为“符合条件用户数”，其中 D+1 日再次发生有效行为的为“次日再次活跃用户数”。周期值按用户数加权汇总。符合条件用户数为 0 时，次日回访率显示为“无法计算”；次日再次活跃用户数应小于或等于符合条件用户数。",
    formula: "次日回访率 = Σ 次日再次活跃用户数 ÷ Σ 符合条件用户数 × 100%",
    annotations: "D：统计日期；D+1：统计日期的次日；次日再次活跃用户数：D 日符合观察条件且 D+1 日再次发生有效行为的去重用户数；符合条件用户数：D 日活跃且 D+1 日数据可观察的去重用户数；Σ：对统计周期内各日期对应用户数分别求和；÷：相除；×100%：换算为百分比。",
  },
  newUsers: {
    name: "新增用户",
    definition: "统计日内首次发生有效行为的用户数。",
    formula: "新增用户 = Σ 当日首次活跃用户",
    annotations: "当日首次活跃用户：在统计日第一次发生有效行为的去重用户；Σ：统计周期内每日新增用户数求和。",
  },
} satisfies Record<string, MetricDef>;

export type MetricKey = keyof typeof METRIC_DEFS;
