import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-accent-foreground lg:flex">
        <Link to="/" className="self-start">
          <Brand />
        </Link>
        <p className="max-w-md text-4xl leading-tight font-bold tracking-tight text-balance">
          Know what your client asked for, and what they forgot to say.
        </p>
        <p className="max-w-sm text-sidebar-foreground">
          Every requirement is backed by the client's exact words.
        </p>
      </aside>
      <main className="flex flex-col items-center px-4 py-8 sm:justify-center">
        <Link to="/" className="mb-10 self-start sm:self-center lg:hidden">
          <Brand />
        </Link>
        <div className="w-full max-w-sm animate-rise">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
