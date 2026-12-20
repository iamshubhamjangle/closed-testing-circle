import { ArrowDown, ArrowRight, Check, Code2, HeartHandshake, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CohortRing } from "@/components/cohort-ring";
import { GitHubMark, REPO_URL } from "@/components/github-mark";
import { SignInOrDashboard } from "@/components/auth-cta";
import { POSTS } from "@/content/blog";

export const metadata: Metadata = {
  title: { absolute: "Closed Testing Circle: free testers for your Google Play closed test" },
  description:
    "A free, open-source community where Android developers test each other's apps to meet Google Play's closed-testing requirement: 12 testers opted in for 14 days.",
  alternates: { canonical: "/" },
};

const STEPS = [
  { when: "Day 0", title: "Join a cohort", text: "Register your app, then get placed in a cohort of 16. Only one of your apps is in a cohort at a time." },
  { when: "Day 1", title: "Opt in", text: "Use each developer's official Google Play testing link, and install their app on your device." },
  { when: "Days 1–15", title: "Test and check in", text: "Use each app for real. Check in on the days you tested, and send feedback that helps." },
  { when: "Day 15", title: "Wrap up", text: "Finish your commitment, earn points, and get a shareable testing report for your app." },
];

const FAQ = [
  { q: "Does it cost anything?", a: "No. Membership is free, with no paid tiers. The project is open source, and anyone can contribute to it." },
  { q: "Do I need an app to join?", a: "No. You can join as a tester only and help fill cohorts. If you have an app, it joins the cohort too and gets up to 15 testers." },
  { q: "Will this get me Google Play production access?", a: "We can't promise that. Approval is Google's decision. Our testing report is a supporting record, not official verification of opt-in status." },
  { q: "What if someone drops out?", a: "A replacement tester can be found, and is clearly marked as having their own new opt-in period. A late replacement can't inherit the time of the person they replaced." },
  { q: "Who can see my email?", a: "Nobody publicly. It is shared with an app developer only if you consent, so they can add you to their closed test." },
  { q: "Why a cohort of 16?", a: "Sixteen members means each app gets up to 15 testers, comfortably above the 12 Google asks for, so a few dropouts don't sink you." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", name: "Closed Testing Circle", url: process.env.NEXT_PUBLIC_APP_URL },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const HERO_POINTS = ["No fees, ever", "Real people on real phones", "Your email stays private"];

const WONT = [
  ["No fake installs.", "Opt-ins, check-ins and feedback come from people actually using the apps."],
  ["No required praise.", "Positive feedback is never asked for. A clear bug report is worth more."],
  ["No private data on display.", "Public reports never show tester emails or personal details."],
  ["No false certainty.", "We can't confirm Google's opt-in status, so we never claim to."],
] as const;

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.05fr_0.95fr] md:gap-12 md:pb-24 md:pt-16">
        <div className="space-y-6">
          <ul className="flex flex-wrap gap-2" aria-label="About the project">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-signal px-3 py-1 text-sm font-semibold text-signal-foreground">
              <HeartHandshake className="size-4" aria-hidden /> Free forever
            </li>
            <li>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <GitHubMark /> Open source on GitHub
              </a>
            </li>
          </ul>
          <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.5rem)] font-extrabold leading-[0.98] text-balance">
            Find the 12 testers your Google Play closed test needs
          </h1>
          <p className="max-w-[54ch] text-lg text-muted-foreground">
            Closed Testing Circle is a community where Android developers test each other&apos;s apps. Join a
            group of 16, test the other 15 apps, and get up to 15 real testers opted in to yours for the
            14 days Google asks for before you can apply for production access.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <SignInOrDashboard className="w-full sm:w-fit" />
            <a href="#how" className="inline-flex items-center justify-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              See how it works <ArrowDown className="size-4" aria-hidden />
            </a>
          </div>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
            {HERO_POINTS.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-success-foreground" strokeWidth={2.5} aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] bg-panel p-4 text-panel-foreground shadow-[0_30px_60px_-30px_color-mix(in_oklab,var(--panel)_70%,transparent)] sm:p-6">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <CohortRing className="relative mx-auto w-full max-w-[25rem]" />
          <p className="relative mt-1 text-center text-sm text-panel-foreground/80">
            Every member tests the other fifteen apps in the cohort.
          </p>
        </div>
      </section>

      {/* Why */}
      <section className="border-y bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-14 md:grid-cols-2 md:gap-12 md:py-20">
          <div className="space-y-6">
            <h2 className="font-display text-3xl font-bold leading-[1.05] text-balance md:text-[2.75rem]">
              The rule is simple. Finding 12 people to follow it is not.
            </h2>
            <dl className="grid max-w-md grid-cols-2 gap-3">
              <div className="flex flex-col rounded-2xl bg-accent p-4">
                <dt className="text-sm font-medium text-accent-foreground">testers opted in</dt>
                <dd className="order-first font-display text-5xl font-extrabold text-accent-foreground">12</dd>
              </div>
              <div className="flex flex-col rounded-2xl bg-signal p-4 text-signal-foreground">
                <dt className="text-sm font-medium">days in a row</dt>
                <dd className="order-first font-display text-5xl font-extrabold">14</dd>
              </div>
            </dl>
          </div>
          <div className="space-y-4 text-muted-foreground md:pt-2 md:text-lg">
            <p>
              For personal developer accounts, closed testing is a gate before production. Most solo developers
              don&apos;t have a dozen friends with Android phones and the patience to stay opted in.
            </p>
            <p>
              In a circle, everyone needs testers, so everyone shows up. You test fifteen apps; fifteen people test yours.
            </p>
            <Link href="/blog/google-play-closed-testing-requirement" className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
              Read the requirement explained <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* How */}
      <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-16 md:py-24">
        <h2 className="mb-10 max-w-xl font-display text-3xl font-bold text-balance md:text-[2.75rem]">
          One cycle, start to finish
        </h2>
        <ol className="relative grid gap-4 md:grid-cols-4 md:gap-5">
          <span aria-hidden className="absolute left-0 right-0 top-[1.15rem] hidden h-0.5 bg-[linear-gradient(90deg,var(--primary),var(--primary)_70%,var(--signal))] md:block" />
          {STEPS.map((s, i) => {
            const last = i === STEPS.length - 1;
            return (
              <li key={s.when} className="relative flex gap-4 md:block">
                <span
                  className={
                    last
                      ? "relative z-[1] inline-flex h-9 w-[5.75rem] shrink-0 items-center justify-center rounded-full md:w-auto md:justify-start bg-signal px-3.5 text-sm font-semibold text-signal-foreground"
                      : "relative z-[1] inline-flex h-9 w-[5.75rem] shrink-0 items-center justify-center rounded-full md:w-auto md:justify-start bg-primary px-3.5 text-sm font-semibold text-primary-foreground ring-4 ring-background"
                  }
                >
                  {s.when}
                </span>
                <div className="md:mt-5">
                  <h3 className="font-display text-xl font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground md:text-[0.95rem]">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Principles */}
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-16 md:grid-cols-[1fr_1.6fr] md:pb-24">
        <h2 className="font-display text-3xl font-bold text-balance md:text-[2.75rem]">
          What we won&apos;t do
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {WONT.map(([t, d]) => (
            <li key={t} className="flex gap-3 rounded-2xl border bg-card p-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive">
                <X className="size-4" strokeWidth={2.5} aria-hidden />
              </span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Blog teaser */}
      <section className="border-t bg-card">
        <div className="mx-auto w-full max-w-6xl px-5 py-14 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-bold md:text-[2.75rem]">From the blog</h2>
            <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              All posts <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {POSTS.slice(0, 3).map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/blog/${p.slug}`}
                  className="group flex h-full flex-col justify-between gap-6 rounded-2xl border bg-background p-5 transition-colors hover:border-primary/40"
                >
                  <span className="font-display text-xl font-semibold leading-snug group-hover:text-primary">{p.title}</span>
                  <span className="text-sm text-muted-foreground">{p.minutes} min read</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Free and open source */}
      <section className="mx-auto w-full max-w-6xl px-5 pt-16 md:pt-24">
        <div className="grid gap-6 rounded-[1.75rem] border bg-card p-6 md:grid-cols-[1fr_1.6fr] md:items-center md:p-10">
          <div className="space-y-5">
            <h2 className="font-display text-3xl font-bold text-balance md:text-[2.5rem] md:leading-[1.05]">
              Free for every member, open to every contributor
            </h2>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-inverse px-4 text-sm font-semibold text-inverse-foreground transition-opacity hover:opacity-90"
            >
              <GitHubMark /> View on GitHub
              <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-signal text-signal-foreground">
                <HeartHandshake className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">No fees</p>
                <p className="text-sm text-muted-foreground">Joining, testing and getting testers costs nothing, and there are no paid tiers.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Code2 className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">Open source</p>
                <p className="text-sm text-muted-foreground">The code is public. Anyone can suggest a fix or a feature through a pull request.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 md:grid-cols-[1fr_1.6fr] md:py-24">
        <h2 className="font-display text-3xl font-bold text-balance md:text-[2.75rem]">Questions</h2>
        <div className="divide-y overflow-hidden rounded-2xl border bg-card">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4 open:bg-accent/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-lg leading-none text-primary transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-3 max-w-[60ch] text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="px-5 pb-16 md:pb-24">
        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start gap-6 overflow-hidden rounded-[2rem] bg-panel px-6 py-12 text-panel-foreground md:flex-row md:items-center md:justify-between md:px-12 md:py-16">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
          <div className="relative max-w-xl space-y-2">
            <h2 className="font-display text-3xl font-bold text-balance text-panel-foreground md:text-[2.75rem] md:leading-[1.05]">
              Ready to start your closed test?
            </h2>
            <p className="text-panel-foreground/80">
              Sign in, register your app with its testing link, and we&apos;ll place you in the next group of 16.
            </p>
          </div>
          <SignInOrDashboard className="relative w-full md:w-fit" />
        </div>
      </section>
    </>
  );
}
