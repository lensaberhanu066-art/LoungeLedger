"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "../lib/supabase/client";

type AuthScreenProps = {
  initialNotice?: string;
};

export default function AuthScreen({ initialNotice = "" }: AuthScreenProps) {
  const router = useRouter();
  const [notice, setNotice] = useState(initialNotice);
  const [isSigningIn, setIsSigningIn] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSigningIn(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    try {
      const { error } = await getSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setNotice(error.message);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to sign in right now.",
      );
    } finally {
      setIsSigningIn(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="About LoungeLedger">
        <Link className="brand auth-brand" href="/login">
          <span className="brand-mark">L</span>
          LoungeLedger
        </Link>
        <div className="auth-story-content">
          <p className="eyebrow">A BETTER WAY TO KEEP TRACK</p>
          <h1>Good records make room for good days.</h1>
          <p>
            Every student purchase, clearly accounted for. Keep your store
            organized and your community in the loop.
          </p>
          <div className="auth-quote">
            <span aria-hidden="true">“</span>
            <p>At the end of the day, everything adds up.</p>
            <small>Simple, thoughtful store management</small>
          </div>
        </div>
        <span className="auth-story-footer">MADE FOR THE PEOPLE WHO KEEP SCHOOL RUNNING</span>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <Link className="auth-mobile-brand" href="/login">
            <span className="brand-mark">L</span>
            LoungeLedger
          </Link>
          <p className="eyebrow accent">WELCOME BACK</p>
          <h2>Sign in to your account</h2>
          <p className="auth-description">Pick up right where you left off.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              Work email
              <input
                autoComplete="email"
                id="email"
                name="email"
                placeholder="you@school.edu"
                required
                type="email"
              />
            </label>
            <label>
              Password
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                placeholder="Your password"
                required
                type="password"
              />
            </label>
            <button className="auth-submit" disabled={isSigningIn} type="submit">
              {isSigningIn ? "Signing in…" : "Sign in"}
              <span aria-hidden="true">→</span>
            </button>
            {notice && (
              <p className="auth-notice" role="status">
                {notice}
              </p>
            )}
          </form>

          <p className="auth-switch">
            Need access? Contact your lounge administrator.
          </p>
        </div>
      </section>
    </main>
  );
}
