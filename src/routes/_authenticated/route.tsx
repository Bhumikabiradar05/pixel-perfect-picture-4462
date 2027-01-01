import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { PageLoading } from "@/components/states";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so the signed-in area is never rendered on the server.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  pendingComponent: () => <PageLoading label="Opening your workspace" />,
  component: () => <Outlet />,
});
