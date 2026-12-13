"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpWithEmail } from "./actions";

export default function SignUpPage() {
  const [state, formAction, isPending] = useActionState(signUpWithEmail, null);

  return (
    <main>
      <h1>Create your Ration Desk account</h1>
      <p>
        Everyone signs up with email and password. Supervisor and
        administrator rights come from the desk&apos;s email lists, not from
        this form. <Link href="/">Back to home</Link>
      </p>

      <form action={formAction} noValidate>
        <div className="form-grid">
          <label>
            Name
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Made Up Volunteer"
              required
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="volunteer.test@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
            />
            <span className="hint">At least 8 characters</span>
          </label>
        </div>

        {state?.error && (
          <p className="message message--error" role="alert">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          className="btn btn--primary"
          disabled={isPending}
        >
          {isPending ? "Creating account…" : "Sign up"}
        </button>
      </form>

      <p>
        Already have an account? <Link href="/auth/sign-in">Sign in</Link>
      </p>
    </main>
  );
}
