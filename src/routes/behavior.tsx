import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  Download,
  Heart,
  MessageCircle,
  Play,
  RotateCcw,
  Upload,
  UserPlus,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MetricDefinitions, PageHeader, Panel, StatCard } from "@/components/analytics-ui";
import { axisProps, tooltipStyle } from "@/components/chart-theme";
import { useData } from "@/lib/data-store";
import { downloadText, isValidCalendarDate, parseCsv, recordsToCsv } from "@/lib/csv";
import { buildDemoRecords } from "@/lib/demo-data";
import {
  avgWatchPerPlay,
  comprehensiveInteractionRate,
  fmt,
  interactionBehaviorRate,
  periodChange,
  sum,
} from "@/lib/metrics";
import type { DailyRecord, DataIssue, NumKey } from "@/lib/analytics-types";

export const Route = createFileRoute("/behavior")({
  head: () => ({
    meta: [
      { title: "用户行为分析 · TrendLens AI" },
      {
        name: "description",
        content: "分析播放次数、观看时长、点赞、评论与关注等短视频用户行为指标，支持 CSV 导入。",
      },
      { property: "og:title", content: "用户行为分析 · TrendLens AI" },
      { property: "og:description", content: "播放、观看时长与互动指标的可视化分析。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Behavior,
});

const short = (d: string) => d.slice(5);

function Behavior() {
  const { dataset, importRecords, addRecord, resetDemo } = useData();
  const r = dataset.records;
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastIssues, setLastIssues] = useState<DataIssue[] | null>(null);
  // 始终展示最近一次导入结果；重复日期导致导入取消时也不能被旧数据提示遮住。
  const issues = lastIssues ?? dataset.issues;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { records, issues } = parseCsv(await f.text());
      setLastIssues(issues);
      if (!records.length) {
        toast.error("导入失败，当前分析数据未更改", { description: issues[0]?.message });
        return;
      }
      importRecords(records, f.name, issues);
      toast.success(
        `已读取 ${f.name}，有效记录 ${records.length} 条`,
        issues.length ? { description: `有 ${issues.length} 类数据问题，请查看提示` } : undefined,
      );
    } catch {
      const message = "无法读取文件，导入失败，当前分析数据未更改。请重新选择 CSV 文件。";
      setLastIssues([{ level: "error", message }]);
      toast.error(message);
    }
  };

  const averageWatch = avgWatchPerPlay(r);
  const plays = sum(r, "plays"),
    likes = sum(r, "likes"),
    comments = sum(r, "comments"),
    follows = sum(r, "follows");
  const rateItems = [
    {
      label: "综合互动次数率",
      value: comprehensiveInteractionRate(r),
      formula: `(点赞 ${fmt(likes)} + 评论 ${fmt(comments)} + 关注 ${fmt(follows)}) ÷ 有效播放 ${fmt(plays)} × 100%`,
    },
    {
      label: "点赞率",
      value: interactionBehaviorRate(r, "likes"),
      formula: `点赞 ${fmt(likes)} ÷ 有效播放 ${fmt(plays)} × 100%`,
    },
    {
      label: "评论率",
      value: interactionBehaviorRate(r, "comments"),
      formula: `评论 ${fmt(comments)} ÷ 有效播放 ${fmt(plays)} × 100%`,
    },
    {
      label: "关注率",
      value: interactionBehaviorRate(r, "follows"),
      formula: `关注 ${fmt(follows)} ÷ 有效播放 ${fmt(plays)} × 100%`,
    },
  ];
  const interactionTrend = r.map((x) => ({
    date: x.date,
    comprehensive: comprehensiveInteractionRate([x]),
    like: interactionBehaviorRate([x], "likes"),
    comment: interactionBehaviorRate([x], "comments"),
    follow: interactionBehaviorRate([x], "follows"),
  }));

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader
        title="用户行为分析"
        desc="播放、观看时长与互动行为的趋势与结构"
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()}>
              <Upload />
              导入 CSV
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadText("trendlens-模板.csv", recordsToCsv(buildDemoRecords(3)), "text/csv")
              }
            >
              <Download />
              下载模板
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                resetDemo();
                setLastIssues([]);
                toast("已切换为演示数据");
              }}
            >
              <RotateCcw />
              恢复演示数据
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <StatCard
          label="观看次数"
          metric="plays"
          value={fmt(sum(r, "plays"))}
          change={periodChange(r, "plays")}
          icon={<Play className="size-4" />}
        />
        <StatCard
          label="总观看时长(分钟)"
          metric="watchMinutes"
          value={fmt(sum(r, "watchMinutes"))}
          change={periodChange(r, "watchMinutes")}
          icon={<Clock className="size-4" />}
        />
        <StatCard
          label="平均观看时长"
          metric="avgWatch"
          value={averageWatch === null ? "无法计算" : averageWatch.toFixed(2) + " 分"}
          {...(averageWatch === null ? { sub: "有效播放次数为0，不代表观看时长为0" } : {})}
          icon={<Clock className="size-4" />}
        />
        <StatCard
          label="点赞"
          value={fmt(sum(r, "likes"))}
          change={periodChange(r, "likes")}
          icon={<Heart className="size-4" />}
        />
        <StatCard
          label="评论"
          value={fmt(sum(r, "comments"))}
          change={periodChange(r, "comments")}
          icon={<MessageCircle className="size-4" />}
        />
        <StatCard
          label="新增关注"
          value={fmt(sum(r, "follows"))}
          change={periodChange(r, "follows")}
          icon={<UserPlus className="size-4" />}
        />
      </div>
      <div className="rounded-xl border border-border bg-card p-4 text-sm shadow-card">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rateItems.map((item) => (
            <div key={item.label} className="rounded-lg bg-secondary p-3">
              <div className="font-medium">{item.label}</div>
              <div className="mt-1 font-display text-xl font-semibold">
                {item.value === null ? "无法计算（有效播放次数为0）" : item.value.toFixed(2) + "%"}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">= {item.formula}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          以上指标的分子均为行为次数，不是去重用户数，因此可能超过 100%，超过 100%
          不应自动判定为错误。它们不是互动用户率；互动用户率需要用户级去重数据，当前日度汇总模板无法计算。
        </p>
      </div>
      {issues.length > 0 && (
        <Panel title="数据检查提示" desc="以下问题来自最近一次上传文件的实际内容">
          <ul className="space-y-2 text-sm">
            {issues.map((i) => (
              <li key={i.message} className="flex gap-2">
                {i.level === "error" ? (
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                )}
                {i.message}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="播放次数与观看时长趋势">
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={r}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={short} {...axisProps} />
                <YAxis {...axisProps} tickFormatter={(v) => fmt(v)} width={56} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  dataKey="plays"
                  name="播放次数"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  dataKey="watchMinutes"
                  name="观看分钟"
                  stroke="var(--chart-2)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="每日互动行为">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={r}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={short} {...axisProps} />
                <YAxis {...axisProps} tickFormatter={(v) => fmt(v)} width={56} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="likes" name="点赞次数" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="comments" name="评论次数" stackId="a" fill="var(--chart-3)" />
                <Bar
                  dataKey="follows"
                  name="关注次数"
                  stackId="a"
                  fill="var(--chart-4)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="mb-2 text-sm font-medium">互动次数率趋势（%）</h3>
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={interactionTrend}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={short} {...axisProps} />
                  <YAxis {...axisProps} unit="%" domain={[0, "auto"]} width={48} />
                  <Tooltip
                    {...tooltipStyle}
                    formatter={(value) =>
                      typeof value === "number" ? `${value.toFixed(2)}%` : value
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    dataKey="comprehensive"
                    name="综合互动次数率"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    dataKey="like"
                    name="点赞率"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    dataKey="comment"
                    name="评论率"
                    stroke="var(--chart-3)"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    dataKey="follow"
                    name="关注率"
                    stroke="var(--chart-4)"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="手动录入单日数据" desc="同日期数据将被覆盖">
          <ManualForm
            onSubmit={(rec) => {
              addRecord(rec);
              toast.success(`已录入 ${rec.date} 数据`);
            }}
          />
        </Panel>
        <Panel title="明细数据" className="lg:col-span-2">
          <div className="max-h-96 overflow-auto">
            <Table className="min-w-[480px] whitespace-nowrap">
              <TableHeader>
                <TableRow>
                  {["日期", "播放", "观看分钟", "点赞", "评论", "关注"].map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...r].reverse().map((x) => (
                  <TableRow key={x.date}>
                    <TableCell>{x.date}</TableCell>
                    <TableCell>{fmt(x.plays)}</TableCell>
                    <TableCell>{fmt(x.watchMinutes)}</TableCell>
                    <TableCell>{fmt(x.likes)}</TableCell>
                    <TableCell>{fmt(x.comments)}</TableCell>
                    <TableCell>{fmt(x.follows)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>
      <Panel
        title="指标口径与 CSV 字段要求"
        desc="每行代表一天，日期必须真实存在且不得重复；计数类字段为非负整数，watchMinutes 可保留小数。必需字段：date, plays, watchMinutes, likes, comments, follows, dau, newUsers, eligibleUsers, returnedUsers（次日回访率由后两者计算）"
      >
        <MetricDefinitions
          keys={[
            "plays",
            "watchMinutes",
            "avgWatch",
            "interaction",
            "likeRate",
            "commentRate",
            "followRate",
            "dau",
            "retention",
          ]}
        />
      </Panel>
    </main>
  );
}

const fields: { k: NumKey; l: string }[] = [
  { k: "plays", l: "播放次数" },
  { k: "watchMinutes", l: "观看分钟" },
  { k: "likes", l: "点赞" },
  { k: "comments", l: "评论" },
  { k: "follows", l: "关注" },
  { k: "dau", l: "DAU" },
  { k: "newUsers", l: "新增用户" },
  { k: "eligibleUsers", l: "符合条件用户数" },
  { k: "returnedUsers", l: "次日再次活跃数" },
];

function ManualForm({ onSubmit }: { onSubmit: (r: DailyRecord) => void }) {
  const [date, setDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!isValidCalendarDate(date)) {
      toast.error("日期必须为真实存在的日历日期");
      return;
    }
    const rec = { date } as DailyRecord;
    for (const f of fields) {
      const v = Number(fd.get(f.k));
      if (!Number.isFinite(v) || v < 0) {
        toast.error(`${f.l} 无效`);
        return;
      }
      if (f.k !== "watchMinutes" && !Number.isInteger(v)) {
        toast.error(`${f.l} 必须为非负整数`);
        return;
      }
      rec[f.k] = v;
    }
    if (rec.returnedUsers > rec.eligibleUsers) {
      toast.error("次日再次活跃数不能大于符合条件用户数");
      return;
    }
    rec.nextDayReturnRate =
      rec.eligibleUsers > 0 ? +((rec.returnedUsers / rec.eligibleUsers) * 100).toFixed(2) : null;
    onSubmit(rec);
  };
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3">
      <div className="col-span-2 space-y-1">
        <Label htmlFor="date">日期</Label>
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>
      {fields.map((f) => (
        <div key={f.k} className="space-y-1">
          <Label htmlFor={f.k}>{f.l}</Label>
          <Input
            id={f.k}
            name={f.k}
            type="number"
            min={0}
            step={f.k === "watchMinutes" ? "any" : 1}
            required
          />
        </div>
      ))}
      <Button type="submit" className="col-span-2">
        添加数据
      </Button>
    </form>
  );
}
