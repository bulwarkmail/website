// =============================================================================
// The support request form on /organisations. The fields and their limits are
// shared by the form and the API route; the route mails a valid request to
// the project over JMAP, from a mailbox set in the environment:
//
//   SUPPORT_FORM_JMAP_URL       the mail server, e.g. https://mail.example.com
//   SUPPORT_FORM_JMAP_USER      the sending account's sign-in name
//   SUPPORT_FORM_JMAP_PASSWORD  its password or app password
//   SUPPORT_FORM_TO             who gets the request (default dev@bulwarkmail.org)
//
// Without the first three the route answers 503 and the form shows the mail
// address instead.
// =============================================================================

import { CONTACT_EMAIL } from "@/lib/site";

export const SUPPORT_INTERESTS = [
  { value: "support", label: "Support contract" },
  { value: "enterprise", label: "Enterprise support contract" },
  { value: "unsure", label: "Not sure yet" },
] as const;

export const SUPPORT_SIZES = [
  { value: "", label: "Prefer not to say" },
  { value: "1-50", label: "Up to 50" },
  { value: "51-250", label: "51 to 250" },
  { value: "251-1000", label: "251 to 1,000" },
  { value: "1001-5000", label: "1,001 to 5,000" },
  { value: "5001-25000", label: "5,001 to 25,000" },
  { value: "25001-100000", label: "25,001 to 100,000" },
  { value: "100001-1000000", label: "100,001 to 1,000,000" },
  { value: "1000000+", label: "More than 1,000,000" },
] as const;

export type SupportField = "name" | "email" | "organisation" | "interest" | "mailboxes" | "message";

export type SupportRequest = Record<SupportField, string>;

export const SUPPORT_LIMITS: Record<SupportField, number> = {
  name: 120,
  email: 254,
  organisation: 160,
  interest: 20,
  mailboxes: 20,
  message: 5000,
};

/** One line of text: control characters and line breaks become spaces. */
function line(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim() : "";
}

/**
 * Cleans what the form sent. Returns the request, or the fields that are
 * missing, too long or not one of the offered choices.
 */
export function parseSupportRequest(
  input: unknown,
): { ok: true; request: SupportRequest } | { ok: false; fields: SupportField[] } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const request: SupportRequest = {
    name: line(raw.name),
    email: line(raw.email),
    organisation: line(raw.organisation),
    interest: line(raw.interest),
    mailboxes: line(raw.mailboxes),
    message: typeof raw.message === "string" ? raw.message.replace(/\r\n?/g, "\n").trim() : "",
  };

  const bad = new Set<SupportField>();
  for (const field of ["name", "email", "organisation", "interest", "message"] as const) {
    if (!request[field]) bad.add(field);
  }
  for (const field of Object.keys(SUPPORT_LIMITS) as SupportField[]) {
    if (request[field].length > SUPPORT_LIMITS[field]) bad.add(field);
  }
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(request.email)) bad.add("email");
  if (!SUPPORT_INTERESTS.some((i) => i.value === request.interest)) bad.add("interest");
  if (!SUPPORT_SIZES.some((s) => s.value === request.mailboxes)) bad.add("mailboxes");

  return bad.size ? { ok: false, fields: [...bad] } : { ok: true, request };
}

export type SupportMailConfig = { url: string; user: string; password: string; to: string };

export function supportMailConfig(env: NodeJS.ProcessEnv = process.env): SupportMailConfig | null {
  const url = env.SUPPORT_FORM_JMAP_URL?.trim();
  const user = env.SUPPORT_FORM_JMAP_USER?.trim();
  const password = env.SUPPORT_FORM_JMAP_PASSWORD;
  if (!url || !user || !password) return null;
  return { url, user, password, to: env.SUPPORT_FORM_TO?.trim() || CONTACT_EMAIL };
}

