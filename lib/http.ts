/**
 * One shared answer for "the data service is unreachable right now", so every
 * route replies with the same clear 503 instead of leaking a driver error.
 * The real error stays in the server log for the operator.
 */
export function serviceUnavailable(error: unknown): Response {
  console.warn(
    "Desk data service unreachable:",
    error instanceof Error ? error.message : error,
  );
  return Response.json(
    {
      ok: false,
      error: "The desk data service is unreachable right now. Try again shortly.",
    },
    { status: 503 },
  );
}
