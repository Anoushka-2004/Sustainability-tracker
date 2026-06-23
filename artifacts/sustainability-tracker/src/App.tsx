import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";

import Login from "@/pages/login";
import Onboarding from "@/pages/onboarding";
import LogDay from "@/pages/log-day";
import Dashboard from "@/pages/dashboard";
import TeamView from "@/pages/team-view";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, path }: { component: any, path?: string }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  // Use options object to enable conditional fetching properly
  const { data: profileEnv, isLoading: profileLoading } = useGetMyProfile({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetMyProfileQueryKey()
    }
  });

  if (authLoading || (isAuthenticated && profileLoading)) {
    return <div className="min-h-[100dvh] bg-background" />;
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  // If authenticated but no profile, redirect to onboarding (unless we are already there)
  if (!profileEnv?.profile && path !== "/onboarding") {
    return <Redirect to="/onboarding" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/onboarding" component={() => <ProtectedRoute component={Onboarding} path="/onboarding" />} />
      <Route path="/" component={() => <ProtectedRoute component={LogDay} path="/" />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} path="/dashboard" />} />
      <Route path="/team" component={() => <ProtectedRoute component={TeamView} path="/team" />} />
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} path="/settings" />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
