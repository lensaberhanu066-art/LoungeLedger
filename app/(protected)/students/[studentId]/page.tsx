import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { getAddisToday, type LedgerTransaction } from "../../../../lib/ledger-format";
import StudentLedger from "./student-ledger";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ action?: string }>;
}) {
  const [{ studentId }, { action }] = await Promise.all([params, searchParams]);
  if (!uuidPattern.test(studentId)) notFound();
  const initialFormType =
    action === "debt" || action === "payment" ? action : null;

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

  const { data: student, error: studentError } = await supabase
    .from("students")
    .select("id, name, phone")
    .eq("id", studentId)
    .eq("lounge_id", membership.lounge_id)
    .maybeSingle();

  if (studentError) {
    throw new Error(`Could not load student: ${studentError.message}`);
  }

  if (!student) {
    notFound();
  }

  const { data: transactions, error: transactionsError } = await supabase
    .from("transactions")
    .select(
      "id, student_id, transaction_type, amount_cents, note, transaction_date, created_by, created_by_email, voided, created_at",
    )
    .eq("student_id", student.id)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  const initialTransactions: LedgerTransaction[] = (transactions ?? []).map(
    (transaction) => ({
      id: transaction.id,
      studentId: transaction.student_id,
      type: transaction.transaction_type,
      amountCents: Number(transaction.amount_cents),
      note: transaction.note,
      date: transaction.transaction_date,
      createdBy: transaction.created_by,
      createdByEmail: transaction.created_by_email,
      voided: transaction.voided,
      createdAt: transaction.created_at,
    }),
  );

  return (
    <StudentLedger
      initialDate={getAddisToday()}
      initialError={transactionsError?.message ?? null}
      initialFormType={initialFormType}
      initialTransactions={initialTransactions}
      student={student}
    />
  );
}
