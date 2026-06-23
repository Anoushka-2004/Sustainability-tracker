import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetMyProfile, useSaveMyProfile, useListClusters, useListTeams, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: profileEnv, isLoading: isProfileLoading } = useGetMyProfile();
  
  const [name, setName] = useState("");
  const [clusterName, setClusterName] = useState("");
  const [teamName, setTeamName] = useState("");

  const saveProfile = useSaveMyProfile();

  const { data: clusters = [] } = useListClusters();
  const { data: teams = [] } = useListTeams();

  if (isProfileLoading) {
    return <div className="min-h-[100dvh] bg-background" />;
  }

  // If we already have a profile, we shouldn't be here
  if (profileEnv?.profile) {
    setLocation("/");
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !clusterName || !teamName) return;

    saveProfile.mutate({
      data: { name, clusterName, teamName }
    }, {
      onSuccess: (profile) => {
        queryClient.setQueryData(getGetMyProfileQueryKey(), { profile });
        setLocation("/");
      }
    });
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-lg border border-graphite-4 shadow-xl bg-white rounded-3xl overflow-hidden">
        <CardHeader className="pb-8 pt-10 px-8 text-center">
          <CardTitle className="text-3xl font-semibold mb-2 text-ink">Welcome to the team</CardTitle>
          <CardDescription className="text-base text-graphite-2">
            Let's get you set up. Who are you and where do you work?
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-graphite-1 ml-1">Your Name</Label>
              <Input 
                id="name" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="Jane Doe"
                required
                className="h-14 rounded-2xl px-5 bg-white border-graphite-4 text-lg shadow-sm focus-visible:ring-bain-red"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="cluster" className="text-graphite-1 ml-1">Cluster / Department</Label>
              <div className="relative">
                <Input 
                  id="cluster" 
                  value={clusterName} 
                  onChange={(e) => setClusterName(e.target.value)} 
                  placeholder="e.g. Product, Engineering"
                  required
                  list="clusters-list"
                  className="h-14 rounded-2xl px-5 bg-white border-graphite-4 text-lg shadow-sm focus-visible:ring-bain-red"
                />
                <datalist id="clusters-list">
                  {clusters.map(c => <option key={c.id} value={c.name} />)}
                </datalist>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="team" className="text-graphite-1 ml-1">Team Name</Label>
              <div className="relative">
                <Input 
                  id="team" 
                  value={teamName} 
                  onChange={(e) => setTeamName(e.target.value)} 
                  placeholder="e.g. Core Experience"
                  required
                  list="teams-list"
                  className="h-14 rounded-2xl px-5 bg-white border-graphite-4 text-lg shadow-sm focus-visible:ring-bain-red"
                />
                <datalist id="teams-list">
                  {teams.map(t => <option key={t.id} value={t.name} />)}
                </datalist>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-14 rounded-2xl text-lg font-medium mt-4 shadow-md transition-transform active:scale-[0.98]"
              disabled={saveProfile.isPending || !name || !clusterName || !teamName}
            >
              {saveProfile.isPending ? "Saving..." : (
                <span className="flex items-center gap-2">
                  Complete setup <Check className="w-5 h-5" />
                </span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
