import { CircleHelp, Info, TrendingDown, TrendingUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { METRIC_DEFS, type MetricKey } from "@/lib/metric-definitions";
import { dateRange } from "@/lib/metrics";
import type { ReactNode } from "react";
import { useData } from "@/lib/data-store";
import { cn } from "@/lib/utils";

export function DataSourceBadge() {
  const { dataset } = useData();
  const tag = dataset.kind === "upload" ? "用户上传数据" : "演示数据";
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-1.5 rounded-full border px-3 py-1 text-xs",
        dataset.isDemo
          ? "border-warning/40 bg-warning/10 text-foreground"
          : "border-success/40 bg-success/10 text-foreground",
      )}
    >
      <Info className="size-3.5" />
      <b>{tag}</b>
      <span className="text-muted-foreground">
        {dataset.sourceLabel} · {dateRange(dataset.records)} · {dataset.records.length} 条记录
      </span>
    </span>
  );
}

export function PageHeader({
  title,
  desc,
  actions,
}: {
  title: string;
  desc: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2">
        <DataSourceBadge />
        <h1 className="font-display text-2xl font-semibold md:text-3xl">{title}</h1>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function MetricHint({ metric }: { metric: MetricKey }) {
  const d = METRIC_DEFS[metric];
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${d.name} 指标口径`}
        className="text-muted-foreground hover:text-primary"
      >
        <CircleHelp className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="w-72 text-xs">
        <div className="font-semibold">{d.name}</div>
        <p className="mt-1 text-muted-foreground">{d.definition}</p>
        <code className="mt-2 block rounded bg-secondary p-2 text-secondary-foreground">
          {d.formula}
        </code>
      </PopoverContent>
    </Popover>
  );
}

export function MetricDefinitions({ keys }: { keys: MetricKey[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {keys.map((k) => {
        const d = METRIC_DEFS[k];
        return (
          <div key={k} className="rounded-lg bg-secondary p-3 text-xs">
            <dt className="font-semibold text-sm">{d.name}</dt>
            <dd className="mt-1 text-muted-foreground">{d.definition}</dd>
            <dd className="mt-2 font-mono text-secondary-foreground">{d.formula}</dd>
            <dd className="mt-2 border-t border-border/60 pt-2 text-muted-foreground">口径说明：{d.annotations}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function StatCard({
  label,
  value,
  change,
  icon,
  metric,
  changeUnit = "%",
  sub,
}: {
  label: string;
  value: string;
  change?: number | null;
  icon?: ReactNode;
  metric?: MetricKey;
  changeUnit?: string;
  sub?: string;
}) {
  const up = (change ?? 0) >= 0;
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          {label}
          {metric && <MetricHint metric={metric} />}
        </span>
        <span className="text-primary">{icon}</span>
      </div>
      <div className="mt-2 font-display text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
      {change === null && (
        <div className="mt-1 text-xs text-muted-foreground">数据不足，无法对比</div>
      )}
      {change !== undefined && change !== null && (
        <div
          className={cn(
            "mt-1 flex items-center gap-1 text-xs",
            up ? "text-success" : "text-destructive",
          )}
        >
          {up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
          {up ? "+" : ""}
          {change.toFixed(1)}
          {changeUnit} 较前半周期
        </div>
      )}
    </div>
  );
}

export function Panel({
  title,
  desc,
  children,
  className,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-xl border border-border bg-card p-4 shadow-card md:p-6", className)}
    >
      <h2 className="font-display font-semibold">{title}</h2>
      {desc && <p className="mt-1 text-xs text-muted-foreground">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
