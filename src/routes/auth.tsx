import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-session";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

const TITLE = "Log in to BriefReady";
const DESCRIPTION = "Log in or create an account to turn client messages into project briefs.";
const MIN_PASSWORD = 8;

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ mode: z.string().optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap",
      },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";
type Sent = { kind: "confirm" | "reset"; email: string };

const COPY = {
  login: { title: "Welcome back", submit: "Log in", busy: "Logging in…" },
  signup: { title: "Create your account", submit: "Sign up", busy: "Creating account…" },
  forgot: { title: "Reset your password", submit: "Send reset link", busy: "Sending…" },
} as const;

function explain(error: { code?: string | undefined; message: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match an account.";
    case "email_not_confirmed":
      return "Confirm your email first. We've just sent you a new link.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Log in instead.";
    case "weak_password":
      return "Choose a stronger password that's harder to guess.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a minute, then try again.";
    case "email_address_invalid":
      return "Enter a valid email address.";
    default:
      return "Something went wrong. Check your connection and try again.";
  }
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const session = useSession();
  const mode: Mode = search.mode === "signup" || search.mode === "forgot" ? search.mode : "login";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);

  useEffect(() => {
    if (session) void navigate({ to: "/dashboard", replace: true });
  }, [session, navigate]);

  const confirmationEmail = (email: string) =>
    supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: window.location.origin },
    });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setError(null);
    setBusy(true);
    try {
      if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) setError(explain(result.error));
        else setSent({ kind: "reset", email });
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (result.error) setError(explain(result.error));
        else if (!result.data.session) setSent({ kind: "confirm", email });
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) {
          setError(explain(result.error));
          if (result.error.code === "email_not_confirmed") await confirmationEmail(email);
        }
      }
    } catch {
      setError(explain({ message: "" }));
    } finally {
      setBusy(false);
    }
  };

  const continueWith = async (provider: "google" | "lovable") => {
    setError(null);
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) setError("Sign-in didn't finish. Please try again.");
    } catch {
      setError("Sign-in didn't finish. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return <EmailSent sent={sent} resend={confirmationEmail} onBack={() => setSent(null)} />;
  }

  return (
    <AuthLayout title={COPY[mode].title}>
      {mode === "forgot" ? (
        <p className="mt-2 text-muted-foreground">We'll email you a link to set a new one.</p>
      ) : (
        <>
          <div className="mt-8 grid gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => continueWith("google")}
              className="gap-2.5 border-google-border bg-google px-3 font-google leading-5 font-medium text-google-foreground hover:bg-google hover:text-google-foreground hover:shadow-sm [&_svg]:size-4.5"
            >
              <GoogleLogo />
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => continueWith("lovable")}
              className="gap-2.5 px-3 font-medium [&_svg]:size-4.5"
            >
              <LovableMark />
              Continue with Lovable
            </Button>
          </div>
          <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or use your email
          </div>
        </>
      )}

      <form onSubmit={submit} className={mode === "forgot" ? "mt-8 grid gap-4" : "grid gap-4"}>
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        {mode === "forgot" ? null : (
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {mode === "login" ? (
                <Link
                  to="/auth"
                  search={{ mode: "forgot" }}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              ) : null}
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              {...(mode === "signup" && {
                minLength: MIN_PASSWORD,
                "aria-describedby": "password-hint",
              })}
            />
            {mode === "signup" ? (
              <p id="password-hint" className="text-sm text-muted-foreground">
                At least {MIN_PASSWORD} characters.
              </p>
            ) : null}
          </div>
        )}
        <p role="alert" className="text-sm font-medium text-destructive empty:hidden">
          {error}
        </p>
        <Button type="submit" disabled={busy}>
          {busy ? COPY[mode].busy : COPY[mode].submit}
        </Button>
      </form>

      <p className="mt-6 text-center text-muted-foreground">
        {mode === "login" ? "New to BriefReady? " : "Already have an account? "}
        <Link
          to="/auth"
          search={mode === "login" ? { mode: "signup" } : {}}
          onClick={() => setError(null)}
          className="font-semibold text-primary hover:underline"
        >
          {mode === "login" ? "Sign up" : "Log in"}
        </Link>
      </p>
    </AuthLayout>
  );
}

function EmailSent({
  sent,
  resend,
  onBack,
}: {
  sent: Sent;
  resend: (
    email: string,
  ) => Promise<{ error: { code?: string | undefined; message: string } | null }>;
  onBack: () => void;
}) {
  const [note, setNote] = useState<string | null>(null);
  return (
    <AuthLayout title="Check your email">
      <p className="mt-3 break-words text-muted-foreground">
        {sent.kind === "confirm" ? (
          <>
            We sent a link to <strong className="text-foreground">{sent.email}</strong>. Open it to
            confirm your account and log in. If you already have an account, log in instead.
          </>
        ) : (
          <>
            If <strong className="text-foreground">{sent.email}</strong> has an account, a link to
            set a new password is on its way.
          </>
        )}
      </p>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <Button asChild>
          <Link to="/auth" search={{}} onClick={onBack}>
            Back to log in
          </Link>
        </Button>
        {sent.kind === "confirm" ? (
          <Button
            variant="outline"
            onClick={async () => {
              const { error } = await resend(sent.email);
              setNote(error ? explain(error) : "We sent the link again.");
            }}
          >
            Send it again
          </Button>
        ) : null}
      </div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {note}
      </p>
    </AuthLayout>
  );
}

const GoogleLogo = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);
