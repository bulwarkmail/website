"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import {
  SUPPORT_INTERESTS,
  SUPPORT_LIMITS,
  SUPPORT_SIZES,
  type SupportField,
} from "@/lib/support-request";

// =============================================================================
// The support request form on /organisations. It posts to
// /api/support-request, which mails the request to the project. When sending
// fails, the message names the mail address, so nobody is left without a way
// to reach us.
// =============================================================================

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; text: string; mail?: boolean };

const FULL_WIDTH = { gridColumn: "1 / -1" } as const;

const mailLink = (
  <a href={`mailto:${CONTACT_EMAIL}`} className="bw-link">
    {CONTACT_EMAIL}
  </a>
);

export function SupportForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [invalid, setInvalid] = useState<SupportField[]>([]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setState({ kind: "sending" });
    setInvalid([]);
    try {
      const res = await fetch("/api/support-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setState({ kind: "sent", email: data.email });
        return;
      }
      const answer = (await res.json().catch(() => ({}))) as { fields?: SupportField[] };
      if (res.status === 400 && answer.fields?.length) {
        setInvalid(answer.fields);
        setState({ kind: "error", text: "Check the marked fields and send again." });
      } else if (res.status === 429) {
        setState({ kind: "error", text: "Too many requests from your network just now. Try again in an hour, or write to", mail: true });
      } else {
        setState({ kind: "error", text: "The request could not be sent. Write to", mail: true });
      }
    } catch {
      setState({ kind: "error", text: "The request could not be sent. Write to", mail: true });
    }
  }

  if (state.kind === "sent") {
    return (
      <div className="bw-stack" role="status">
        <h3 className="bw-h3">Your request is on its way.</h3>
        <p className="bw-muted">We will answer at {state.email}.</p>
      </div>
    );
  }

  const choice = (name: SupportField) => ({
    id: `support-${name}`,
    name,
    className: "bw-input",
    "aria-invalid": invalid.includes(name) || undefined,
  });
  const field = (name: SupportField) => ({ ...choice(name), maxLength: SUPPORT_LIMITS[name] });

  return (
    <form className="bw-form" onSubmit={submit}>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="support-name">
          Name
        </label>
        <input {...field("name")} type="text" autoComplete="name" required />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="support-email">
          Work email
        </label>
        <input {...field("email")} type="email" autoComplete="email" required />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="support-organisation">
          Organisation
        </label>
        <input {...field("organisation")} type="text" autoComplete="organization" required />
      </div>
      <div className="bw-form-field">
        <label className="bw-label" htmlFor="support-mailboxes">
          Mailboxes
        </label>
        <select {...choice("mailboxes")} defaultValue="">
          {SUPPORT_SIZES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div className="bw-form-field" style={FULL_WIDTH}>
        <label className="bw-label" htmlFor="support-interest">
          Interested in
        </label>
        <select {...choice("interest")} defaultValue="support">
          {SUPPORT_INTERESTS.map((i) => (
            <option key={i.value} value={i.value}>
              {i.label}
            </option>
          ))}
        </select>
      </div>
      <div className="bw-form-field" style={FULL_WIDTH}>
        <label className="bw-label" htmlFor="support-message">
          What do you need?
        </label>
        <textarea {...field("message")} rows={6} required aria-describedby="support-message-help" />
        <p className="bw-help" id="support-message-help">
          For example response times, help with the rollout, or updates on a fixed schedule.
        </p>
      </div>
      {/* Only scripts fill this in; the API drops requests that carry it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="support-website">Website</label>
        <input id="support-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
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
            {state.kind === "sending" ? "Sending…" : "Send request"}
          </button>
        </div>
        <p className="bw-help">
          We use what you enter only to answer you. See the{" "}
          <NextLink href="/docs/legal/privacy" className="bw-link">
            privacy policy
          </NextLink>
          .
        </p>
      </div>
    </form>
  );
}
