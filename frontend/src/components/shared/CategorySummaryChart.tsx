import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useStats } from "@/hooks/useStats";
import { cn } from "@/lib/utils";
import type { AidCategory } from "@/types/warmthlink";
import { CATEGORY_LABELS } from "./CategoryChip";
import { EmptyState } from "./EmptyState";
import { ErrorBanner } from "./ErrorBanner";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { STATUS_LABELS } from "./StatusBadge";

const BAR_COLORS: Record<AidCategory, string> = {
  winter_clothing: "#D76B50",
  food: "#E8AD65",
  heating: "#B94C4C",
  medical: "#2F7D62",
  shelter: "#243B55",
  other: "#667788",
};

interface ChartDatum {
  category: AidCategory;
  label: string;
  count: number;
  fill: string;
}

export interface CategorySummaryChartProps {
  title?: string;
  description?: string;
  className?: string;
}

export function CategorySummaryChart({
  title = "Requests by Category",
  description = "Live breakdown of active and completed community aid requests.",
  className,
}: CategorySummaryChartProps) {
  const { data, isLoading, isError, error, refetch } = useStats();

  if (isLoading) {
    return (
      <LoadingSkeleton
        variant="chart"
        label="Loading request category statistics..."
        className={className}
      />
    );
  }

  if (isError) {
    return (
      <ErrorBanner
        title="Unable to load category summary"
        message={error instanceof Error ? error.message : "Please try again in a moment."}
        onRetry={() => void refetch()}
        className={className}
      />
    );
  }

  const chartData: ChartDatum[] = (data?.byCategory ?? [])
    .filter((entry) => entry.count > 0)
    .map((entry) => ({
      category: entry.category,
      label: CATEGORY_LABELS[entry.category] ?? entry.category,
      count: entry.count,
      fill: BAR_COLORS[entry.category] ?? "#D76B50",
    }));

  if (!data || chartData.length === 0) {
    return (
      <Card className={cn(className)}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-navy">
            <BarChart3 className="h-5 w-5 text-coral" aria-hidden="true" />
            <span>{title}</span>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={BarChart3}
            title="No category data yet"
            description="Once aid requests are submitted, real-time category totals will appear here."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-navy">
            <BarChart3 className="h-5 w-5 text-coral" aria-hidden="true" />
            <span>{title}</span>
          </CardTitle>
          <CardDescription className="mt-1">{description}</CardDescription>
        </div>
        <div className="inline-flex items-baseline gap-1.5 self-start rounded-full border border-border bg-cream px-3 py-1">
          <span className="font-heading text-base font-bold text-navy">{data.totalRequests}</span>
          <span className="text-xs font-medium text-slate">
            total {data.totalRequests === 1 ? "request" : "requests"}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          className="h-72 w-full"
          role="img"
          aria-label={`Bar chart showing ${data.totalRequests} total aid requests across ${chartData.length} categories`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 16 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DDD3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#243B55", fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: "#E6DDD3" }}
                interval={0}
                angle={chartData.length > 4 ? -15 : 0}
                textAnchor={chartData.length > 4 ? "end" : "middle"}
                height={chartData.length > 4 ? 52 : 32}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#667788", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "#F8E8DC", opacity: 0.45 }}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E6DDD3",
                  borderRadius: "0.5rem",
                  color: "#243B55",
                  fontSize: "0.875rem",
                }}
                formatter={(value) => {
                  const count = typeof value === "number" ? value : Number(value);
                  return [
                    `${count} ${count === 1 ? "request" : "requests"}`,
                    "Count",
                  ];
                }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {chartData.map((entry) => (
                  <Cell key={entry.category} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {data.byStatus.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5 text-xs">
            <span className="font-medium text-slate">By status:</span>
            {data.byStatus.map((entry) => (
              <span
                key={entry.status}
                className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-0.5 font-medium text-navy"
              >
                <span>{STATUS_LABELS[entry.status] ?? entry.status}:</span>
                <span className="font-semibold">{entry.count}</span>
              </span>
            ))}
          </div>
        )}

        <table className="sr-only">
          <caption>Aid requests by category</caption>
          <thead>
            <tr>
              <th>Category</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((entry) => (
              <tr key={entry.category}>
                <td>{entry.label}</td>
                <td>{entry.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
