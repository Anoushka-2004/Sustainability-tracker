import { useMemo, useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERIOD_OPTIONS } from "@/lib/constants";
import {
  useGetMyProfile,
  getGetMyProfileQueryKey,
  useListTeams,
  getListTeamsQueryKey,
  useGetScopeSummary,
  getGetScopeSummaryQueryKey,
  type Period,
  type ScopeType,
} from "@workspace/api-client-react";
import { Loader2, Users, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusSplitBar, SustainableDonut, WeeklyTrendChart, TopLimitationsChart } from "@/components/charts";

interface ScopeOption {
  key: string;
  label: string;
  scopeType: ScopeType;
  scopeId?: number;
}

function parseScopeKey(key: string): { scopeType: ScopeType; scopeId?: number } {
  if (key === "me") return { scopeType: "me" };
  if (key === "all") return { scopeType: "all" };
  const [type, id] = key.split(":");
  return { scopeType: type as ScopeType, scopeId: Number(id) };
}

const WATCH_TITLE: Record<string, string> = {
  person: "People to watch",
  team: "Teams to watch",
  cluster: "Clusters to watch",
};

export default function TeamView() {
  const [period, setPeriod] = useState<Period>("this_month");
  const [scopeKey, setScopeKey] = useState<string>("me");

  const { data: profileEnv, isLoading: loadingProfile } = useGetMyProfile({
    query: { queryKey: getGetMyProfileQueryKey() },
  });
  const profile = profileEnv?.profile ?? null;
  const role = profile?.role ?? "member";

  // Admins can pick any team; load the full team list for them.
  const { data: teams = [] } = useListTeams(undefined, {
    query: {
      queryKey: getListTeamsQueryKey(),
      enabled: role === "admin",
    },
  });

  const scopeOptions = useMemo<ScopeOption[]>(() => {
    const opts: ScopeOption[] = [
      { key: "me", label: "My data", scopeType: "me" },
    ];
    if (!profile) return opts;

    if (role === "lead") {
      opts.push({
        key: `team:${profile.teamId}`,
        label: `My team — ${profile.teamName}`,
        scopeType: "team",
        scopeId: profile.teamId,
      });
    }

    if (role === "admin") {
      for (const team of teams) {
        opts.push({
          key: `team:${team.id}`,
          label: team.name,
          scopeType: "team",
          scopeId: team.id,
        });
      }
      opts.push({
        key: `cluster:${profile.clusterId}`,
        label: `My cluster — ${profile.clusterName}`,
        scopeType: "cluster",
        scopeId: profile.clusterId,
      });
      opts.push({ key: "all", label: "All clusters", scopeType: "all" });
    }

    return opts;
  }, [profile, role, teams]);

  const activeScope = useMemo(() => parseScopeKey(scopeKey), [scopeKey]);

  const summaryParams = {
    scopeType: activeScope.scopeType,
    ...(activeScope.scopeId != null ? { scopeId: activeScope.scopeId } : {}),
    period,
  };

  const { data: summary, isLoading: loadingSummary } = useGetScopeSummary(
    summaryParams,
    {
      query: {
        queryKey: getGetScopeSummaryQueryKey(summaryParams),
        enabled: !loadingProfile && !!profile,
      },
    },
  );

  const hasData = summary && summary.daysLogged > 0;
  const canAggregate = role === "lead" || role === "admin";

  const handleExport = () => {
    const params = new URLSearchParams();
    params.set("scopeType", activeScope.scopeType);
    if (activeScope.scopeId != null) params.set("scopeId", String(activeScope.scopeId));
    params.set("period", period);
    const a = document.createElement("a");
    a.href = `/api/export/entries.csv?${params.toString()}`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const kpis = [
    {
      label: "Total red days",
      value: summary?.redDays ?? 0,
      tone: "bg-rag-red-fill text-bain-ruby",
    },
    {
      label: "Total grey days",
      value: summary?.greyDays ?? 0,
      tone: "bg-graphite-5 text-graphite-1",
    },
    {
      label: "Total green days",
      value: summary?.greenDays ?? 0,
      tone: "bg-white text-rag-green border border-graphite-4",
    },
    {
      label: "People who logged",
      value: summary?.peopleLogged ?? 0,
      tone: "bg-white text-graphite-1 border border-graphite-4",
    },
    {
      label: "Days logged",
      value: summary?.daysLogged ?? 0,
      tone: "bg-white text-graphite-1 border border-graphite-4",
    },
  ];

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-ink tracking-tight">
            Team &amp; Cluster view
          </h1>
          <p className="text-sm text-graphite-2">
            {canAggregate
              ? "Roll up sustainability across people, teams, and clusters."
              : "Your personal roll-up. Team and cluster views are available to leads and admins."}
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={scopeKey} onValueChange={setScopeKey}>
            <SelectTrigger className="flex-1 bg-white border-graphite-4 rounded-xl h-11 shadow-sm">
              <SelectValue placeholder="Select scope" />
            </SelectTrigger>
            <SelectContent className="rounded-xl max-h-72">
              <SelectGroup>
                <SelectLabel>Scope</SelectLabel>
                {scopeOptions.map((opt) => (
                  <SelectItem key={opt.key} value={opt.key}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-full sm:w-[160px] bg-white border-graphite-4 rounded-xl h-11 shadow-sm">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {PERIOD_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {canAggregate && (
            <Button
              variant="outline"
              onClick={handleExport}
              className="h-11 min-h-[44px] rounded-xl border-graphite-4 text-graphite-1 shadow-sm"
            >
              <Download className="w-4 h-4 mr-2" /> Export CSV
            </Button>
          )}
        </div>

        {/* Headline */}
        <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl overflow-hidden">
          <CardContent className="p-6 sm:p-8 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-graphite-2 uppercase tracking-wider mb-1">
              % Sustainable
            </p>
            <p className="text-xs text-graphite-2 mb-2">
              {summary?.scopeLabel ?? "—"}
            </p>
            {loadingSummary ? (
              <Loader2 className="w-10 h-10 animate-spin text-graphite-4 my-4" />
            ) : (
              <span className="text-6xl sm:text-7xl font-bold tracking-tighter text-bain-red">
                {hasData && summary.percentSustainable !== null
                  ? `${Math.round(summary.percentSustainable)}%`
                  : "—"}
              </span>
            )}
            <p className="text-sm text-graphite-2 mt-3 font-medium">
              {hasData
                ? `${summary.greenDays} of ${summary.daysLogged} logged days sustainable`
                : "No days logged for this scope and period"}
            </p>
          </CardContent>
        </Card>

        {/* KPI tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {kpis.map((kpi) => (
            <Card
              key={kpi.label}
              className={`shadow-sm rounded-2xl ${kpi.tone}`}
            >
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <p className="text-2xl font-bold">
                  {loadingSummary ? "-" : kpi.value}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-wider mt-1 opacity-80">
                  {kpi.label}
                </p>
              </CardContent>
            </Card>
          ))}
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

        {/* Watch list */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-ink tracking-tight">
              {summary ? WATCH_TITLE[summary.watchListKind] : "Watch list"}
            </h2>
            <span className="text-xs text-graphite-3">
              ranked by red days
            </span>
          </div>

          {loadingSummary ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-graphite-4" />
            </div>
          ) : !summary || summary.watchList.length === 0 ? (
            <div className="py-12 text-center bg-graphite-5/40 rounded-3xl border border-graphite-4 border-dashed">
              <Users className="w-6 h-6 text-graphite-3 mx-auto mb-2" />
              <p className="text-graphite-2">No red days in this period.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {summary.watchList.map((item, i) => (
                <div
                  key={item.id}
                  className="p-4 bg-white border border-graphite-4 rounded-2xl shadow-sm flex items-center gap-4 animate-in slide-in-from-bottom-2 fade-in"
                  style={{ animationFillMode: "both", animationDelay: `${i * 40}ms` }}
                >
                  <div className="w-8 h-8 rounded-full bg-graphite-5 text-graphite-1 flex items-center justify-center font-bold text-sm shrink-0">
                    {i + 1}
                  </div>
                  <span className="flex-1 min-w-0 font-medium text-ink truncate">
                    {item.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rag-red-fill text-bain-ruby text-sm font-semibold shrink-0">
                    <span aria-hidden="true">✕</span>
                    {item.redDays}
                    <span className="sr-only">red days</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
