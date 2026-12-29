"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type AuthScreenProps = {
  mode: "login" | "signup";
};

export default function AuthScreen({ mode }: AuthScreenProps) {
  const isSignup = mode === "signup";
  const [notice, setNotice] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("Authentication is not connected yet. Your details have not been sent.");
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="About LoungeLedger">
        <Link className="brand auth-brand" href="/">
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
          <Link className="auth-mobile-brand" href="/">
            <span className="brand-mark">L</span>
            LoungeLedger
          </Link>
          <p className="eyebrow accent">{isSignup ? "GET STARTED" : "WELCOME BACK"}</p>
          <h2>{isSignup ? "Create your account" : "Sign in to your account"}</h2>
          <p className="auth-description">
            {isSignup
              ? "Bring your student store ledger into one clear view."
              : "Pick up right where you left off."}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <label>
                Your name
                <input
                  autoComplete="name"
                  name="name"
                  placeholder="Jordan Reed"
                  required
                />
              </label>
            )}
            <label>
              Work email
              <input
                autoComplete="email"
                name="email"
                placeholder="you@school.edu"
                required
                type="email"
              />
            </label>
            <label>
              Password
              <input
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={8}
                name="password"
                placeholder="At least 8 characters"
                required
                type="password"
              />
            </label>
            {isSignup && (
              <label className="auth-checkbox">
                <input name="updates" type="checkbox" />
                <span>Send me occasional product updates.</span>
              </label>
            )}
            <button className="auth-submit" type="submit">
              {isSignup ? "Create account" : "Sign in"}
              <span aria-hidden="true">→</span>
            </button>
            {notice && (
              <p className="auth-notice" role="status">
                {notice}
              </p>
            )}
          </form>

          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "New to LoungeLedger?"}{" "}
            <Link href={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <Link className="auth-back" href="/">← Back to dashboard</Link>
        </div>
      </section>
    </main>
  );
}
