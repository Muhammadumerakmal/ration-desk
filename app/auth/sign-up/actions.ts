"use server";

import { redirect } from "next/navigation";
import { getAuth } from "../../../lib/auth/server";

export async function signUpWithEmail(
  _prevState: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (name.length === 0) {
    return { error: "Name is required." };
  }
  if (email.length === 0 || password.length === 0) {
    return { error: "Email and password are required." };
  }

  try {
    const { error } = await getAuth().signUp.email({ email, name, password });
    if (error) {
      return { error: error.message || "Failed to create the account." };
    }
  } catch {
    return {
      error:
        "Could not reach the sign-up service. Check your connection and try again.",
    };
  }

  redirect("/desk");
}
