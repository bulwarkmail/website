"use client";

import { useEffect, useRef, useState } from "react";
import SiteLink from "@/components/site-link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Info } from "@/components/icons";
import { BulwarkMark } from "@/components/bulwark-mark";
import {
  NONE,
  QUESTIONS,
  evaluate,
  type Answers,
  type Link,
  type Question,
  type Reason,
  type Verdict,
} from "@/lib/edition-quiz";
import { track } from "@/lib/click-events";
import { ICON } from "@/lib/icon";

// =============================================================================
// "Which Bulwark fits you?" - one question per screen, answered with large
// tiles, then a result on the field. The questions and the scoring live in
// @/lib/edition-quiz.
// =============================================================================

export function EditionQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const advance = useRef<number | undefined>(undefined);

  const questions = QUESTIONS;
  const shownTotal = QUESTIONS.length;
  const done = step >= questions.length;
  const verdict = done ? evaluate(answers) : null;
  const result = verdict?.kind;

  // Count each result once, also when the reader goes back and returns to it.
  const counted = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!result || counted.current === result) return;
    counted.current = result;
    track({ name: "finish-quiz", data: { result } });
  }, [result]);

  // Focus the new heading after a step change, so keyboard and screen-reader
  // users land on what just appeared, and keep the top of the quiz in view.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    const top = root.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) root.current?.scrollIntoView({ block: "start" });
  }, [step]);

  useEffect(() => () => window.clearTimeout(advance.current), []);

  const go = (next: number) => {
    window.clearTimeout(advance.current);
    moved.current = true;
    setStep(Math.max(0, next));
  };

  const choose = (q: Question, id: string) => {
    const selected = answers[q.id] ?? [];
    if (!q.multi) {
      setAnswers((a) => ({ ...a, [q.id]: [id] }));
      // A short beat so the pick is seen before the next question appears.
      window.clearTimeout(advance.current);
      advance.current = window.setTimeout(() => go(step + 1), 220);
      return;
    }
    let next: string[];
    if (id === NONE) next = selected.includes(NONE) ? [] : [NONE];
    else {
      const rest = selected.filter((s) => s !== NONE);
      next = rest.includes(id) ? rest.filter((s) => s !== id) : [...rest, id];
    }
    setAnswers((a) => ({ ...a, [q.id]: next }));
  };

  if (verdict) {
    return (
      <Result
        rootRef={root}
        verdict={verdict}
        headingRef={heading}
        onBack={() => go(questions.length - 1)}
        onRestart={() => {
          setAnswers({});
          go(0);
        }}
      />
    );
  }

  const q = questions[step];
  const selected = answers[q.id] ?? [];
  const choices = q.choices.filter((c) => !c.showIf || c.showIf(answers));
  // Rows of three, or of two when that leaves no gap (four choices).
  const narrow = choices.filter((c) => !c.wide).length;
  const cols = narrow % 3 !== 0 && narrow % 2 === 0 ? 2 : 3;

  return (
    <div className="bw-quiz" ref={root}>
      <div className="bw-quiz-top">
        <button type="button" className="bw-quiz-back" onClick={() => go(step - 1)} disabled={step === 0}>
          <ArrowLeft size={16} {...ICON} /> Back
        </button>
        <span className="bw-quiz-count">
          {step + 1} / {shownTotal}
        </span>
        <button type="button" className="bw-quiz-back" onClick={() => go(step + 1)}>
          Skip
        </button>
      </div>
      <div
        className="bw-quiz-bar"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={shownTotal}
        aria-valuenow={step}
      >
        <i style={{ width: `${(step / shownTotal) * 100}%` }} />
      </div>

      <div key={q.id} className="bw-quiz-step">
        <h2 ref={heading} tabIndex={-1} className="bw-h2" id={`q-${q.id}`}>
          {q.title}
        </h2>
        {q.help ? <p className="bw-quiz-help">{q.help}</p> : null}

        <div className="bw-quiz-tiles" data-cols={cols} role="group" aria-labelledby={`q-${q.id}`}>
          {choices.map((c) => {
            const on = selected.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={c.wide ? "bw-quiz-tile bw-quiz-tile-wide" : "bw-quiz-tile"}
                aria-pressed={on}
                data-on={on ? "true" : undefined}
                onClick={() => choose(q, c.id)}
              >
                <span className="bw-quiz-tick" aria-hidden="true">
                  {on ? <Check size={16} {...ICON} strokeWidth={2.5} /> : null}
                </span>
                <span className="bw-quiz-tile-label">{c.label}</span>
                {c.hint ? <span className="bw-quiz-tile-hint">{c.hint}</span> : null}
              </button>
            );
          })}
        </div>

        {q.multi ? (
          <div className="bw-quiz-next">
            <button type="button" className="bw-btn" onClick={() => go(step + 1)} disabled={selected.length === 0}>
              Continue <ArrowRight size={16} {...ICON} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------

const BADGE = (r: Reason) =>
  r.badge ??
  (r.must
    ? r.toward === "full"
      ? "Needs Bulwark"
      : "Rules out Bulwark"
    : `Points to ${r.toward === "full" ? "Bulwark" : "Lite"}`);

const LITE_LEAVES_OUT =
  "Lite leaves out add-ons, the admin page, settings sync, Office editing and notifications, and it only offers single sign-on when Stalwart serves it.";

function ResultLink({ link, className }: { link: Link; className: string }) {
  if (/^https?:\/\//.test(link.href)) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
        {link.label} <ArrowUpRight size={16} {...ICON} />
      </a>
    );
  }
  return (
    <SiteLink href={link.href} className={className}>
      {link.label} <ArrowRight size={16} {...ICON} />
    </SiteLink>
  );
}

type ResultProps = {
  rootRef: React.RefObject<HTMLDivElement | null>;
  verdict: Verdict;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onRestart: () => void;
};

function Result({ rootRef, verdict, headingRef, onBack, onRestart }: ResultProps) {
  const { kind, pick, lead, title, pitch, primary, secondary, reasons, options, caveats, audience } = verdict;
  // A result that isn't Bulwark or Lite sits on a neutral panel, not on the
  // raspberry field.
  const neutral = pick === null;

  return (
    <div className="bw-quiz bw-quiz-done" ref={rootRef}>
      <section
        className={neutral ? "bw-quiz-result bw-field bw-quiz-result-neutral" : "bw-quiz-result bw-field"}
        aria-labelledby="quiz-result"
      >
        <div className="bw-quiz-result-main">
          {kind !== "classic" ? <BulwarkMark size={72} color="currentColor" /> : null}
          <h2 ref={headingRef} tabIndex={-1} id="quiz-result" className="bw-quiz-name">
            {title}
          </h2>
          <p className="bw-quiz-pitch">
            {lead ? `${lead} ` : ""}
            {pitch}
          </p>
          {primary ? (
            <div className="bw-btns">
              <ResultLink link={primary} className="bw-btn" />
              {secondary ? (
                <ResultLink link={secondary} className="bw-btn bw-btn-ghost" />
              ) : null}
            </div>
          ) : null}
          {audience ? <ResultLink link={audience} className="bw-tlink" /> : null}
        </div>

        {reasons.length > 0 ? (
          <div className="bw-quiz-why">
            <h3 className="bw-h3">Because you said</h3>
            <ul>
              {reasons.map((r) => (
                <li key={r.tag}>
                  <span>{r.tag}</span>
                  <span className="bw-quiz-badge" data-hard={r.must ? "true" : undefined}>
                    {BADGE(r)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {options.length > 0 ? (
        <div className="bw-quiz-fork">
          {options.map((o) => (
            <div key={o.title}>
              <h3 className="bw-h3">{o.title}</h3>
              <p>{o.text}</p>
              <ResultLink link={o.link} className="bw-tlink" />
            </div>
          ))}
        </div>
      ) : null}

      {caveats.map((c) => (
        <p key={c.text} className="bw-note bw-quiz-note">
          <Info size={16} {...ICON} />
          <span>
            {c.text}{" "}
            {c.link ? (
              /^https?:\/\//.test(c.link.href) ? (
                <a href={c.link.href} target="_blank" rel="noopener noreferrer" className="bw-link">
                  {c.link.label}
                </a>
              ) : (
                <SiteLink href={c.link.href} className="bw-link">
                  {c.link.label}
                </SiteLink>
              )
            ) : null}
          </span>
        </p>
      ))}

      <p className="bw-quiz-fine">
        {kind === "lite" ? `${LITE_LEAVES_OUT} ` : ""}
        {kind === "lite" || kind === "full"
          ? "Your mail stays on your mail server either way, so switching later is easy."
          : null}
      </p>

      <div className="bw-quiz-again">
        <button type="button" className="bw-tlink" onClick={onBack}>
          <ArrowLeft size={16} {...ICON} /> Change answers
        </button>
        <button type="button" className="bw-tlink" onClick={onRestart}>
          Start over
        </button>
        <SiteLink href="/docs/getting-started/editions" className="bw-tlink">
          Compare the two versions
        </SiteLink>
      </div>
    </div>
  );
}
