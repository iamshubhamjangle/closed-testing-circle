// What a developer finishes in Play Console before their app can enter a cohort. Shared by client and server.
// Titles match the Play Console dashboard so they can be ticked off side by side.

export type SetupStep = { id: string; title: string; tip: string };

export const APP_CONTENT_STEPS = [
  { id: "privacy_policy", title: "Set privacy policy", tip: "Link a public web page that covers your app." },
  { id: "sign_in", title: "Sign in details", tip: "If your app needs a login, give Google a test account." },
  { id: "ads", title: "Ads", tip: "Say whether the app shows ads, including through SDKs." },
  { id: "content_rating", title: "Content rating", tip: "Answer a short questionnaire about what's in the app." },
  { id: "target_audience", title: "Target audience", tip: "Including children brings extra policy rules." },
  { id: "data_safety", title: "Data safety", tip: "Cover what your SDKs collect too, not only your own code." },
  { id: "government", title: "Government apps", tip: "Say whether you build it for a government body." },
  { id: "financial", title: "Financial features", tip: "If there are none, declare that. It still needs an answer." },
  { id: "health", title: "Health", tip: "Same here: declare none if it has no health features." },
  { id: "trader_status", title: "Trader status", tip: "Say whether you publish as a business (an EU rule)." },
] as const satisfies readonly SetupStep[];

export const STORE_STEPS = [
  { id: "category_contact", title: "Select an app category and provide contact details", tip: "The contact email is shown on Google Play." },
  { id: "store_listing", title: "Set up your store listing", tip: "Icon, feature graphic, screenshots and descriptions." },
] as const satisfies readonly SetupStep[];

export const CLOSED_TEST_STEPS = [
  { id: "countries", title: "Select countries and regions", tip: "Add all of them. Google goes by the country of each tester's Play account, and your cohort can be from anywhere." },
  { id: "testers", title: "Select testers", tip: "Choose Google Groups and paste your group's address. You don't need any tester emails yet." },
  { id: "create_release", title: "Create a new release", tip: "Upload your app bundle (.aab) and add short release notes." },
  { id: "confirm_release", title: "Preview and confirm the release", tip: "Fix any errors Play Console lists before you go on." },
  { id: "send_review", title: "Send the release to Google for review", tip: "If you can't find the button, look in Publishing overview." },
] as const satisfies readonly SetupStep[];

export const GO_LIVE_STEPS = [
  { id: "approved", title: "Google approved my release", tip: "In Play Console, the closed testing release is available to testers." },
  { id: "opt_in_works", title: "My testing link works", tip: "Opened with an account that's in your group, it offers to make you a tester." },
] as const satisfies readonly SetupStep[];

export const CONSOLE_STEPS = [...APP_CONTENT_STEPS, ...STORE_STEPS] as const;
const ALL_STEPS = [...CONSOLE_STEPS, ...CLOSED_TEST_STEPS, ...GO_LIVE_STEPS] as const;

export type SetupStepId = (typeof ALL_STEPS)[number]["id"];
export const SETUP_STEP_IDS = ALL_STEPS.map((s) => s.id) as [SetupStepId, ...SetupStepId[]];

export const SETUP_STAGES = [
  { id: "details", label: "App details" },
  { id: "console", label: "Play Console setup" },
  { id: "closed-test", label: "Closed test" },
  { id: "go-live", label: "Review and join" },
] as const;
export type SetupStageId = (typeof SETUP_STAGES)[number]["id"];

const STAGE_STEPS: Record<SetupStageId, readonly SetupStep[]> = {
  details: [],
  console: CONSOLE_STEPS,
  "closed-test": CLOSED_TEST_STEPS,
  "go-live": GO_LIVE_STEPS,
};

/** What the onboarding needs to know: the ticked steps, and the group testers join through. */
export type SetupState = { doneSteps: readonly string[]; googleGroupUrl: string | null };

export function isStepDone(s: SetupState, id: string) {
  // Testers can't get in without a group, so that step only counts once there is one.
  return s.doneSteps.includes(id) && (id !== "testers" || !!s.googleGroupUrl);
}

export function stageProgress(s: SetupState, stage: SetupStageId) {
  const steps = STAGE_STEPS[stage];
  const done = steps.filter((x) => isStepDone(s, x.id)).length;
  return { done, total: steps.length, complete: done === steps.length };
}

/** The first stage with something left to do, or the last one when everything is ticked. */
export function currentStage(s: SetupState): SetupStageId {
  return SETUP_STAGES.find((x) => !stageProgress(s, x.id).complete)?.id ?? "go-live";
}

/** Every step is ticked, so the app may enter matchmaking. */
export function isSetupComplete(s: SetupState) {
  return SETUP_STAGES.every((x) => stageProgress(s, x.id).complete);
}

export function setupTotals(s: SetupState) {
  return { done: ALL_STEPS.filter((x) => isStepDone(s, x.id)).length, total: ALL_STEPS.length };
}
