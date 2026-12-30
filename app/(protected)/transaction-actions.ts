"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import type { LedgerTransaction } from "../../lib/ledger-format";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getActionContext() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    throw new Error(`Could not verify Supabase session: ${authError.message}`);
  }

  if (!user) {
    return { ok: false as const, message: "Your session expired. Please sign in again." };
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
    return { ok: false as const, message: "Your account is not linked to a lounge." };
  }

  return { ok: true as const, supabase, user, loungeId: membership.lounge_id };
}

function parseAmountCents(value: unknown): number | null {
  if (typeof value !== "string") return null;

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;

  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 2147483647) {
    return null;
  }

  return cents;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function toLedgerTransaction(row: {
  id: string;
  student_id: string;
  transaction_type: "debt" | "payment";
  amount_cents: number;
  note: string;
  transaction_date: string;
  created_by: string;
  created_by_email: string | null;
  voided: boolean;
  created_at: string;
}): LedgerTransaction {
  return {
    id: row.id,
    studentId: row.student_id,
    type: row.transaction_type,
    amountCents: Number(row.amount_cents),
    note: row.note,
    date: row.transaction_date,
    createdBy: row.created_by,
    createdByEmail: row.created_by_email,
    voided: row.voided,
    createdAt: row.created_at,
  };
}

export async function recordTransaction(formData: FormData) {
  const context = await getActionContext();
  if (!context.ok) return context;

  const studentId = formData.get("student_id");
  const type = formData.get("transaction_type");
  const amountCents = parseAmountCents(formData.get("amount"));
  const noteInput = formData.get("note");
  const date = formData.get("transaction_date");

  if (typeof studentId !== "string" || !uuidPattern.test(studentId)) {
    return { ok: false as const, message: "Choose a valid student." };
  }

  if (type !== "debt" && type !== "payment") {
    return { ok: false as const, message: "Choose debt or payment." };
  }

  if (amountCents === null) {
    return {
      ok: false as const,
      message: "Enter an amount greater than zero with no more than two decimal places.",
    };
  }

  if (noteInput !== null && typeof noteInput !== "string") {
    return { ok: false as const, message: "Enter a valid note." };
  }

  if (!isValidDate(date)) {
    return { ok: false as const, message: "Choose a valid transaction date." };
  }

  const { data: student, error: studentError } = await context.supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .eq("lounge_id", context.loungeId)
    .maybeSingle();

  if (studentError) {
    return { ok: false as const, message: `Could not verify student: ${studentError.message}` };
  }

  if (!student) {
    return { ok: false as const, message: "Student not found for this lounge." };
  }

  if (type === "payment") {
    const { data: balance, error: balanceError } = await context.supabase
      .from("student_balances")
      .select("balance_cents")
      .eq("student_id", studentId)
      .eq("lounge_id", context.loungeId)
      .maybeSingle();

    if (balanceError) {
      return { ok: false as const, message: `Could not check student balance: ${balanceError.message}` };
    }

    const currentBalanceCents = Number(balance?.balance_cents ?? 0);
    if (!Number.isSafeInteger(currentBalanceCents)) {
      return { ok: false as const, message: "The current balance is too large to validate safely." };
    }

    if (amountCents > currentBalanceCents) {
      return { ok: false as const, message: "Payment cannot be larger than the current balance." };
    }
  }

  const { data: transaction, error: insertError } = await context.supabase
    .from("transactions")
    .insert({
      student_id: studentId,
      transaction_type: type,
      amount_cents: amountCents,
      note: typeof noteInput === "string" ? noteInput.trim() : "",
      transaction_date: date,
      created_by: context.user.id,
    })
    .select(
      "id, student_id, transaction_type, amount_cents, note, transaction_date, created_by, created_by_email, voided, created_at",
    )
    .single();

  if (insertError) {
    return { ok: false as const, message: `Could not record transaction: ${insertError.message}` };
  }

  revalidatePath("/");
  revalidatePath(`/students/${studentId}`);

  return { ok: true as const, transaction: toLedgerTransaction(transaction) };
}

export async function voidTransaction(transactionId: string) {
  const context = await getActionContext();
  if (!context.ok) return context;

  if (typeof transactionId !== "string" || !uuidPattern.test(transactionId)) {
    return { ok: false as const, message: "Choose a valid transaction." };
  }

  const { data: transaction, error } = await context.supabase
    .from("transactions")
    .update({ voided: true })
    .eq("id", transactionId)
    .eq("voided", false)
    .select("id, student_id")
    .maybeSingle();

  if (error) {
    return { ok: false as const, message: `Could not void transaction: ${error.message}` };
  }

  if (!transaction) {
    return { ok: false as const, message: "Transaction not found or already voided." };
  }

  revalidatePath("/");
  revalidatePath(`/students/${transaction.student_id}`);

  return { ok: true as const };
}
