import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { CalendarDays, LayoutDashboard, Users, Settings, LogOut } from "lucide-react";
import { useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";

const navItemClass =
  "flex-1 flex flex-col items-center justify-center gap-1 min-h-[56px] text-graphite-2 hover:text-bain-red transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-bain-red rounded-lg py-1 data-[active=true]:text-bain-red data-[active=true]:font-semibold";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();

  const { data: profileEnv } = useGetMyProfile({
    query: { queryKey: getGetMyProfileQueryKey() },
  });
  const isAdmin = profileEnv?.profile?.role === "admin";

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6 pb-28">
        {children}
      </main>

      {/* Mobile-first bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-graphite-4 pb-safe z-50">
        <div className="max-w-2xl mx-auto px-2 flex justify-between items-center h-16">
          <Link href="/" className={navItemClass} data-active={location === "/"}>
            <CalendarDays className="h-5 w-5" />
            <span className="text-[10px] font-medium">Log Day</span>
          </Link>
          <Link href="/dashboard" className={navItemClass} data-active={location === "/dashboard"}>
            <LayoutDashboard className="h-5 w-5" />
            <span className="text-[10px] font-medium">Dashboard</span>
          </Link>
          <Link href="/team" className={navItemClass} data-active={location === "/team"}>
            <Users className="h-5 w-5" />
            <span className="text-[10px] font-medium">Team</span>
          </Link>
          {isAdmin && (
            <Link href="/settings" className={navItemClass} data-active={location === "/settings"}>
              <Settings className="h-5 w-5" />
              <span className="text-[10px] font-medium">Settings</span>
            </Link>
          )}
          <button
            onClick={logout}
            className="flex-1 flex flex-col items-center justify-center gap-1 min-h-[56px] text-graphite-2 hover:text-bain-red transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-bain-red rounded-lg py-1"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-[10px] font-medium">Log out</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
