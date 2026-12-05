import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Download, Lightbulb, Printer, Search, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/analytics-ui";
import { useData } from "@/lib/data-store";
import { downloadText } from "@/lib/csv";
import { buildRuleReport, reportToMarkdown } from "@/lib/report-engine";
import type { ReportItem } from "@/lib/analytics-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: "AI 分析报告 · TrendLens AI" },
      { name: "description", content: "基于用户行为与留存数据，总结主要发现、潜在问题和产品运营优化建议，支持导出。" },
      { property: "og:title", content: "AI 分析报告 · TrendLens AI" },
      { property: "og:description", content: "数据驱动的发现、问题与优化建议报告。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Report,
});

const levelCls = { high: "bg-destructive/10 text-destructive", medium: "bg-warning/15 text-foreground", low: "bg-success/10 text-success" };
const levelTxt = { high: "高", medium: "中", low: "低" };

function Items({ items }: { items: ReportItem[] }) {
  return <ul className="space-y-3">{items.map((i) => (
    <li key={i.title} className="rounded-lg bg-secondary p-3">
      <div className="flex items-center gap-2 font-medium">{i.level && <span className={cn("rounded px-1.5 text-xs", levelCls[i.level])}>{levelTxt[i.level]}</span>}{i.title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{i.detail}</p>
    </li>))}</ul>;
}

function Report() {
  const { dataset } = useData();
  const rep = useMemo(() => buildRuleReport(dataset), [dataset]);
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title="AI 分析报告" desc={`分析引擎：${rep.engine}`}
        actions={<>
          <Button onClick={() => downloadText("TrendLens-分析报告.md", reportToMarkdown(rep, dataset), "text/markdown")}><Download />导出 Markdown</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer />打印 / 存为 PDF</Button>
        </>} />
      <div className="rounded-xl bg-gradient-primary p-6 text-primary-foreground shadow-card">
        <div className="flex items-center gap-2 text-sm opacity-90"><Sparkles className="size-4" />报告摘要</div>
        <p className="mt-2 text-lg font-medium">{rep.summary}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="主要发现"><div className="mb-3 text-primary"><Search className="size-5" /></div><Items items={rep.findings} /></Panel>
        <Panel title="潜在问题"><div className="mb-3 text-destructive"><AlertTriangle className="size-5" /></div><Items items={rep.problems} /></Panel>
      </div>
      <Panel title="产品与运营优化建议"><div className="mb-3 text-warning"><Lightbulb className="size-5" /></div><Items items={rep.suggestions} /></Panel>
      <p className="text-xs text-muted-foreground">当前报告由本地规则引擎生成，未调用付费 AI 服务。后续可通过 ReportGenerator 接口接入 AI 模型。</p>
    </main>
  );
}
