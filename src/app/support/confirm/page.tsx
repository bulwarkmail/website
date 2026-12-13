import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { SignupLinkGone, SupportSignupConfirm } from "@/components/support-signup-form";
import { pendingForLink } from "@/lib/support-signup-store";

// The page behind the link in the confirmation mail. Opening it changes
// nothing: mail scanners open links too, so the sign-up counts only when the
// button is pressed.

export const metadata: Metadata = {
  title: "Confirm your sign-up",
  robots: { index: false, follow: false },
};

export default async function ConfirmSignupPage({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  const entry = await pendingForLink(t);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="bw-field bw-hero bw-hero-plain">
          <div className="bw-w">
            {entry && typeof t === "string" ? <SupportSignupConfirm id={t} email={entry.signup.email} /> : <SignupLinkGone />}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
