import Link from "next/link";

const FEATURES = [
  {
    title: "Family register",
    text: "Register each household once with CNIC, area, size and income. The rules decide eligibility and duplicates are refused.",
  },
  {
    title: "Honest stock",
    text: "Flour, rice, sugar, oil and daal tracked in one grid. Quantities never drop below zero, and every change is recorded.",
  },
  {
    title: "Slips that prove it",
    text: "Prepare a package, approve it, and print a slip with the slip number, masked CNIC and package contents.",
  },
  {
    title: "Monthly reports",
    text: "One month at a time: families served, stock used, and eligible households still waiting — downloadable as CSV.",
  },
  {
    title: "Three clear roles",
    text: "Volunteers register and prepare, supervisors approve and report, administrators manage users and the audit log.",
  },
  {
    title: "Audit log",
    text: "Every approval, distribution, stock change and user change is written down with who did it and when.",
  },
];

const STEPS = [
  { step: "1", text: "Register the household and check the status." },
  { step: "2", text: "Prepare the monthly package on distribution day." },
  { step: "3", text: "A supervisor approves — stock moves, slip prints." },
  { step: "4", text: "Close the month with a report." },
];

const ROLES = [
  {
    name: "Volunteer",
    text: "Registers families, adds nothing to stock, prepares packages.",
  },
  {
    name: "Supervisor",
    text: "Approves families and packages, adds stock, runs reports.",
  },
  {
    name: "Administrator",
    text: "Everything above, plus user management and the audit log.",
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing__nav">
        <div className="landing__brand">
          Ration <span>Desk</span>
        </div>
        <nav aria-label="Account">
          <Link className="landing__nav-link" href="/auth/sign-in">
            Sign in
          </Link>
          <Link className="btn btn--primary" href="/auth/sign-up">
            Get started
          </Link>
        </nav>
      </header>

      <main id="main" className="landing-main">
        <section className="landing__hero">
          <p className="landing__eyebrow">
            Karachi welfare desk &mdash; test data only
          </p>
          <h1>Monthly ration distribution, organised.</h1>
          <p className="landing__lead">
            Register families once, keep the shelf honest, hand out one
            package per household each month, and close the month with a
            clean report. Roles keep volunteers, supervisors and
            administrators each doing their own part.
          </p>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/auth/sign-up">
              Create an account
            </Link>
            <Link className="btn btn--secondary" href="/auth/sign-in">
              Sign in
            </Link>
          </div>
        </section>

        <section aria-labelledby="landing-features">
          <h2 id="landing-features">Everything the desk needs</h2>
          <ul className="landing__grid">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="landing__card">
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="landing-steps">
          <h2 id="landing-steps">How a distribution day works</h2>
          <ol className="landing__steps">
            {STEPS.map((item) => (
              <li key={item.step}>
                <span className="landing__step-number">{item.step}</span>
                <span>{item.text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="landing-roles">
          <h2 id="landing-roles">Roles with boundaries</h2>
          <ul className="landing__grid landing__grid--three">
            {ROLES.map((role) => (
              <li key={role.name} className="landing__card">
                <h3>{role.name}</h3>
                <p>{role.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing__cta">
          <h2>Ready to open the desk?</h2>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/auth/sign-up">
              Create an account
            </Link>
            <Link className="btn btn--secondary" href="/auth/sign-in">
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        Ration Desk &mdash; test data only. No real personal records are
        stored.
      </footer>
    </div>
  );
}
