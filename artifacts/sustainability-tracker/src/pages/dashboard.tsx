import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PERIOD_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { useGetDashboardSummary, useListMyEntries, getGetDashboardSummaryQueryKey, getListMyEntriesQueryKey } from "@workspace/api-client-react";
import { Period, Status } from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import { Loader2 } from "lucide-react";
import { StatusSplitBar, SustainableDonut, WeeklyTrendChart, TopLimitationsChart } from "@/components/charts";

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>("this_month" as Period);

  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary(
    { period },
    { query: { queryKey: getGetDashboardSummaryQueryKey({ period }) } }
  );

  const { data: entries = [], isLoading: loadingEntries } = useListMyEntries(
    { period },
    { query: { queryKey: getListMyEntriesQueryKey({ period }) } }
  );

  const hasData = summary && summary.daysLogged > 0;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Dashboard</h1>
          
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[160px] bg-white border-slate-200 rounded-xl h-10 shadow-sm">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {PERIOD_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4">
          {/* Main KPI */}
          <Card className="col-span-2 bg-gradient-to-br from-primary/10 to-primary/5 border-none shadow-sm rounded-3xl overflow-hidden">
            <CardContent className="p-6 sm:p-8 flex flex-col items-center justify-center text-center relative">
              <p className="text-sm font-medium text-primary/80 uppercase tracking-wider mb-2">Sustainable Days</p>
              {loadingSummary ? (
                <Loader2 className="w-10 h-10 animate-spin text-primary/50 my-4" />
              ) : (
                <div className="flex items-baseline gap-1">
                  <span className="text-6xl sm:text-7xl font-bold tracking-tighter text-primary">
                    {hasData && summary.percentSustainable !== null ? `${Math.round(summary.percentSustainable)}%` : "—"}
                  </span>
                </div>
              )}
              <p className="text-sm text-slate-500 mt-3 font-medium">
                {hasData ? `${summary.greenDays} out of ${summary.daysLogged} days logged` : "No days logged in this period"}
              </p>
            </CardContent>
          </Card>

          {/* Watch metrics */}
          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl">
            <CardContent className="p-5 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-3 font-bold text-lg">!</div>
              <p className="text-2xl font-bold text-slate-800">{loadingSummary ? "-" : summary?.greyDays || 0}</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">Strained</p>
            </CardContent>
          </Card>
          
          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl">
            <CardContent className="p-5 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3 font-bold text-lg">✕</div>
              <p className="text-2xl font-bold text-slate-800">{loadingSummary ? "-" : summary?.redDays || 0}</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">Unsustainable</p>
            </CardContent>
          </Card>
        </div>

        {/* Visualisations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Day split</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
              ) : (
                <StatusSplitBar green={summary.greenDays} grey={summary.greyDays} red={summary.redDays} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">% Sustainable</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
              ) : (
                <SustainableDonut green={summary.greenDays} grey={summary.greyDays} red={summary.redDays} percent={summary.percentSustainable} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl sm:col-span-2">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Weekly trend</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
              ) : (
                <WeeklyTrendChart data={summary.weeklyTrend} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-100 shadow-sm rounded-3xl sm:col-span-2">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-1">Top limitations</h3>
              <p className="text-xs text-slate-400 mb-4">How often each limitation was selected</p>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
              ) : (
                <TopLimitationsChart data={summary.topLimitations} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Entries */}
        <div className="space-y-4 pt-4">
          <h2 className="text-lg font-semibold text-slate-800 tracking-tight">Recent Reflections</h2>
          
          {loadingEntries ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-3xl border border-slate-100 border-dashed">
              <p className="text-slate-500">No reflections logged yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry, i) => {
                const statusOpt = STATUS_OPTIONS.find(o => o.value === entry.status) || STATUS_OPTIONS[0];
                return (
                  <div 
                    key={entry.id} 
                    className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex gap-4 items-start animate-in slide-in-from-bottom-2 fade-in"
                    style={{ animationFillMode: "both", animationDelay: `${i * 50}ms` }}
                  >
                    <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-lg ${statusOpt.iconClass}`}>
                      {statusOpt.icon}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="font-semibold text-slate-900">{format(parseISO(entry.date), "MMM d, yyyy")}</span>
                        <span className="text-xs font-medium text-slate-400">{statusOpt.label}</span>
                      </div>
                      {entry.feeling && (
                        <p className="text-sm text-slate-600 leading-relaxed mb-2">{entry.feeling}</p>
                      )}
                      {entry.limitationTags && entry.limitationTags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {entry.limitationTags.map(tag => (
                            <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {entry.note && (
                        <p className="text-xs text-slate-400 mt-2 italic flex gap-1"><span className="not-italic">📝</span> {entry.note}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
