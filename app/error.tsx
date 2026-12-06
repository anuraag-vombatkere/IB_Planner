"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error }: { error: Error }) {
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="max-w-md rounded-3xl border bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>Reload</Button>
      </div>
    </div>
  );
}
