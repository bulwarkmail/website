"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import { track } from "@/lib/click-events";
import { CONTACT_EMAIL } from "@/lib/site";
import { CONFIRM_DAYS, SIGNUP_LIMITS, SIGNUP_WISHES, type SignupField } from "@/lib/support-signup";

// =============================================================================
// The sign-up form on /support. It posts to /api/support-signup, which mails
// a confirmation link; the sign-up counts once that link is confirmed. When
// sending fails, the message names the mail address, so nobody is left
// without a way to reach us.
// =============================================================================

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; text: string; mail?: boolean };

const FULL_WIDTH = { gridColumn: "1 / -1" } as const;

const mailLink = (
  <a href={`mailto:${CONTACT_EMAIL}`} className="bw-link">
    {CONTACT_EMAIL}
  </a>
);

export function SupportSignupForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [invalid, setInvalid] = useState<SignupField[]>([]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const data = {
      name: text("name"),
      email: text("email"),
      organisation: text("organisation"),
      users: text("users"),
      wishes: form.getAll("wishes").map(String),
      message: text("message"),
      website: text("website"),
    };
    setState({ kind: "sending" });
    setInvalid([]);
    try {
      const res = await fetch("/api/support-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        track({ name: "support-signup", data: { step: "sent" } });
        setState({ kind: "sent", email: data.email.trim() });
        return;
      }
      const answer = (await res.json().catch(() => ({}))) as { fields?: SignupField[] };
      if (res.status === 400 && answer.fields?.length) {
        setInvalid(answer.fields);
        setState({ kind: "error", text: "Check the marked fields and send again." });
      } else if (res.status === 429) {
        setState({ kind: "error", text: "Too many sign-ups from your network or for this address just now. Try again later, or write to", mail: true });
      } else {
        setState({ kind: "error", text: "The sign-up could not be sent. Write to", mail: true });
      }
    } catch {
      setState({ kind: "error", text: "The sign-up could not be sent. Write to", mail: true });
    }
  }

  /** A correction takes the marks and the message away; the next send checks again. */
  function edited() {
    if (invalid.length) setInvalid([]);
    if (state.kind === "error") setState({ kind: "idle" });
  }

  if (state.kind === "sent") {
    return (
      <div className="bw-stack" role="status">
        <h3 className="bw-h3">Check your inbox.</h3>
        <p className="bw-muted">
          We sent a link to {state.email}. Your sign-up counts once you open it and confirm. The link works for{" "}
          {CONFIRM_DAYS} days.
        </p>
      </div>
    );
  }

  const field = (name: SignupField) => ({
    id: `signup-${name}`,
    name,
    className: "bw-input",
    "aria-invalid": invalid.includes(name) || undefined,
  });

  return (
    <form className="bw-form" onSubmit={submit} onInput={edited}>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="signup-name">
          Name
        </label>
        <input {...field("name")} type="text" autoComplete="name" maxLength={SIGNUP_LIMITS.name} required />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="signup-email">
          Email
        </label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          placeholder="you@example.org"
          maxLength={SIGNUP_LIMITS.email}
          required
        />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="signup-organisation">
          Organisation
        </label>
        <input
          {...field("organisation")}
          type="text"
          autoComplete="organization"
          placeholder="Leave empty if it is just you"
          maxLength={SIGNUP_LIMITS.organisation}
        />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="signup-users">
          Users
        </label>
        <input
          {...field("users")}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="250"
          maxLength={12}
          required
          aria-describedby="signup-users-help"
        />
        <p className="bw-help" id="signup-users-help">
          How many people sign in to your webmail. A rough number is fine.
        </p>
      </div>
      <fieldset className="bw-checks" style={FULL_WIDTH} aria-invalid={invalid.includes("wishes") || undefined}>
        <legend className="bw-label">What would you want?</legend>
        {SIGNUP_WISHES.map((wish) => (
          <label key={wish.value} className="bw-check">
            <input type="checkbox" name="wishes" value={wish.value} />
            <span>{wish.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="bw-form-field" style={FULL_WIDTH}>
        <label className="bw-label" htmlFor="signup-message">
          What else matters to you?
        </label>
        <textarea
          {...field("message")}
          rows={5}
          maxLength={SIGNUP_LIMITS.message}
          placeholder="For example response times, contract terms, or what the planned prices would mean for you."
        />
      </div>
      {/* Only scripts fill this in; the API drops sign-ups that carry it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="signup-website">Website</label>
        <input id="signup-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="bw-stack" style={FULL_WIDTH}>
        {state.kind === "error" ? (
          <p className="bw-help bw-help-error" role="alert">
            <span>
              {state.text}
              {state.mail ? <> {mailLink}.</> : null}
            </span>
          </p>
        ) : null}
        <div>
          <button type="submit" className="bw-btn" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Sending…" : "Sign up"}
          </button>
        </div>
        <p className="bw-help">
          We send a link to confirm your address. We write to you when the plans go on sale, or about what you wrote
          here, and for nothing else. See the{" "}
          <NextLink href="/docs/legal/privacy" className="bw-link">
            privacy policy
          </NextLink>
          .
        </p>
      </div>
    </form>
  );
}

// -----------------------------------------------------------------------------
// The button on /support/confirm, the second step of the sign-up.
// -----------------------------------------------------------------------------

type ConfirmState = "idle" | "sending" | "done" | "gone" | "failed";

export function SupportSignupConfirm({ id, email }: { id: string; email: string }) {
  const [state, setState] = useState<ConfirmState>("idle");

  async function confirm() {
    setState("sending");
    try {
      const res = await fetch("/api/support-signup/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) track({ name: "support-signup", data: { step: "confirmed" } });
      setState(res.ok ? "done" : res.status === 404 ? "gone" : "failed");
    } catch {
      setState("failed");
    }
  }

  if (state === "done") {
    return (
      <div className="bw-hero-text" role="status">
        <h1 className="bw-h1">You are on the list.</h1>
        <p className="bw-lead">
          We will write to {email} when the support plans go on sale. To be taken off the list, write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    );
  }
  if (state === "gone") return <SignupLinkGone />;

  return (
    <div className="bw-hero-text">
      <h1 className="bw-h1">Confirm your sign-up.</h1>
      <p className="bw-lead">We will write to {email} when the support plans for Bulwark go on sale.</p>
      {state === "failed" ? (
        <p role="alert">
          That did not work. Try again in a moment, or write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      ) : null}
      <div className="bw-btns">
        <button type="button" className="bw-btn" onClick={confirm} disabled={state === "sending"}>
          {state === "sending" ? "Confirming…" : "Confirm"}
        </button>
      </div>
    </div>
  );
}

export function SignupLinkGone() {
  return (
    <div className="bw-hero-text">
      <h1 className="bw-h1">This link no longer works.</h1>
      <p className="bw-lead">
        It was already used, or it is older than {CONFIRM_DAYS} days. If you have confirmed before, you are on the
        list. Otherwise sign up again.
      </p>
      <div className="bw-btns">
        <NextLink href="/support#sign-up" className="bw-btn">
          Sign up again
        </NextLink>
      </div>
    </div>
  );
}
