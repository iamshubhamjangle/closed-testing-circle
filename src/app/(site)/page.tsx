import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CohortRing } from "@/components/cohort-ring";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { POSTS } from "@/content/blog";

export const metadata: Metadata = {
  title: { absolute: "Closed Testing Circle: real testers for your Android app" },
  description:
    "Join a cohort of 16 Android developers. Test 15 apps over 15 days and get 15 testers on yours. Honest feedback, no fake installs.",
  alternates: { canonical: "/" },
};

const STEPS = [
  { when: "Day 0", title: "Join a cohort", text: "Register your app, then get placed in a cohort of 16. Only one of your apps is in a cohort at a time." },
  { when: "Day 1", title: "Opt in", text: "Use each developer's official Google Play testing link, and install their app on your device." },
  { when: "Days 1–15", title: "Test and check in", text: "Use each app for real. Check in on the days you tested, and send feedback that helps." },
  { when: "Day 15", title: "Wrap up", text: "Finish your commitment, earn points, and get a shareable testing report for your app." },
];

const FAQ = [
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

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_0.9fr] md:pb-24 md:pt-20">
        <div className="space-y-7">
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.75rem)] font-medium leading-[1.02] tracking-[-0.03em] text-balance">
            Sixteen apps. Fifteen days. Fifteen real testers for yours.
          </h1>
          <p className="max-w-[52ch] text-lg text-muted-foreground">
            A closed-testing circle for Android developers. Test each other&apos;s apps, trade honest
            feedback, and find the testers Google Play&apos;s closed-testing requirement calls for.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <GoogleSignInButton className="w-full sm:w-fit" />
            <a href="#how" className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline">
              See how it works <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>
        <CohortRing className="mx-auto w-full max-w-[26rem] md:max-w-none" />
      </section>

      {/* Why */}
      <section className="border-y bg-secondary/60">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-14 md:grid-cols-2 md:py-20">
          <h2 className="font-display text-3xl font-medium leading-tight tracking-tight text-balance md:text-4xl">
            Google asks for 12 testers, opted in for 14 days. Finding them alone is the hard part.
          </h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              For personal developer accounts, closed testing is a gate before production. Most solo developers
              don&apos;t have a dozen friends with Android phones and the patience to stay opted in.
            </p>
            <p>
              In a circle, everyone needs testers, so everyone shows up. You test fifteen apps; fifteen people test yours.
            </p>
            <Link href="/blog/google-play-closed-testing-requirement" className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline">
              Read the requirement explained <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* How */}
      <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-16 px-5 py-16 md:py-24">
        <h2 className="mb-10 max-w-xl font-display text-3xl font-medium tracking-tight text-balance md:text-4xl">
          One cycle, start to finish
        </h2>
        <ol className="divide-y border-y">
          {STEPS.map((s) => (
            <li key={s.when} className="grid gap-1 py-6 md:grid-cols-[10rem_14rem_1fr] md:gap-8">
              <span className="font-display text-xl text-signal-ink">{s.when}</span>
              <h3 className="font-medium">{s.title}</h3>
              <p className="text-muted-foreground md:max-w-[56ch]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Principles */}
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-16 md:grid-cols-[1fr_1.4fr] md:pb-24">
        <h2 className="font-display text-3xl font-medium tracking-tight text-balance md:text-4xl">
          What we won&apos;t do
        </h2>
        <ul className="divide-y border-y">
          {[
            ["No fake installs.", "Opt-ins, check-ins and feedback come from people actually using the apps."],
            ["No required praise.", "Positive feedback is never asked for. A clear bug report is worth more."],
            ["No private data on display.", "Public reports never show tester emails or personal details."],
            ["No false certainty.", "We can't confirm Google's opt-in status, so we never claim to."],
          ].map(([t, d]) => (
            <li key={t} className="py-5">
              <p className="font-medium">{t}</p>
              <p className="text-muted-foreground">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Blog teaser */}
      <section className="border-t bg-secondary/60">
        <div className="mx-auto w-full max-w-6xl px-5 py-14 md:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium tracking-tight md:text-4xl">From the blog</h2>
            <Link href="/blog" className="text-sm font-medium underline-offset-4 hover:underline">All posts</Link>
          </div>
          <ul className="divide-y border-y bg-background/50">
            {POSTS.slice(0, 3).map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group grid gap-1 py-5 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
                  <span className="font-display text-xl font-medium group-hover:underline group-hover:underline-offset-4">{p.title}</span>
                  <span className="text-sm text-muted-foreground">{p.minutes} min read</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 md:grid-cols-[1fr_1.4fr] md:py-24">
        <h2 className="font-display text-3xl font-medium tracking-tight text-balance md:text-4xl">Questions</h2>
        <div className="divide-y border-y">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-3 max-w-[60ch] text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between md:py-20">
          <h2 className="max-w-xl font-display text-3xl font-medium tracking-tight text-balance md:text-4xl">
            Your fifteen testers are in someone else&apos;s app right now.
          </h2>
          <GoogleSignInButton variant="secondary" className="w-full md:w-fit" />
        </div>
      </section>
    </>
  );
}
