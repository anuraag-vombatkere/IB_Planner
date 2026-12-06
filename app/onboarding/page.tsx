import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubjectSelector } from "@/components/app/subject-selector";
import type { Profile } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = { title: "Choose your subjects" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: profile, error } = await supabase
    .from("profiles").select("*").eq("user_id", data.user.id).maybeSingle<Profile>();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return (
    <SubjectSelector
      userId={data.user.id}
      fullName={profile?.full_name || String(data.user.user_metadata.full_name ?? "")}
      target={profile?.target_points ?? 38}
      initial={profile?.subjects ?? []}
      editing={profile?.onboarding_complete ?? false}
    />
  );
}
