"use server";

import { redirect } from "next/navigation";
import { getAuth } from "../../../lib/auth/server";

export async function signInWithEmail(
  _prevState: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (email.length === 0 || password.length === 0) {
    return { error: "Email and password are required." };
  }

  try {
    const { error } = await getAuth().signIn.email({ email, password });
    if (error) {
      return { error: error.message || "Failed to sign in. Try again." };
    }
  } catch {
    return {
      error:
        "Could not reach the sign-in service. Check your connection and try again.",
    };
  }

  redirect("/desk");
}
