import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function PageLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex min-h-[40vh] items-center justify-center gap-3 text-muted-foreground"
    >
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
      {label}
    </div>
  );
}

export function PageMessage({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center text-center">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function PageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <PageMessage
      title="This page didn't load"
      action={
        <Button
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      }
    >
      Your saved projects are safe. Check your connection, then try again.
    </PageMessage>
  );
}
