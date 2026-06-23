import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  LabelList,
} from "recharts";
import { format, parseISO } from "date-fns";
import { STATUS_CHART, STATUS_CHART_ORDER, BAIN } from "@/lib/constants";
import type { WeekBucket, LimitationCount } from "@workspace/api-client-react";

const tooltipStyle = {
  borderRadius: 12,
  border: `1px solid ${BAIN.graphite4}`,
  fontSize: 12,
  color: BAIN.graphite1,
} as const;

function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
      {STATUS_CHART_ORDER.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5 text-xs font-medium text-graphite-2">
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: s.color }}
            aria-hidden="true"
          />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/**
 * 1. Horizontal stacked bar: split of green / grey / red days with counts.
 */
const hideZero = (v: number) => (v > 0 ? v : "");

export function StatusSplitBar({
  green,
  grey,
  red,
}: {
  green: number;
  grey: number;
  red: number;
}) {
  const total = green + grey + red;
  if (total === 0) {
    return <p className="text-sm text-graphite-3 py-4 text-center">No days logged.</p>;
  }
  const chartData = [{ name: "Days", green, grey, red }];
  const counts = [
    { ...STATUS_CHART.green, value: green },
    { ...STATUS_CHART.grey, value: grey },
    { ...STATUS_CHART.red, value: red },
  ];
  return (
    <div className="space-y-3">
      <div className="h-12">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap={0}>
            <XAxis type="number" hide domain={[0, total]} />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip
              cursor={{ fill: "transparent" }}
              formatter={(value: number, name: string) => [`${value} days`, name]}
              contentStyle={tooltipStyle}
            />
            <Bar dataKey="green" stackId="s" name={STATUS_CHART.green.label} fill={STATUS_CHART.green.color} radius={[6, 0, 0, 6]} barSize={32}>
              <LabelList dataKey="green" position="center" formatter={hideZero} style={{ fontSize: 12, fill: "#fff", fontWeight: 700 }} />
            </Bar>
            <Bar dataKey="grey" stackId="s" name={STATUS_CHART.grey.label} fill={STATUS_CHART.grey.color} barSize={32}>
              <LabelList dataKey="grey" position="center" formatter={hideZero} style={{ fontSize: 12, fill: "#fff", fontWeight: 700 }} />
            </Bar>
            <Bar dataKey="red" stackId="s" name={STATUS_CHART.red.label} fill={STATUS_CHART.red.color} radius={[0, 6, 6, 0]} barSize={32}>
              <LabelList dataKey="red" position="center" formatter={hideZero} style={{ fontSize: 12, fill: "#fff", fontWeight: 700 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        {counts.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-xs font-medium text-graphite-2">
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
            {s.label} <span className="font-bold text-ink">{s.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * 2. % sustainable donut: green days as a share of total.
 */
export function SustainableDonut({
  green,
  grey,
  red,
  percent,
}: {
  green: number;
  grey: number;
  red: number;
  percent: number | null;
}) {
  const total = green + grey + red;
  const data =
    total === 0
      ? [{ name: "empty", value: 1, color: BAIN.graphite5 }]
      : [
          { name: STATUS_CHART.green.label, value: green, color: STATUS_CHART.green.color },
          { name: STATUS_CHART.grey.label, value: grey, color: STATUS_CHART.grey.color },
          { name: STATUS_CHART.red.label, value: red, color: STATUS_CHART.red.color },
        ];
  return (
    <div className="space-y-3">
      <div className="relative h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={78}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              isAnimationActive={total > 0}
            >
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            {total > 0 && <Tooltip formatter={(value: number, name: string) => [`${value} days`, name]} contentStyle={tooltipStyle} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-bold text-ink tracking-tight">
            {total > 0 && percent !== null ? `${Math.round(percent)}%` : "—"}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-graphite-3">Sustainable</span>
        </div>
      </div>
      <Legend />
    </div>
  );
}

/**
 * 3. Weekly trend: small stacked bar of green/grey/red day counts per week.
 */
export function WeeklyTrendChart({ data }: { data: WeekBucket[] }) {
  if (!data || data.length === 0) {
    return <p className="text-sm text-graphite-3 py-8 text-center">No days logged in this period.</p>;
  }
  const chartData = data.map((w) => ({
    label: format(parseISO(w.weekStart), "MMM d"),
    green: w.green,
    grey: w.grey,
    red: w.red,
  }));
  return (
    <div className="space-y-3">
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: BAIN.graphite2 }} tickLine={false} axisLine={{ stroke: BAIN.graphite4 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: BAIN.graphite2 }} tickLine={false} axisLine={false} width={32} />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
              contentStyle={tooltipStyle}
            />
            <Bar dataKey="green" stackId="s" name={STATUS_CHART.green.label} fill={STATUS_CHART.green.color} radius={[0, 0, 0, 0]} />
            <Bar dataKey="grey" stackId="s" name={STATUS_CHART.grey.label} fill={STATUS_CHART.grey.color} />
            <Bar dataKey="red" stackId="s" name={STATUS_CHART.red.label} fill={STATUS_CHART.red.color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend />
    </div>
  );
}

/**
 * 4. Top limitations: ranked horizontal bar of limitation tag frequency.
 * Only the single most-common limitation is highlighted in Bain red; every
 * other bar is graphite so red is reserved for the one thing to watch.
 */
export function TopLimitationsChart({ data }: { data: LimitationCount[] }) {
  if (!data || data.length === 0) {
    return (
      <p className="text-sm text-graphite-3 py-8 text-center">No limitation tags recorded in this period.</p>
    );
  }
  const height = Math.max(data.length * 38, 80);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 32, left: 0, bottom: 0 }}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="tag"
            width={130}
            tick={{ fontSize: 11, fill: BAIN.graphite2 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            formatter={(value: number) => [`${value}`, "Times selected"]}
            contentStyle={tooltipStyle}
          />
          <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === 0 ? BAIN.ragRed : BAIN.graphite2} />
            ))}
            <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: BAIN.graphite2, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
