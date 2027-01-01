import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";

const TITLE = "Set a new password | BriefReady";
const DESCRIPTION = "Choose a new password for your BriefReady account.";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  // The link in the email signs the visitor in for this one change.
  const session = useSession();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setBusy(true);
    setError(null);
    const result = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (result.error) {
      setError(
        result.error.code === "same_password"
          ? "That's already your password. Choose a different one."
          : result.error.code === "weak_password"
            ? "Choose a stronger password that's harder to guess."
            : "Your password couldn't be changed. Ask for a new link and try again.",
      );
      return;
    }
    toast.success("Your new password is set.");
    await navigate({ to: "/dashboard", replace: true });
  };

  if (session === undefined) return <AuthLayout title="Checking your link…">{null}</AuthLayout>;
  if (!session) {
    return (
      <AuthLayout title="This link has expired">
        <p className="mt-3 text-muted-foreground">Ask for a new one and open it within an hour.</p>
        <Button asChild className="mt-8">
          <Link to="/auth" search={{ mode: "forgot" }}>
            Send a new link
          </Link>
        </Button>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Set a new password">
      <form onSubmit={submit} className="mt-8 grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-describedby="password-hint"
          />
          <p id="password-hint" className="text-sm text-muted-foreground">
            At least 8 characters.
          </p>
        </div>
        <p role="alert" className="text-sm font-medium text-destructive empty:hidden">
          {error}
        </p>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </form>
    </AuthLayout>
  );
}
