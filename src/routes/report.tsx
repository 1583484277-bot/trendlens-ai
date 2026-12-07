import { createFileRoute } from "@tanstack/react-router";
import { Ban, Database, Download, HelpCircle, Lightbulb, Printer, Sparkles } from "lucide-react";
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
      { title: "分析报告 · TrendLens AI" },
      {
        name: "description",
        content: "由本地规则引擎基于当前数据生成主要发现、潜在问题和产品运营优化建议，支持导出。",
      },
      { property: "og:title", content: "分析报告 · TrendLens AI" },
      { property: "og:description", content: "基于当前数据生成的发现、问题与优化建议报告。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Report,
});

const levelCls = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-warning/15 text-foreground",
  low: "bg-success/10 text-success",
};
const levelTxt = { high: "高", medium: "中", low: "低" };

function Items({ items }: { items: ReportItem[] }) {
  return (
    <ul className="space-y-3">
      {items.length === 0 && (
        <li className="text-sm text-muted-foreground">当前数据未触发此类结论。</li>
      )}
      {items.map((i) => (
        <li key={i.title} className="rounded-lg bg-secondary p-3">
          <div className="flex items-center gap-2 font-medium">
            {i.level && (
              <span className={cn("rounded px-1.5 text-xs", levelCls[i.level])}>
                {levelTxt[i.level]}
              </span>
            )}
            {i.title}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{i.detail}</p>
          <p className="mt-1 text-xs text-secondary-foreground">
            <span className="font-medium">数据依据：</span>
            {i.evidence}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Report() {
  const { dataset } = useData();
  const rep = useMemo(() => buildRuleReport(dataset), [dataset]);
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader
        title="分析报告"
        desc={`数据范围：${rep.scope}${"\u3000"}分析引擎：${rep.engine}`}
        actions={
          <>
            <Button
              onClick={() =>
                downloadText("TrendLens-分析报告.md", reportToMarkdown(rep), "text/markdown")
              }
            >
              <Download />
              导出 Markdown
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer />
              打印 / 存为 PDF
            </Button>
          </>
        }
      />
      <div className="rounded-xl bg-gradient-primary p-6 text-primary-foreground shadow-card">
        <div className="flex items-center gap-2 text-sm opacity-90">
          <Sparkles className="size-4" />
          报告摘要
        </div>
        <p className="mt-2 text-lg font-medium">{rep.summary}</p>
      </div>
      <Panel title="数据事实" desc="均由当前数据直接计算得出">
        <div className="mb-3 text-primary">
          <Database className="size-5" />
        </div>
        <Items items={rep.facts} />
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="可能原因" desc="假设，当前数据无法直接证实，需进一步验证">
          <div className="mb-3 text-warning">
            <HelpCircle className="size-5" />
          </div>
          <Items items={rep.causes} />
        </Panel>
        <Panel title="优化建议" desc="每条建议对应一项数据事实">
          <div className="mb-3 text-primary">
            <Lightbulb className="size-5" />
          </div>
          <Items items={rep.suggestions} />
        </Panel>
      </div>
      <Panel title="数据局限与未支持的结论">
        <div className="mb-3 text-muted-foreground">
          <Ban className="size-5" />
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {rep.limitations.length ? rep.limitations.map((l) => <li key={l}>{l}</li>) : <li>无</li>}
        </ul>
      </Panel>
      <p className="text-xs text-muted-foreground">
        当前报告由本地规则引擎生成，未调用 AI 服务。后续可通过 ReportGenerator 接口接入 AI 模型。
      </p>
    </main>
  );
}
