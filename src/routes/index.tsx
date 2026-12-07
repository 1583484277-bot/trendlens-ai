import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  BarChart3,
  FileText,
  HeartHandshake,
  PlayCircle,
  Repeat,
  Upload,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { DataSourceBadge } from "@/components/analytics-ui";
import { tooltipStyle } from "@/components/chart-theme";
import { useData } from "@/lib/data-store";
import { avg, comprehensiveInteractionRate, fmt, pct, retentionRate } from "@/lib/metrics";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TrendLens AI · 短视频用户行为与运营分析助手" },
      {
        name: "description",
        content:
          "面向短视频平台产品、数据与运营团队：分析用户活跃、观看行为、留存与互动，生成数据驱动的优化建议。",
      },
      { property: "og:title", content: "TrendLens AI · 短视频用户行为与运营分析助手" },
      {
        property: "og:description",
        content: "分析用户活跃、观看质量与留存表现，生成运营优化建议。",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const features = [
  { icon: Activity, title: "用户活跃", desc: "DAU、新增用户与活跃趋势，识别周期性波动与异常。" },
  {
    icon: PlayCircle,
    title: "观看行为",
    desc: "播放次数、观看时长与单次观看质量，衡量内容吸引力。",
  },
  { icon: Repeat, title: "用户留存", desc: "次日回访率与活跃趋势分析；用户分层仅提供演示示例。" },
  {
    icon: HeartHandshake,
    title: "互动分析",
    desc: "点赞、评论、关注次数及其与有效播放次数的比率。",
  },
];

function Home() {
  const { dataset } = useData();
  const r = dataset.records;
  const interactions = comprehensiveInteractionRate(r);
  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-soft">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6 md:py-24">
          <div className="space-y-6">
            <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              短视频平台 · 用户行为与运营分析
            </span>
            <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">
              看清用户如何观看、
              <br />
              停留与<span className="text-gradient">回来</span>
            </h1>
            <p className="max-w-lg text-muted-foreground">
              TrendLens AI
              帮助产品经理、数据分析师和用户运营人员分析活跃、观看质量与留存表现，并自动生成数据驱动的优化建议。
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/behavior">
                  开始分析 <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/report">查看分析报告</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium">DAU 走势</span>
              <DataSourceBadge />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <Mini label="日均 DAU" v={fmt(avg(r, "dau"))} />
              <Mini label="次日回访" v={pct(retentionRate(r))} />
              <Mini
                label="综合互动次数率"
                v={
                  interactions === null ? "无法计算（播放次数为0）" : interactions.toFixed(2) + "%"
                }
              />
            </div>
            <div className="mt-4 h-44">
              <ResponsiveContainer>
                <AreaChart data={r}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <Tooltip {...tooltipStyle} />
                  <Area
                    dataKey="dau"
                    name="DAU"
                    stroke="var(--chart-1)"
                    fill="url(#g)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
        <h2 className="font-display text-2xl font-semibold">核心分析能力</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <f.icon className="size-6 text-primary" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            {
              i: Upload,
              t: "1. 导入数据",
              d: "上传 CSV 或手动录入每日指标，也可直接使用演示数据。",
            },
            {
              i: BarChart3,
              t: "2. 查看图表",
              d: "图表随数据实时更新，分析日度行为与回访趋势；分群为独立演示示例。",
            },
            {
              i: FileText,
              t: "3. 生成报告",
              d: "自动总结发现、问题与建议，支持导出 Markdown 报告。",
            },
          ].map((s) => (
            <div key={s.t} className="flex gap-3 rounded-xl bg-secondary p-5">
              <s.i className="size-5 shrink-0 text-primary" />
              <div>
                <div className="font-medium">{s.t}</div>
                <p className="text-sm text-muted-foreground">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function Mini({ label, v }: { label: string; v: string }) {
  return (
    <div className="rounded-lg bg-secondary p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-display font-semibold">{v}</div>
    </div>
  );
}
