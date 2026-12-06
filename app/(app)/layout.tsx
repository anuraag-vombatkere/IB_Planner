import { redirect } from "next/navigation";
import { DataProvider } from "@/components/app/data-provider";
import { Shell } from "@/components/app/shell";
import type { Profile } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles").select("*").eq("user_id", data.user.id).maybeSingle<Profile>();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  if (!profile?.onboarding_complete) redirect("/onboarding");

  return (
    <DataProvider key={data.user.id} profile={profile}>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}