export function supportMailText(request: SupportRequest): { subject: string; body: string } {
  const interest = SUPPORT_INTERESTS.find((i) => i.value === request.interest)?.label ?? request.interest;
  const size = SUPPORT_SIZES.find((s) => s.value === request.mailboxes && s.value)?.label ?? "not given";
  return {
    subject: `Support request: ${request.organisation}`,
    body: [
      `Name: ${request.name}`,
      `Email: ${request.email}`,
      `Organisation: ${request.organisation}`,
      `Interested in: ${interest}`,
      `Mailboxes: ${size}`,
      "",
      request.message,
      "",
      "-- ",
      "Sent from the support form on bulwarkmail.org/organisations.",
    ].join("\n"),
  };
}

type JmapResponse = { methodResponses?: [string, Record<string, unknown>, string][] };

const JMAP_USING = [
  "urn:ietf:params:jmap:core",
  "urn:ietf:params:jmap:mail",
  "urn:ietf:params:jmap:submission",
];

/** Sends the request as a mail with the sender's address in Reply-To. Throws when the server refuses any step. */
export async function sendSupportRequest(config: SupportMailConfig, request: SupportRequest): Promise<void> {
  const headers = {
    Authorization: `Basic ${Buffer.from(`${config.user}:${config.password}`).toString("base64")}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const call = async (apiUrl: string, methodCalls: unknown[]): Promise<JmapResponse> => {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ using: JMAP_USING, methodCalls }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`JMAP request failed with ${res.status}`);
    return (await res.json()) as JmapResponse;
  };

  const sessionRes = await fetch(new URL("/.well-known/jmap", config.url), {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (!sessionRes.ok) throw new Error(`JMAP session failed with ${sessionRes.status}`);
  const session = (await sessionRes.json()) as { apiUrl?: string; primaryAccounts?: Record<string, string> };
  const accountId = session.primaryAccounts?.["urn:ietf:params:jmap:mail"];
  if (!session.apiUrl || !accountId) throw new Error("JMAP session has no mail account");
  const apiUrl = new URL(session.apiUrl, config.url).toString();

  const lookup = await call(apiUrl, [
    ["Mailbox/get", { accountId, properties: ["role"] }, "m"],
    ["Identity/get", { accountId, properties: ["email"] }, "i"],
  ]);
  const mailboxes = (lookup.methodResponses?.find((r) => r[0] === "Mailbox/get")?.[1].list ?? []) as {
    id: string;
    role: string | null;
  }[];
  const identities = (lookup.methodResponses?.find((r) => r[0] === "Identity/get")?.[1].list ?? []) as {
    id: string;
    email: string;
  }[];
  // The copy stays in Sent as a record; an account without one keeps it in Drafts.
  const mailbox = mailboxes.find((m) => m.role === "sent") ?? mailboxes.find((m) => m.role === "drafts");
  const identity = identities.find((i) => i.email.toLowerCase() === config.user.toLowerCase()) ?? identities[0];
  if (!mailbox || !identity) throw new Error("The sending account has no Sent folder or no identity");

  const { subject, body } = supportMailText(request);
  const sent = await call(apiUrl, [
    [
      "Email/set",
      {
        accountId,
        create: {
          e: {
            mailboxIds: { [mailbox.id]: true },
            keywords: { $seen: true },
            from: [{ name: "Bulwark website", email: identity.email }],
            to: [{ email: config.to }],
            replyTo: [{ name: request.name, email: request.email }],
            subject,
            bodyValues: { b: { value: body } },
            textBody: [{ partId: "b", type: "text/plain" }],
          },
        },
      },
      "e",
    ],
    ["EmailSubmission/set", { accountId, create: { s: { identityId: identity.id, emailId: "#e" } } }, "s"],
  ]);
  const created = (name: string, id: string) =>
    Boolean((sent.methodResponses?.find((r) => r[0] === name)?.[1].created as Record<string, unknown> | undefined)?.[id]);
  if (!created("Email/set", "e") || !created("EmailSubmission/set", "s")) {
    throw new Error(`The mail server refused the message: ${JSON.stringify(sent.methodResponses).slice(0, 500)}`);
  }
}
