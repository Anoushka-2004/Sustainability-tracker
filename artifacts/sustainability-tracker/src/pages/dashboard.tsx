import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PERIOD_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import {
  useGetDashboardSummary,
  useListMyEntries,
  useDeleteMyEntry,
  getGetDashboardSummaryQueryKey,
  getListMyEntriesQueryKey,
} from "@workspace/api-client-react";
import { Period } from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import { Loader2, Pencil, Trash2, CalendarPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { StatusSplitBar, SustainableDonut, WeeklyTrendChart, TopLimitationsChart } from "@/components/charts";

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>("this_month" as Period);
  const [, setLocation] = useLocation();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary(
    { period },
    { query: { queryKey: getGetDashboardSummaryQueryKey({ period }) } }
  );

  const { data: entries = [], isLoading: loadingEntries } = useListMyEntries(
    { period },
    { query: { queryKey: getListMyEntriesQueryKey({ period }) } }
  );

  const deleteEntry = useDeleteMyEntry();

  const hasData = summary && summary.daysLogged > 0;

  const handleDelete = () => {
    if (!deleteId) return;
    deleteEntry.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          toast({ title: "Entry deleted", description: "Your reflection was removed." });
          queryClient.invalidateQueries({ queryKey: getListMyEntriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          setDeleteId(null);
        },
        onError: () => {
          toast({ title: "Couldn't delete entry", description: "Please try again.", variant: "destructive" });
          setDeleteId(null);
        },
      }
    );
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-ink tracking-tight">Dashboard</h1>

          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[160px] bg-white border-graphite-4 rounded-xl h-11 shadow-sm">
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
          <Card className="col-span-2 bg-white border border-graphite-4 shadow-sm rounded-3xl overflow-hidden">
            <CardContent className="p-6 sm:p-8 flex flex-col items-center justify-center text-center relative">
              <p className="text-sm font-medium text-graphite-2 uppercase tracking-wider mb-2">Sustainable Days</p>
              {loadingSummary ? (
                <Loader2 className="w-10 h-10 animate-spin text-graphite-4 my-4" />
              ) : (
                <div className="flex items-baseline gap-1">
                  <span className="text-6xl sm:text-7xl font-bold tracking-tighter text-bain-red">
                    {hasData && summary.percentSustainable !== null ? `${Math.round(summary.percentSustainable)}%` : "—"}
                  </span>
                </div>
              )}
              <p className="text-sm text-graphite-2 mt-3 font-medium">
                {hasData ? `${summary.greenDays} out of ${summary.daysLogged} days logged` : "No days logged in this period"}
              </p>
            </CardContent>
          </Card>

          {/* Watch metrics */}
          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
            <CardContent className="p-5 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-graphite-2 text-white flex items-center justify-center mb-3 font-bold text-lg" aria-hidden="true">!</div>
              <p className="text-2xl font-bold text-ink">{loadingSummary ? "-" : summary?.greyDays || 0}</p>
              <p className="text-xs font-medium text-graphite-2 uppercase tracking-wider mt-1">Strained</p>
            </CardContent>
          </Card>

          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
            <CardContent className="p-5 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-bain-red text-white flex items-center justify-center mb-3 font-bold text-lg" aria-hidden="true">✕</div>
              <p className="text-2xl font-bold text-ink">{loadingSummary ? "-" : summary?.redDays || 0}</p>
              <p className="text-xs font-medium text-graphite-2 uppercase tracking-wider mt-1">Unsustainable</p>
            </CardContent>
          </Card>
        </div>

        {/* Visualisations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-4">Day split</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
              ) : (
                <StatusSplitBar green={summary.greenDays} grey={summary.greyDays} red={summary.redDays} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-4">% Sustainable</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
              ) : (
                <SustainableDonut green={summary.greenDays} grey={summary.greyDays} red={summary.redDays} percent={summary.percentSustainable} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl sm:col-span-2">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-4">Weekly trend</h3>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
              ) : (
                <WeeklyTrendChart data={summary.weeklyTrend} />
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl sm:col-span-2">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-1">Top limitations</h3>
              <p className="text-xs text-graphite-3 mb-4">How often each limitation was selected</p>
              {loadingSummary || !summary ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
              ) : (
                <TopLimitationsChart data={summary.topLimitations} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Entries */}
        <div className="space-y-4 pt-4">
          <h2 className="text-lg font-semibold text-ink tracking-tight">Recent Reflections</h2>

          {loadingEntries ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-graphite-4" />
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 px-6 text-center bg-graphite-5/40 rounded-3xl border border-graphite-4 border-dashed">
              <CalendarPlus className="w-7 h-7 text-graphite-3 mx-auto mb-3" />
              <p className="text-ink font-medium">No reflections logged yet</p>
              <p className="text-sm text-graphite-2 mt-1 mb-4">Log how your day felt to start tracking your pace.</p>
              <Button onClick={() => setLocation("/")} className="rounded-xl min-h-[44px]">Log my day</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry, i) => {
                const statusOpt = STATUS_OPTIONS.find(o => o.value === entry.status) || STATUS_OPTIONS[0];
                return (
                  <div
                    key={entry.id}
                    className="p-4 bg-white border border-graphite-4 rounded-2xl shadow-sm flex gap-4 items-start animate-in slide-in-from-bottom-2 fade-in"
                    style={{ animationFillMode: "both", animationDelay: `${i * 50}ms` }}
                  >
                    <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-lg ${statusOpt.iconClass}`} aria-hidden="true">
                      {statusOpt.icon}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="font-semibold text-ink">{format(parseISO(entry.date), "MMM d, yyyy")}</span>
                        <span className="text-xs font-medium text-graphite-2">{statusOpt.label}</span>
                      </div>
                      {entry.feeling && (
                        <p className="text-sm text-graphite-1 leading-relaxed mb-2">{entry.feeling}</p>
                      )}
                      {entry.limitationTags && entry.limitationTags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {entry.limitationTags.map(tag => (
                            <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-graphite-5 text-graphite-1">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {entry.note && (
                        <p className="text-xs text-graphite-2 mt-2 italic flex gap-1"><span className="not-italic">📝</span> {entry.note}</p>
                      )}
                      <div className="flex items-center gap-1 mt-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 min-h-[44px] sm:min-h-0 px-3 text-graphite-2 hover:text-bain-red"
                          onClick={() => setLocation(`/?date=${entry.date}`)}
                        >
                          <Pencil className="w-4 h-4 mr-1.5" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 min-h-[44px] sm:min-h-0 px-3 text-graphite-2 hover:text-bain-red"
                          onClick={() => setDeleteId(entry.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-1.5" /> Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes your reflection for this day. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl min-h-[44px]">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteEntry.isPending}
              className="rounded-xl min-h-[44px] bg-bain-red text-white hover:bg-bain-ruby"
            >
              {deleteEntry.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
