import type { Metadata } from "next";
import AuthScreen from "../auth-screen";

export const metadata: Metadata = {
  title: "Create an account | LoungeLedger",
  description: "Create your LoungeLedger account.",
};

export default function SignupPage() {
  return <AuthScreen mode="signup" />;
}
