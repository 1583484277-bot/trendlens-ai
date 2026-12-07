import { createFileRoute } from "@tanstack/react-router";
import { Repeat, UserPlus, Users } from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MetricDefinitions, PageHeader, Panel, StatCard } from "@/components/analytics-ui";
import { axisProps, tooltipStyle } from "@/components/chart-theme";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useData } from "@/lib/data-store";
import { avg, fmt, pct, periodChange, retentionChangePts, retentionRate, sum } from "@/lib/metrics";

export const Route = createFileRoute("/retention")({
  head: () => ({
    meta: [
      { title: "用户留存分析 · TrendLens AI" },
      { name: "description", content: "分析 DAU、次日回访率、活跃趋势与不同用户群体的留存差异。" },
      { property: "og:title", content: "用户留存分析 · TrendLens AI" },
      { property: "og:description", content: "DAU、次日回访率与用户分层留存对比。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Retention,
});

function Retention() {
  const { dataset } = useData();
  const r = dataset.records;
  const seg = dataset.segments;
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title="用户留存分析" desc="活跃规模、回访质量与用户群体差异" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="日均 DAU"
          metric="dau"
          value={fmt(avg(r, "dau"))}
          change={periodChange(r, "dau")}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="峰值 DAU"
          value={fmt(Math.max(0, ...r.map((x) => x.dau)))}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="次日回访率"
          metric="retention"
          value={pct(retentionRate(r))}
          change={retentionChangePts(r)}
          changeUnit=" 个百分点"
          sub={`${fmt(sum(r, "returnedUsers"))} ÷ ${fmt(sum(r, "eligibleUsers"))} 符合条件用户`}
          icon={<Repeat className="size-4" />}
        />
        <StatCard
          label="新增用户"
          metric="newUsers"
          value={fmt(sum(r, "newUsers"))}
          change={periodChange(r, "newUsers")}
          icon={<UserPlus className="size-4" />}
        />
      </div>
      <Panel
        title="DAU 与次日回访率趋势"
        desc="左轴 DAU，右轴次日回访率（%）。统计日期 D 的回访率 = D+1 日再次活跃用户 ÷ D 日符合条件用户 × 100%；符合条件用户数为 0 的日期无法计算，不显示回访率。"
      >
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={r}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} {...axisProps} />
              <YAxis yAxisId="l" {...axisProps} tickFormatter={(v) => fmt(v)} width={56} />
              <YAxis
                yAxisId="r"
                orientation="right"
                {...axisProps}
                unit="%"
                domain={["dataMin - 3", "dataMax + 3"]}
                width={44}
              />
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                yAxisId="l"
                dataKey="dau"
                name="DAU"
                fill="var(--accent)"
                stroke="var(--chart-1)"
                strokeWidth={2}
              />
              <Line
                yAxisId="r"
                dataKey="nextDayReturnRate"
                name="次日回访率"
                stroke="var(--chart-2)"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      {seg.length === 0 ? (
        <Panel title="用户群体差异">
          <p className="text-sm text-muted-foreground">
            当前上传数据不包含用户分层字段，无法分析群体差异。演示分层数据不会混入上传数据。
          </p>
        </Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="用户群体次日回访对比" desc="用户分层为演示示例">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={seg} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" {...axisProps} unit="%" />
                  <YAxis type="category" dataKey="name" {...axisProps} width={96} />
                  <Tooltip {...tooltipStyle} />
                  <Bar
                    dataKey="nextDayReturnRate"
                    name="次日回访率 %"
                    fill="var(--chart-1)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel title="用户群体差异明细" desc="用户分层为演示示例">
            <div className="overflow-x-auto">
              <Table className="min-w-[560px] whitespace-nowrap">
              <TableHeader>
                <TableRow>
                  {["群体", "用户数", "人均观看(分)", "次日回访", "综合互动次数率"].map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {seg.map((s) => (
                  <TableRow key={s.name}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{fmt(s.users)}</TableCell>
                    <TableCell>{s.avgWatchMinutes}</TableCell>
                    <TableCell>{s.nextDayReturnRate}%</TableCell>
                    <TableCell>{s.comprehensiveInteractionRate}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </Table>
            </div>
          </Panel>
        </div>
      )}
      <Panel
        title="每日次日回访明细"
        desc="每个统计日期的符合条件用户数、次日再次活跃用户数与回访率"
      >
        <div className="max-h-80 overflow-auto">
          <Table className="min-w-[640px] whitespace-nowrap">
            <TableHeader>
              <TableRow>
                {["统计日期", "DAU", "符合条件用户数", "次日再次活跃用户数", "次日回访率"].map(
                  (h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...r].reverse().map((x) => (
                <TableRow key={x.date}>
                  <TableCell>{x.date}</TableCell>
                  <TableCell>{fmt(x.dau)}</TableCell>
                  <TableCell>{fmt(x.eligibleUsers)}</TableCell>
                  <TableCell>{fmt(x.returnedUsers)}</TableCell>
                  <TableCell>
                    {x.nextDayReturnRate === null
                      ? "无法计算（样本数为0）"
                      : x.nextDayReturnRate.toFixed(1) + "%"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Panel title="指标口径">
        <MetricDefinitions keys={["dau", "retention", "newUsers"]} />
      </Panel>
    </main>
  );
}
