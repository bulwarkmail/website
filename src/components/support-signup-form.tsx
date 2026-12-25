"use client";

import { useState, type FormEvent } from "react";
import SiteLink from "@/components/site-link";
import { Plus } from "@/components/icons";
import { ICON } from "@/lib/icon";
import { track } from "@/lib/click-events";
import { CONTACT_EMAIL } from "@/lib/site";
import { CONFIRM_DAYS, SIGNUP_LIMITS, SIGNUP_WISHES, type SignupField } from "@/lib/support-signup";

// =============================================================================
// The reminder on /support: one email address and one button. It posts to
// /api/support-signup, which mails a confirmation link; the sign-up counts
// once that link is confirmed. What people need is asked on the page behind
// the link, and only if they want to say it. When sending fails, the message
// names the mail address, so nobody is left without a way to reach us.
// =============================================================================

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; text: string; mail?: boolean };

const mailLink = (
  <a href={`mailto:${CONTACT_EMAIL}`} className="bw-link">
    {CONTACT_EMAIL}
  </a>
);

export function SupportSignupForm() {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/support-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: String(form.get("website") ?? "") }),
      });
      if (res.ok) {
        track({ name: "support-signup", data: { step: "sent" } });
        setState({ kind: "sent", email });
      } else if (res.status === 400) {
        setState({ kind: "error", text: "This doesn't look like an email address. Check it and send it again." });
      } else if (res.status === 429) {
        setState({ kind: "error", text: "Too many sign-ups from your network or for this address just now. Try again later, or write to", mail: true });
      } else {
        setState({ kind: "error", text: "The sign-up could not be sent. Write to", mail: true });
      }
    } catch {
      setState({ kind: "error", text: "The sign-up could not be sent. Write to", mail: true });
    }
  }

  if (state.kind === "sent") {
    return (
      <div className="bw-remind" role="status">
        <h2 className="bw-h3">Check your inbox.</h2>
        <p>
          We sent a link to {state.email}. Open it and confirm, and you are on the list. The link works for{" "}
          {CONFIRM_DAYS} days.
        </p>
      </div>
    );
  }

  return (
    <form
      className="bw-remind"
      // Sent before the script has loaded, the address must not end up in the URL.
      method="post"
      onSubmit={submit}
      onInput={() => {
        if (state.kind === "error") setState({ kind: "idle" });
      }}
    >
      <label className="bw-label" htmlFor="signup-email">
        Email address
      </label>
      <div className="bw-remind-row">
        <input
          id="signup-email"
          name="email"
          className="bw-input"
          type="email"
          autoComplete="email"
          placeholder="you@example.org"
          maxLength={SIGNUP_LIMITS.email}
          required
          aria-describedby="signup-help"
          aria-invalid={(state.kind === "error" && !state.mail) || undefined}
        />
        <button type="submit" className="bw-btn" disabled={state.kind === "sending"}>
          {state.kind === "sending" ? "Sending…" : "Remind me"}
        </button>
      </div>
      {/* Only scripts fill this in; the API drops sign-ups that carry it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="signup-website">Website</label>
        <input id="signup-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {state.kind === "error" ? (
        <p role="alert">
          {state.text}
          {state.mail ? <> {mailLink}.</> : null}
        </p>
      ) : null}
      <p className="bw-help" id="signup-help">
        We send a link to confirm your address and write when the plans go on sale, nothing else.{" "}
        <SiteLink href="/docs/legal/privacy">Privacy policy</SiteLink>
      </p>
    </form>
  );
}

// -----------------------------------------------------------------------------
// /support/confirm, the second step: one button, and the optional questions.
// -----------------------------------------------------------------------------

type ConfirmState = "idle" | "sending" | "done" | "gone" | "failed";

export function SupportSignupConfirm({ id, email }: { id: string; email: string }) {
  const [state, setState] = useState<ConfirmState>("idle");
  const [invalid, setInvalid] = useState<SignupField[]>([]);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    setInvalid([]);
    try {
      const res = await fetch("/api/support-signup/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          answers: {
            users: String(form.get("users") ?? ""),
            wishes: form.getAll("wishes").map(String),
            message: String(form.get("message") ?? ""),
          },
        }),
      });
      if (res.status === 400) {
        const answer = (await res.json().catch(() => ({}))) as { fields?: SignupField[] };
        setInvalid(answer.fields ?? []);
        if (answer.fields?.[0]) document.getElementById(`signup-${answer.fields[0]}`)?.focus();
        setState(answer.fields?.length ? "idle" : "failed");
        return;
      }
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
    <form
      className="bw-hero-text"
      method="post"
      onSubmit={confirm}
      onInput={() => {
        if (invalid.length) setInvalid([]);
      }}
    >
      <h1 className="bw-h1">Confirm your address.</h1>
      <p className="bw-lead">
        We will write to {email} when the support plans for Bulwark go on sale. The reminder is free.
      </p>
      {state === "failed" ? (
        <p role="alert">
          That did not work. Try again in a moment, or write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      ) : null}
      <div className="bw-btns">
        <button type="submit" className="bw-btn" disabled={state === "sending"}>
          {state === "sending" ? "Confirming…" : "Confirm"}
        </button>
      </div>
      <div className="bw-faq bw-remind-more">
        <details>
          <summary>
            Tell us what you need (optional)
            <Plus size={18} {...ICON} />
          </summary>
          <div className="bw-remind-fields">
            <div className="bw-form-field">
              <label className="bw-label" htmlFor="signup-users">
                How many people use your webmail?
              </label>
              <input
                id="signup-users"
                name="users"
                className="bw-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="250"
                maxLength={12}
                aria-invalid={invalid.includes("users") || undefined}
                aria-describedby={invalid.includes("users") ? "signup-users-error" : undefined}
              />
              {invalid.includes("users") ? (
                <p id="signup-users-error" role="alert">
                  Enter a whole number, or leave this empty.
                </p>
              ) : null}
            </div>
            <fieldset className="bw-checks">
              <legend className="bw-label">What would you want?</legend>
              {SIGNUP_WISHES.map((wish) => (
                <label key={wish.value} className="bw-check">
                  <input type="checkbox" name="wishes" value={wish.value} />
                  <span>{wish.label}</span>
                </label>
              ))}
            </fieldset>
            <div className="bw-form-field">
              <label className="bw-label" htmlFor="signup-message">
                Anything else?
              </label>
              <textarea
                id="signup-message"
                name="message"
                className="bw-input"
                rows={4}
                maxLength={SIGNUP_LIMITS.message}
                aria-invalid={invalid.includes("message") || undefined}
                aria-describedby={invalid.includes("message") ? "signup-message-error" : undefined}
              />
              {invalid.includes("message") ? (
                <p id="signup-message-error" role="alert">
                  This is too long. Shorten it and confirm again.
                </p>
              ) : null}
            </div>
          </div>
        </details>
      </div>
    </form>
  );
}

export function SignupLinkGone() {
  return (
    <div className="bw-hero-text">
      <h1 className="bw-h1">This link no longer works.</h1>
      <p className="bw-lead">
        It was already used, or it is older than {CONFIRM_DAYS} days. If you have confirmed before, you are on the
        list. Otherwise ask for a new link.
      </p>
      <div className="bw-btns">
        <SiteLink href="/support" className="bw-btn">
          Get a new link
        </SiteLink>
      </div>
    </div>
  );
}
