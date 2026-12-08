"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/utils/supabase/client";
import { isSupabaseConfigured } from "@/utils/supabase/env";

export function AuthForm({ mode, linkError }: { mode: "login" | "signup"; linkError?: boolean }) {
  const router = useRouter();
  const signup = mode === "signup";
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  /** Email of an account that exists but hasn't been confirmed yet. */
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [resent, setResent] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(
    linkError ? "That confirmation link has expired or was already used. Try logging in." : null,
  );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError(null);
    setUnconfirmed(null);
    try {
      const auth = createClient().auth;
      if (signup) {
        const { data, error } = await auth.signUp({
          email, password,
          options: {
            data: { full_name: String(form.get("name")).trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) return setError(error.message);
        if (!data.session) return setSentTo(email); // email confirmation is on
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error?.code === "email_not_confirmed") {
          setUnconfirmed(email);
          return setError("Confirm your email before logging in. Check your inbox, or send a new link.");
        }
        if (error) return setError(error.message);
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend(email: string) {
    setResent("sending");
    const { error } = await createClient().auth.resend({
      type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setResent("idle");
      return setError(error.message);
    }
    setResent("sent");
  }

  const resendButton = (email: string) => (
    <Button type="button" variant="outline" size="sm" disabled={resent !== "idle"} onClick={() => void resend(email)}>
      {resent === "sent" ? "Sent. Check your inbox" : resent === "sending" ? "Sending…" : "Resend confirmation email"}
    </Button>
  );

  if (sentTo)
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-10 text-emerald-brand" />
        <h1 className="mt-3 text-2xl font-semibold">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">We sent a confirmation link to {sentTo}. Open it to choose your subjects.</p>
        <p className="mt-4 text-xs text-muted-foreground">Nothing yet? Check your spam folder, or:</p>
        <div className="mt-2">{resendButton(sentTo)}</div>
        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        <Link href="/login" className="mt-5 inline-block text-sm font-medium text-forest underline">Back to log in</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{signup ? "Create your planner" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {signup ? "Next, you'll pick your six subjects (3 HL and 3 SL, or 4 HL and 2 SL)." : "Log in to pick up where you left off."}
        </p>
      </div>
      {!isSupabaseConfigured && (
        <p role="alert" className="rounded-2xl bg-mint p-3 text-sm text-forest">
          Supabase isn&apos;t connected yet. Copy .env.example to .env.local, add your project URL and anon key, then restart the server.
        </p>
      )}
      {signup && (
        <div className="grid gap-1.5"><Label htmlFor="name">Full name</Label><Input id="name" name="name" autoComplete="name" required /></div>
      )}
      <div className="grid gap-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" minLength={signup ? 8 : undefined} autoComplete={signup ? "new-password" : "current-password"} required />
        {signup && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {unconfirmed && <div>{resendButton(unconfirmed)}</div>}
      <Button type="submit" size="lg" disabled={busy || !isSupabaseConfigured}>
        {busy ? "One moment…" : signup ? "Sign up" : "Log in"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {signup ? "Already have an account?" : "New here?"}{" "}
        <Link href={signup ? "/login" : "/signup"} className="font-medium text-forest underline">{signup ? "Log in" : "Sign up"}</Link>
      </p>
    </form>
  );
}
