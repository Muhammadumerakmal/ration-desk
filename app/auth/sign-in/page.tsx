"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInWithEmail } from "./actions";

export default function SignInPage() {
  const [state, formAction, isPending] = useActionState(signInWithEmail, null);

  return (
    <main>
      <h1>Sign in to Ration Desk</h1>
      <p>
        Volunteers, supervisors and administrators sign in here.{" "}
        <Link href="/">Back to home</Link>
      </p>

      <form action={formAction} noValidate>
        <div className="form-grid">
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
              autoComplete="current-password"
              required
            />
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
          {isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p>
        No account yet? <Link href="/auth/sign-up">Sign up</Link>
      </p>
    </main>
  );
}
