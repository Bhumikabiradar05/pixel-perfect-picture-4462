import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { FolderOpen, LayoutDashboard, LoaderCircle, LogOut, SquarePen } from "lucide-react";
import { toast } from "sonner";

import { AnalysisProvider, useAnalysis } from "@/components/analysis-provider";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/_workspace")({
  component: Workspace,
});

const NAVIGATION = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/new", label: "New analysis", icon: SquarePen },
  { to: "/projects", label: "Projects", icon: FolderOpen },
] as const;

function Workspace() {
  return (
    <AnalysisProvider>
      <div className="min-h-screen md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
        <Sidebar />
        <MobileHeader />
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:px-10 md:pt-10 md:pb-16">
          <Outlet />
        </main>
        <MobileNavigation />
      </div>
    </AnalysisProvider>
  );
}

function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) toast.error("You were logged out on this device only.");
    await navigate({ to: "/auth", replace: true });
  };
}

function Sidebar() {
  const { user } = Route.useRouteContext();
  const { progress } = useAnalysis();
  const logout = useLogout();
  return (
    <aside className="sticky top-0 hidden h-screen flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
      <Link to="/dashboard" className="rounded-lg px-2 py-2 text-sidebar-accent-foreground">
        <Brand />
      </Link>
      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {NAVIGATION.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring"
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {label}
            {to === "/new" && progress ? (
              <LoaderCircle
                className="ml-auto size-4 animate-spin text-sidebar-primary"
                aria-label="Analysis running"
              />
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-sidebar-border pt-4">
        <p className="truncate px-3 text-sm" title={user.email}>
          {user.email}
        </p>
        <Button
          variant="ghost"
          onClick={logout}
          className="mt-1 w-full justify-start px-3 font-medium hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <LogOut aria-hidden="true" />
          Log out
        </Button>
      </div>
    </aside>
  );
}

function MobileHeader() {
  const logout = useLogout();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-sidebar px-4 py-2.5 text-sidebar-accent-foreground md:hidden">
      <Link to="/dashboard">
        <Brand />
      </Link>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Log out"
        onClick={logout}
        className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <LogOut aria-hidden="true" />
      </Button>
    </header>
  );
}

function MobileNavigation() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAVIGATION.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground"
          activeProps={{ className: "text-primary" }}
        >
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
