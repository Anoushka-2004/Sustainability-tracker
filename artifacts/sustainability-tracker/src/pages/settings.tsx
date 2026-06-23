import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useGetMyProfile,
  getGetMyProfileQueryKey,
  useListClusters,
  getListClustersQueryKey,
  useListTeams,
  getListTeamsQueryKey,
  useRenameCluster,
  useRenameTeam,
  useSeedDemoData,
  useResetDemoData,
  getGetDashboardSummaryQueryKey,
  getGetScopeSummaryQueryKey,
  type Cluster,
  type Team,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Database, Trash2, ShieldAlert } from "lucide-react";

function RenameRow({
  initialName,
  saving,
  onSave,
}: {
  initialName: string;
  saving: boolean;
  onSave: (name: string) => void;
}) {
  const [value, setValue] = useState(initialName);
  const trimmed = value.trim();
  const changed = trimmed.length > 0 && trimmed !== initialName;
  return (
    <div className="flex items-center gap-2">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-11 rounded-xl bg-white border-graphite-4 focus-visible:ring-bain-red"
        aria-label={`Rename ${initialName}`}
      />
      <Button
        onClick={() => onSave(trimmed)}
        disabled={!changed || saving}
        className="h-11 min-h-[44px] rounded-xl shrink-0"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
      </Button>
    </div>
  );
}

export default function Settings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: profileEnv, isLoading: loadingProfile } = useGetMyProfile({
    query: { queryKey: getGetMyProfileQueryKey() },
  });
  const isAdmin = profileEnv?.profile?.role === "admin";

  const { data: clusters = [], isLoading: loadingClusters } = useListClusters({
    query: { queryKey: getListClustersQueryKey(), enabled: isAdmin },
  });
  const { data: teams = [], isLoading: loadingTeams } = useListTeams(undefined, {
    query: { queryKey: getListTeamsQueryKey(), enabled: isAdmin },
  });

  const renameCluster = useRenameCluster();
  const renameTeam = useRenameTeam();
  const seedDemo = useSeedDemoData();
  const resetDemo = useResetDemoData();

  const [pendingId, setPendingId] = useState<string | null>(null);

  const invalidateOrg = () => {
    queryClient.invalidateQueries({ queryKey: getListClustersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
  };

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetScopeSummaryQueryKey() });
  };

  const handleRenameCluster = (cluster: Cluster, name: string) => {
    setPendingId(`c-${cluster.id}`);
    renameCluster.mutate(
      { id: cluster.id, data: { name } },
      {
        onSuccess: () => {
          toast({ title: "Cluster renamed", description: `Now “${name}”.` });
          invalidateOrg();
        },
        onError: () => toast({ title: "Rename failed", description: "Please try again.", variant: "destructive" }),
        onSettled: () => setPendingId(null),
      }
    );
  };

  const handleRenameTeam = (team: Team, name: string) => {
    setPendingId(`t-${team.id}`);
    renameTeam.mutate(
      { id: team.id, data: { name } },
      {
        onSuccess: () => {
          toast({ title: "Team renamed", description: `Now “${name}”.` });
          invalidateOrg();
        },
        onError: () => toast({ title: "Rename failed", description: "Please try again.", variant: "destructive" }),
        onSettled: () => setPendingId(null),
      }
    );
  };

  const handleSeed = () => {
    seedDemo.mutate(
      undefined,
      {
        onSuccess: (res) => {
          toast({
            title: "Demo data loaded",
            description: `${res.usersCreated} people and ${res.entriesCreated} entries added.`,
          });
          invalidateOrg();
          invalidateData();
        },
        onError: () => toast({ title: "Couldn't load demo data", description: "Please try again.", variant: "destructive" }),
      }
    );
  };

  const handleReset = () => {
    resetDemo.mutate(
      undefined,
      {
        onSuccess: (res) => {
          toast({
            title: "Demo data cleared",
            description: `${res.usersRemoved} people and ${res.entriesRemoved} entries removed.`,
          });
          invalidateOrg();
          invalidateData();
        },
        onError: () => toast({ title: "Couldn't clear demo data", description: "Please try again.", variant: "destructive" }),
      }
    );
  };

  if (loadingProfile) {
    return (
      <Layout>
        <div className="py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-graphite-4" />
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="py-16 text-center">
          <ShieldAlert className="w-10 h-10 text-graphite-3 mx-auto mb-3" />
          <h1 className="text-xl font-semibold text-ink">Admins only</h1>
          <p className="text-sm text-graphite-2 mt-1">You don't have access to settings.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-ink tracking-tight">Settings</h1>
          <p className="text-sm text-graphite-2">Manage your organisation and demo data.</p>
        </div>

        {/* Rename clusters */}
        <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
          <CardContent className="p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Clusters</h2>
              <p className="text-xs text-graphite-3 mt-0.5">Rename a cluster / department.</p>
            </div>
            {loadingClusters ? (
              <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
            ) : clusters.length === 0 ? (
              <p className="text-sm text-graphite-2 py-4 text-center">No clusters yet.</p>
            ) : (
              <div className="space-y-3">
                {clusters.map((c) => (
                  <RenameRow
                    key={c.id}
                    initialName={c.name}
                    saving={pendingId === `c-${c.id}`}
                    onSave={(name) => handleRenameCluster(c, name)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rename teams */}
        <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
          <CardContent className="p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Teams</h2>
              <p className="text-xs text-graphite-3 mt-0.5">Rename a team.</p>
            </div>
            {loadingTeams ? (
              <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-graphite-4" /></div>
            ) : teams.length === 0 ? (
              <p className="text-sm text-graphite-2 py-4 text-center">No teams yet.</p>
            ) : (
              <div className="space-y-3">
                {teams.map((t) => (
                  <RenameRow
                    key={t.id}
                    initialName={t.name}
                    saving={pendingId === `t-${t.id}`}
                    onSave={(name) => handleRenameTeam(t, name)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Demo data */}
        <Card className="bg-white border border-graphite-4 shadow-sm rounded-3xl">
          <CardContent className="p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Demo data</h2>
              <p className="text-xs text-graphite-3 mt-0.5">
                Populate the app with sample people and entries to explore the dashboards, then clear it when done.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={handleSeed}
                disabled={seedDemo.isPending}
                className="h-11 min-h-[44px] rounded-xl flex-1"
              >
                {seedDemo.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : (<><Database className="w-4 h-4 mr-2" /> Load demo data</>)}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={resetDemo.isPending}
                    className="h-11 min-h-[44px] rounded-xl flex-1 border-graphite-4 text-bain-red hover:text-bain-ruby"
                  >
                    {resetDemo.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : (<><Trash2 className="w-4 h-4 mr-2" /> Clear demo data</>)}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-2xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear all demo data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes every demo person and their entries. Real team data is untouched.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl min-h-[44px]">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleReset}
                      className="rounded-xl min-h-[44px] bg-bain-red text-white hover:bg-bain-ruby"
                    >
                      Clear
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
