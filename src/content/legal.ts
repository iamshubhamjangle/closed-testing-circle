import type { Block } from "./blog";

export type LegalDoc = {
  slug: "privacy" | "terms" | "community-guidelines";
  title: string;
  description: string;
  updated: string;
  body: Block[];
};

// Draft text. Have a qualified lawyer review before public launch.
export const LEGAL: Record<LegalDoc["slug"], LegalDoc> = {
  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    description: "What Closed Testing Circle collects, why, and who can see it.",
    updated: "2026-12-24",
    body: [
      { type: "p", text: "Closed Testing Circle is an independent community platform. It is not affiliated with or endorsed by Google. This policy explains what we collect and how we use it." },
      { type: "h2", text: "What we collect" },
      { type: "ul", items: [
        "From Google sign-in: your name, email address and profile picture.",
        "From you: details of the apps you register (name, description, package name, testing links and instructions).",
        "Technical data needed to keep you signed in and secure, such as a session cookie, IP address and browser type.",
      ] },
      { type: "h2", text: "What is public" },
      { type: "p", text: "Your Google display name and, in later features, your points and ranking may be visible to other members. Your email address is never shown publicly. We will only share it with an app developer if you give consent for closed-testing access. If you join a developer's Google Group to test their app, Google shows your address to that group's owner, and to its other members if the owner allows it." },
      { type: "h2", text: "How we use it" },
      { type: "ul", items: [
        "To run your account, match you with testing cohorts and show your progress.",
        "To keep the community honest, for example by detecting duplicate accounts or fake activity.",
        "To contact you about cohorts, replacements and important changes.",
      ] },
      { type: "h2", text: "Cookies" },
      { type: "p", text: "We use only the cookies needed to sign you in and keep your session secure. We do not use advertising or tracking cookies." },
      { type: "h2", text: "Open source" },
      { type: "p", text: "The source code of Closed Testing Circle is open and public at https://github.com/iamshubhamjangle/closed-testing-circle. Anyone can read it and contribute, but your personal data is never part of the code. Contributors do not get access to user data through contributing." },
      { type: "h2", text: "Sponsored content" },
      { type: "p", text: "There is no advertising or sponsored content today. To cover hosting costs in the future, we may add a clearly labelled sponsored section on the home page featuring a few apps. If that happens, it will be a plain placement with no ad tracking, and we will not sell or share your personal data with sponsors. We will update this policy before it goes live." },
      { type: "h2", text: "Where data is kept" },
      { type: "p", text: "Data is stored with our database provider, Supabase, and sign-in is handled through Google. We do not sell personal data." },
      { type: "h2", text: "Your choices" },
      { type: "p", text: "You can ask to see, correct or delete your data. Deleting your account removes your profile and registered apps, subject to records we must keep for legal or abuse-prevention reasons." },
    ],
  },
  terms: {
    slug: "terms",
    title: "Terms of Service",
    description: "The rules for using Closed Testing Circle.",
    updated: "2026-12-19",
    body: [
      { type: "p", text: "By signing in you agree to these terms. If you don't agree, please don't use the service." },
      { type: "h2", text: "What the service is" },
      { type: "p", text: "Closed Testing Circle helps Android developers organise testing cohorts. We can't verify or certify Google Play opt-in status, and we don't guarantee that any app will receive Google production access or approval." },
      { type: "h2", text: "Free, always" },
      { type: "p", text: "Using Closed Testing Circle is free and we will never charge users for it. There are no paid plans, fees or paid features. The service currently runs on free tiers of its hosting providers (Vercel and Supabase)." },
      { type: "h2", text: "Possible sponsored section" },
      { type: "p", text: "If running costs ever require it, we may add a clearly labelled sponsored section on the home page that features a few apps. This is not active now. It would never change what you pay (nothing), and sponsors get no access to your data." },
      { type: "h2", text: "Open source" },
      { type: "p", text: "The source code (https://github.com/iamshubhamjangle/closed-testing-circle) is open source under the MIT License and anyone may contribute under the rules in CONTRIBUTING.md. The project and the hosted service are owned and managed by Shubham, who decides what is merged and run. The name and logo of Closed Testing Circle are not licensed for use by others." },
      { type: "h2", text: "Your responsibilities" },
      { type: "ul", items: [
        "You are responsible for configuring your Google Play testing tracks and complying with Google Play policies.",
        "You must provide accurate information about yourself and your apps.",
        "You may register only apps you have the right to submit for testing.",
        "You must complete the testing commitments you accept, or withdraw in good time.",
      ] },
      { type: "h2", text: "Not allowed" },
      { type: "ul", items: [
        "Fake installs, fabricated feedback, bots or any automated engagement.",
        "Multiple accounts, or points farming.",
        "Harassing other members, or sharing members' private information.",
        "Requiring or offering positive reviews in exchange for participation.",
      ] },
      { type: "h2", text: "Points, rankings and reports" },
      { type: "p", text: "Points and rankings are community features without monetary value. Testing reports are supporting records only and are not official Google verification." },
      { type: "h2", text: "Suspension" },
      { type: "p", text: "We may suspend or remove accounts that break these terms or harm the community." },
      { type: "h2", text: "No warranty and limits of liability" },
      { type: "p", text: "The service is provided as is. To the extent allowed by law, we are not liable for losses arising from your use of it, including any decision by Google about your app or account." },
      { type: "h2", text: "Changes" },
      { type: "p", text: "We may update these terms. Material changes will be announced in the app, and continued use means you accept them." },
    ],
  },
  "community-guidelines": {
    slug: "community-guidelines",
    title: "Community Guidelines",
    description: "How members test, give feedback and treat each other.",
    updated: "2026-12-19",
    body: [
      { type: "p", text: "The circle only works if everyone shows up for real. These guidelines are short on purpose." },
      { type: "h2", text: "Test genuinely" },
      { type: "ul", items: [
        "Opt in through the official Google Play testing link and keep your opt-in for the whole cycle.",
        "Install each app and explore it. Don't just open it and close it.",
        "Check in on the days you actually tested.",
      ] },
      { type: "h2", text: "Give honest feedback" },
      { type: "ul", items: [
        "Positive feedback is never required. Say what you found, good or bad.",
        "Be specific and respectful.",
      ] },
      { type: "h2", text: "Developers" },
      { type: "ul", items: [
        "Provide working testing links and clear instructions before your cohort starts.",
        "Respond to feedback in good faith.",
        "Keep your Play testing track configured correctly throughout.",
      ] },
      { type: "h2", text: "If you can't finish" },
      { type: "p", text: "Withdraw early so a replacement can be found. Abandoning a cohort affects the other members, may cost you points, and can affect your reliability standing." },
    ],
  },
};
