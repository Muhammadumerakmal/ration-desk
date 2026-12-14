/**
 * Shown when the desk cannot reach Neon (auth or data service) right now.
 * A temporary outage should look like this, not like a crashed page.
 */
export default function DeskUnavailable() {
  return (
    <main id="main">
      <h1>Desk data is unreachable</h1>
      <p className="message message--error" role="alert">
        The desk could not reach its data service. This is usually temporary
        — try again in a moment.
      </p>
      <p>
        <a href="/desk">Try again</a>
        {" · "}
        <a href="/auth/sign-in">Back to sign in</a>
      </p>
    </main>
  );
}
