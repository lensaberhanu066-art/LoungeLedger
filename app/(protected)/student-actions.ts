"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "../../lib/supabase/server";

export async function saveStudent(formData: FormData) {
  const nameInput = formData.get("name");
  const phoneInput = formData.get("phone");
  const idInput = formData.get("id");

  if (typeof nameInput !== "string" || !nameInput.trim()) {
    return { ok: false as const, message: "Student name is required." };
  }

  if (phoneInput !== null && typeof phoneInput !== "string") {
    return { ok: false as const, message: "Enter a valid phone number." };
  }

  if (idInput !== null && typeof idInput !== "string") {
    return { ok: false as const, message: "Could not identify this student." };
  }

  const name = nameInput.trim();
  const phone = typeof phoneInput === "string" ? phoneInput.trim() || null : null;
  const studentId = typeof idInput === "string" ? idInput.trim() : "";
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

  if (studentId) {
    const { data: student, error } = await supabase
      .from("students")
      .update({ name, phone })
      .eq("id", studentId)
      .eq("lounge_id", membership.lounge_id)
      .select("id, name, phone")
      .maybeSingle();

    if (error) {
      return { ok: false as const, message: `Could not update student: ${error.message}` };
    }

    if (!student) {
      return { ok: false as const, message: "Student not found for this lounge." };
    }

    revalidatePath("/");
    return { ok: true as const, student };
  }

  const { data: student, error } = await supabase
    .from("students")
    .insert({
      lounge_id: membership.lounge_id,
      name,
      phone,
    })
    .select("id, name, phone")
    .single();

  if (error) {
    return { ok: false as const, message: `Could not add student: ${error.message}` };
  }

  revalidatePath("/");
  return { ok: true as const, student };
}
