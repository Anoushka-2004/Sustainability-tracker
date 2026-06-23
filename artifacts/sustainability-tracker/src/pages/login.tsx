import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Leaf } from "lucide-react";
import { Redirect } from "wouter";

export default function Login() {
  const { login, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-slate-200" />
          <div className="h-4 w-24 bg-slate-200 rounded" />
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background p-6">
      <div className="max-w-md w-full flex flex-col items-center text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="h-20 w-20 bg-primary/10 rounded-3xl flex items-center justify-center rotate-3">
          <Leaf className="h-10 w-10 text-primary -rotate-3" />
        </div>
        
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Team Sustainability
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed max-w-sm mx-auto">
            A daily space to reflect on your workload and ensure your pace is sustainable over time.
          </p>
        </div>

        <Button 
          onClick={login} 
          size="lg" 
          className="w-full sm:w-auto px-8 py-6 rounded-full text-lg shadow-sm hover:shadow-md transition-all active:scale-95"
        >
          Log in to continue
        </Button>
      </div>
    </div>
  );
}
