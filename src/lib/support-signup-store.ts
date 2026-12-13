// =============================================================================
// Where the sign-ups for the support plans are kept, as files in one
// directory outside the release (SUPPORT_SIGNUP_DIR):
//
//   pending/<id>.json   a sign-up waiting for its confirmation link
//   confirmed.jsonl     one confirmed sign-up per line, the list itself
//
// The id is the secret in the confirmation link. A pending sign-up is deleted
// when it is confirmed or CONFIRM_DAYS days old, whichever comes first.
// =============================================================================

import { randomBytes } from "node:crypto";
import { appendFile, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONFIRM_DAYS, type Signup } from "./support-signup.ts";

const DAY = 24 * 60 * 60 * 1000;
const ID = /^[A-Za-z0-9_-]{32}$/;

export type Pending = { created: number; signup: Signup };

export function signupDir(env: Record<string, string | undefined> = process.env): string | null {
  return env.SUPPORT_SIGNUP_DIR?.trim() || null;
}

const pendingDir = (dir: string) => path.join(dir, "pending");
const pendingFile = (dir: string, id: string) => path.join(pendingDir(dir), `${id}.json`);

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === "ENOENT";
}

/** Stores a sign-up until it is confirmed and returns the id for its link. */
export async function addPending(dir: string, signup: Signup, now: number): Promise<string> {
  await mkdir(pendingDir(dir), { recursive: true, mode: 0o700 });
  await prunePending(dir, now);
  const id = randomBytes(24).toString("base64url");
  const entry: Pending = { created: now, signup };
  await writeFile(pendingFile(dir, id), JSON.stringify(entry), { mode: 0o600, flag: "wx" });
  return id;
}

/** The sign-up behind a link, or null when the link is unknown, used or too old. */
export async function getPending(dir: string, id: unknown, now: number): Promise<Pending | null> {
  if (typeof id !== "string" || !ID.test(id)) return null;
  let entry: Pending;
  try {
    entry = JSON.parse(await readFile(pendingFile(dir, id), "utf8")) as Pending;
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
  if (now - entry.created > CONFIRM_DAYS * DAY) {
    await rm(pendingFile(dir, id), { force: true });
    return null;
  }
  return entry;
}

/** Takes a pending sign-up back, when its confirmation mail could not be sent. */
export async function removePending(dir: string, id: string): Promise<void> {
  if (ID.test(id)) await rm(pendingFile(dir, id), { force: true });
}

/** The sign-up behind a link as of now, for the page the link opens. */
export async function pendingForLink(id: unknown): Promise<Pending | null> {
  const dir = signupDir();
  return dir ? getPending(dir, id, Date.now()) : null;
}

/** Puts a confirmed sign-up on the list and ends its link. */
export async function confirmPending(dir: string, id: string, entry: Pending, now: number): Promise<void> {
  const row = { confirmed: new Date(now).toISOString(), signedUp: new Date(entry.created).toISOString(), ...entry.signup };
  await appendFile(path.join(dir, "confirmed.jsonl"), JSON.stringify(row) + "\n", { mode: 0o600 });
  await rm(pendingFile(dir, id), { force: true });
}

/** Deletes pending sign-ups nobody confirmed in time. */
export async function prunePending(dir: string, now: number): Promise<void> {
  let names: string[];
  try {
    names = await readdir(pendingDir(dir));
  } catch (error) {
    if (missing(error)) return;
    throw error;
  }
  await Promise.all(
    names.map(async (name) => {
      const file = path.join(pendingDir(dir), name);
      try {
        if (now - (await stat(file)).mtimeMs > CONFIRM_DAYS * DAY) await rm(file, { force: true });
      } catch (error) {
        if (!missing(error)) throw error;
      }
    }),
  );
}
