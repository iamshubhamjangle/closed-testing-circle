export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO
  minutes: number;
  body: Block[];
};

export const POSTS: Post[] = [
  {
    slug: "google-play-closed-testing-requirement",
    title: "Google Play's closed testing requirement, explained",
    description:
      "What the 12-testers-for-14-days rule means for personal developer accounts, what counts, and what doesn't.",
    date: "2026-12-19",
    minutes: 4,
    body: [
      {
        type: "p",
        text: "If you publish with a personal Google Play developer account, Google asks you to run a closed test before you can apply for production access. As Google describes it, you need at least 12 testers opted in to your closed test, and they need to stay opted in continuously for at least 14 days.",
      },
      { type: "h2", text: "What the rule actually says" },
      {
        type: "p",
        text: "The requirement is about opted-in testers over time, not about how often they open your app. Google does not publish a number of daily app opens as a condition. Rules and eligibility can change, so always confirm the current wording in Play Console Help for your own account.",
      },
      { type: "h2", text: "Why the 14 days matter" },
      {
        type: "p",
        text: "Each tester's clock is individual. If someone opts in on day 5, their 14 days start on day 5. A tester who drops out and is replaced does not hand their elapsed time to the replacement. Planning for a few extra testers gives you a buffer.",
      },
      { type: "h2", text: "What helps in practice" },
      {
        type: "ul",
        items: [
          "Start with more than 12 testers, because some people will drop out.",
          "Keep the closed test track active for the whole period.",
          "Give testers clear instructions so they actually use the app.",
          "Collect real feedback and fix what you can. It improves the app and your production application.",
        ],
      },
      {
        type: "p",
        text: "A testing community can help you find people, but nobody except Google can confirm your testers' opt-in status. Treat any third-party report as a supporting record, not as proof.",
      },
    ],
  },
  {
    slug: "set-up-a-closed-testing-track",
    title: "How to set up a closed testing track in Play Console",
    description: "A step-by-step walkthrough from creating the track to sharing the opt-in link with testers.",
    date: "2026-12-19",
    minutes: 5,
    body: [
      {
        type: "p",
        text: "Setting up the track takes about ten minutes once your app has a build ready. The labels in Play Console move around from time to time, so treat the names below as a guide.",
      },
      {
        type: "ol",
        items: [
          "Open your app in Play Console and go to Testing, then Closed testing.",
          "Create a track or use the default one, and give it a clear name.",
          "Add testers: either an email list or a Google Group. Save the list.",
          "Create a release, upload your app bundle, add release notes, and roll it out to the track.",
          "Copy the opt-in URL from the track's Testers tab. It looks like play.google.com/apps/testing/your.package.name.",
          "Share that URL with your testers. They must open it while signed in with the same Google account that is on your tester list.",
        ],
      },
      { type: "h2", text: "Common mistakes" },
      {
        type: "ul",
        items: [
          "Testers using a different Google account from the one you added.",
          "Forgetting to roll out the release, so there is nothing to install.",
          "Sharing the Play Store link instead of the opt-in link.",
        ],
      },
      {
        type: "p",
        text: "You are responsible for configuring your own testing track and following Google Play policies. A community can only bring testers to your door.",
      },
    ],
  },
  {
    slug: "google-group-or-email-list-for-testers",
    title: "Google Group or email list: which should you use for testers?",
    description: "Both work for closed testing. Here is how to choose, and what each means for tester privacy.",
    date: "2026-12-19",
    minutes: 3,
    body: [
      {
        type: "p",
        text: "Play Console lets you add closed testers either as a list of email addresses or as a Google Group. Both give testers access to the opt-in link. The difference is how much work it is to manage people.",
      },
      { type: "h2", text: "Email list" },
      {
        type: "ul",
        items: [
          "Simple for a small, stable group.",
          "You handle every addition and removal in Play Console.",
          "You see each tester's email address, so you need their consent to hold it.",
        ],
      },
      { type: "h2", text: "Google Group" },
      {
        type: "ul",
        items: [
          "Better when people join and leave over time, for example when replacing a dropout.",
          "Testers can request to join, and you approve them in the group.",
          "You still see members' addresses, so the same consent applies.",
        ],
      },
      {
        type: "p",
        text: "Whichever you pick, only collect the addresses you need for closed-testing access, and don't share them with anyone else.",
      },
    ],
  },
  {
    slug: "how-to-give-useful-app-feedback",
    title: "How to give feedback a developer can actually use",
    description: "Good testers make better apps. A short guide to bug reports, suggestions and honest opinions.",
    date: "2026-12-19",
    minutes: 3,
    body: [
      {
        type: "p",
        text: "The best feedback is specific, honest and easy to act on. You are never required to say nice things, and a clear problem report is worth more than praise.",
      },
      { type: "h2", text: "A good bug report" },
      {
        type: "ol",
        items: [
          "What you did, in order, before it went wrong.",
          "What you expected to happen.",
          "What actually happened. Add a screenshot if you can.",
          "Your device model and Android version.",
        ],
      },
      { type: "h2", text: "A good suggestion" },
      {
        type: "ul",
        items: [
          "Say what you were trying to do and where you got stuck.",
          "Suggest an idea if you have one, but describe the problem first.",
          "Keep it kind and about the app, not the person.",
        ],
      },
      { type: "h2", text: "What not to do" },
      {
        type: "p",
        text: "Don't invent feedback, don't install an app only to uninstall it, and don't use scripts to simulate activity. Genuine use is the whole point of testing.",
      },
    ],
  },
];

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
