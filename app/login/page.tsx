import type { Metadata } from "next";
import AuthScreen from "../auth-screen";

export const metadata: Metadata = {
  title: "Sign in | LoungeLedger",
  description: "Sign in to your LoungeLedger account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialNotice =
    error === "not-member"
      ? "Your account is not linked to a lounge yet. Ask your lounge owner to add you."
      : undefined;

  return <AuthScreen initialNotice={initialNotice} />;
}
