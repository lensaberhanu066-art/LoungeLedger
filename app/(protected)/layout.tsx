import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import SessionBar from "./session-bar";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (authError) {
    throw new Error(`Could not verify Supabase session: ${authError.message}`);
  }

  

  const { data: membership, error: membershipError } = await supabase
    .from("members")
    .select("lounge_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`Could not verify lounge membership: ${membershipError.message}`);
  }

  if (!membership) {
    redirect("/login?error=not-member");
  }

  const { data: lounge, error: loungeError } = await supabase
    .from("lounges")
    .select("name")
    .eq("id", membership.lounge_id)
    .maybeSingle();

  if (loungeError) {
    throw new Error(`Could not load lounge name: ${loungeError.message}`);
  }

  if (!lounge) {
    redirect("/login?error=not-member");
  }

  return (
    <>
      <SessionBar email={user.email ?? ""} loungeName={lounge.name} />
      {children}
    </>
  );
}
