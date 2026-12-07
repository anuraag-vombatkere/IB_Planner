import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubjectSelector } from "@/components/app/subject-selector";
import type { Profile } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = { title: "My profile" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  // getClaims checks the session locally; getUser would add a round trip to the auth server.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  const { data: profile, error } = await supabase
    .from("profiles").select("*").eq("user_id", claims.sub).maybeSingle<Profile>();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return (
    <SubjectSelector
      userId={claims.sub}
      fullName={profile?.full_name || String(claims.user_metadata?.full_name ?? "")}
      target={profile?.target_points ?? 38}
      initial={profile?.subjects ?? []}
      editing={profile?.onboarding_complete ?? false}
    />
  );
}
