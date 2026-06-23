import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { CalendarDays, LayoutDashboard, Users, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6 pb-24">
        {children}
      </main>
      
      {/* Mobile-first bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 pb-safe z-50">
        <div className="max-w-2xl mx-auto px-4 flex justify-between items-center h-16">
          <Link href="/" className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg py-1 data-[active=true]:text-primary" data-active={location === "/"}>
            <CalendarDays className="h-5 w-5" />
            <span className="text-[10px] font-medium">Log Day</span>
          </Link>
          <Link href="/dashboard" className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg py-1 data-[active=true]:text-primary" data-active={location === "/dashboard"}>
            <LayoutDashboard className="h-5 w-5" />
            <span className="text-[10px] font-medium">Dashboard</span>
          </Link>
          <Link href="/team" className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg py-1 data-[active=true]:text-primary" data-active={location === "/team"}>
            <Users className="h-5 w-5" />
            <span className="text-[10px] font-medium">Team</span>
          </Link>
          <button 
            onClick={logout}
            className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-destructive transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-destructive rounded-lg py-1"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-[10px] font-medium">Log out</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
