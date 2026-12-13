// =============================================================================
// Mail the site sends itself: the confirmation link of the support sign-up
// and the sign-up that reaches the project. It goes out over JMAP from a
// mailbox set in the environment:
//
//   SUPPORT_FORM_JMAP_URL       the mail server, e.g. https://mail.example.com
//   SUPPORT_FORM_JMAP_USER      the sending account's sign-in name
//   SUPPORT_FORM_JMAP_PASSWORD  its password or app password
//   SUPPORT_FORM_FROM           the address to send as, when it is not the
//                               sign-in name; the account needs an identity
//                               for it
//
// Without the first three nothing can be sent, and the sign-up form shows the
// mail address instead.
// =============================================================================

export type MailConfig = { url: string; user: string; password: string; from: string };

export type Address = { name?: string; email: string };

export type SiteMail = {
  to: Address;
  replyTo?: Address;
  subject: string;
  text: string;
  html?: string;
  /**
   * Whether a copy stays in the sending account's Sent folder. A mail that
   * only carries a link is deleted once it is handed over.
   */
  keepCopy: boolean;
};

export function mailConfig(env: Record<string, string | undefined> = process.env): MailConfig | null {
  const url = env.SUPPORT_FORM_JMAP_URL?.trim();
  const user = env.SUPPORT_FORM_JMAP_USER?.trim();
  const password = env.SUPPORT_FORM_JMAP_PASSWORD;
  if (!url || !user || !password) return null;
  return { url, user, password, from: env.SUPPORT_FORM_FROM?.trim() || user };
}

type JmapResponse = { methodResponses?: [string, Record<string, unknown>, string][] };

const JMAP_USING = [
  "urn:ietf:params:jmap:core",
  "urn:ietf:params:jmap:mail",
  "urn:ietf:params:jmap:submission",
];

const SENDER_NAME = "Bulwark";

/** Sends one mail. Throws when the server refuses any step. */
export async function sendSiteMail(config: MailConfig, mail: SiteMail, fetchImpl: typeof fetch = fetch): Promise<void> {
  const headers = {
    Authorization: `Basic ${Buffer.from(`${config.user}:${config.password}`).toString("base64")}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const call = async (apiUrl: string, methodCalls: unknown[]): Promise<JmapResponse> => {
    const res = await fetchImpl(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ using: JMAP_USING, methodCalls }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`JMAP request failed with ${res.status}`);
    return (await res.json()) as JmapResponse;
  };

  const sessionRes = await fetchImpl(new URL("/.well-known/jmap", config.url), {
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
  // A kept copy goes to Sent; an account without that folder keeps it in Drafts.
  const mailbox = mailboxes.find((m) => m.role === "sent") ?? mailboxes.find((m) => m.role === "drafts");
  // Never another identity than the one asked for: a mail from the wrong address is worse than none.
  const identity = identities.find((i) => i.email.toLowerCase() === config.from.toLowerCase());
  if (!identity) throw new Error(`The sending account has no identity for ${config.from}`);
  if (!mailbox) throw new Error("The sending account has no Sent or Drafts folder");

  const bodyValues: Record<string, { value: string }> = { t: { value: mail.text } };
  if (mail.html) bodyValues.h = { value: mail.html };

  const sent = await call(apiUrl, [
    [
      "Email/set",
      {
        accountId,
        create: {
          e: {
            mailboxIds: { [mailbox.id]: true },
            keywords: { $seen: true },
            from: [{ name: SENDER_NAME, email: identity.email }],
            to: [mail.to],
            ...(mail.replyTo ? { replyTo: [mail.replyTo] } : {}),
            subject: mail.subject,
            bodyValues,
            textBody: [{ partId: "t", type: "text/plain" }],
            ...(mail.html ? { htmlBody: [{ partId: "h", type: "text/html" }] } : {}),
          },
        },
      },
      "e",
    ],
    [
      "EmailSubmission/set",
      {
        accountId,
        create: { s: { identityId: identity.id, emailId: "#e" } },
        ...(mail.keepCopy ? {} : { onSuccessDestroyEmail: ["#s"] }),
      },
      "s",
    ],
  ]);
  const created = (name: string, id: string) =>
    Boolean((sent.methodResponses?.find((r) => r[0] === name)?.[1].created as Record<string, unknown> | undefined)?.[id]);
  if (!created("Email/set", "e") || !created("EmailSubmission/set", "s")) {
    throw new Error(`The mail server refused the message: ${JSON.stringify(sent.methodResponses).slice(0, 500)}`);
  }
}
