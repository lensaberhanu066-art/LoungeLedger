"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "../../lib/supabase/client";

type SessionBarProps = {
  email: string;
  loungeName: string;
};

export default function SessionBar({ email, loungeName }: SessionBarProps) {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setNotice("");
    setIsSigningOut(true);

    try {
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) {
        setNotice(error.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to sign out right now.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="session-bar">
      <div>
        <strong>{loungeName}</strong>
        {email && <span>{email}</span>}
      </div>
      <div className="session-actions">
        {notice && <span className="session-notice" role="status">{notice}</span>}
        <button disabled={isSigningOut} onClick={signOut} type="button">
          {isSigningOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </header>
  );
}
