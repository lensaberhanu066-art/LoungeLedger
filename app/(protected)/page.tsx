import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import StudentsDashboard from "./students-dashboard";

export default async function Home() {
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

  const [{ data: students, error: studentsError }, { data: balances, error: balancesError }] =
    await Promise.all([
      supabase
        .from("students")
        .select("id, name, phone")
        .eq("lounge_id", membership.lounge_id)
        .order("name", { ascending: true }),
      supabase
        .from("student_balances")
        .select("student_id, balance_cents")
        .eq("lounge_id", membership.lounge_id),
    ]);

  const balanceByStudentId = new Map(
    (balances ?? []).map((balance) => [
      balance.student_id,
      Number(balance.balance_cents),
    ]),
  );
  const missingBalance = (students ?? []).some(
    (student) => !balanceByStudentId.has(student.id),
  );
  const loadError =
    studentsError?.message ??
    balancesError?.message ??
    (missingBalance ? "Could not load a balance for every student." : null);

  return (
    <StudentsDashboard
      initialError={loadError}
      initialStudents={(students ?? []).map((student) => ({
        id: student.id,
        name: student.name,
        phone: student.phone,
        balanceCents: balanceByStudentId.get(student.id) ?? 0,
      }))}
    />
  );
}
