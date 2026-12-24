import { z } from "zod";
import { MAX_ANDROID_VERSION, MIN_ANDROID_VERSION } from "./android";
import { parseGoogleGroup } from "./play-links";
import { SETUP_STEP_IDS } from "./play-setup";

// Shared by the forms (client) and the API routes (server).

const androidVersion = z
  .number({ error: "Choose an Android version" })
  .int()
  .min(MIN_ANDROID_VERSION, "Choose an Android version")
  .max(MAX_ANDROID_VERSION, "Choose an Android version");

const PACKAGE_NAME = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.url({ protocol: /^https$/, error: "Enter a valid https:// URL" }).optional(),
);

function parseUrl(value: string) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export const appSchema = z
  .object({
    name: z.string().trim().min(2, "At least 2 characters").max(50, "At most 50 characters"),
    description: z
      .string()
      .trim()
      .min(20, "Describe your app in at least 20 characters")
      .max(1000, "At most 1000 characters"),
    packageName: z
      .string()
      .trim()
      .max(150)
      .regex(PACKAGE_NAME, "Use a package name like com.example.myapp"),
    optInUrl: z
      .string()
      .trim()
      .min(1, "Required")
      .pipe(z.url({ protocol: /^https$/, error: "Enter a valid https:// URL" })),
    installUrl: optionalUrl,
    testingInstructions: z
      .string()
      .trim()
      .min(20, "Give testers at least 20 characters of guidance")
      .max(2000, "At most 2000 characters"),
    minAndroidVersion: androidVersion,
  })
  .superRefine((v, ctx) => {
    const pkg = v.packageName;

    const optIn = parseUrl(v.optInUrl);
    if (optIn && (optIn.hostname !== "play.google.com" || optIn.pathname !== `/apps/testing/${pkg}`)) {
      ctx.addIssue({
        code: "custom",
        path: ["optInUrl"],
        message: `Expected https://play.google.com/apps/testing/${pkg}`,
      });
    }

    const install = v.installUrl ? parseUrl(v.installUrl) : null;
    if (
      install &&
      (install.hostname !== "play.google.com" ||
        install.pathname !== "/store/apps/details" ||
        install.searchParams.get("id") !== pkg)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["installUrl"],
        message: `Expected https://play.google.com/store/apps/details?id=${pkg}`,
      });
    }
  });
export type AppInput = z.input<typeof appSchema>;
export type AppData = z.output<typeof appSchema>;

/** Flatten a zod error into { field: message } for forms/API responses. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

// --- App setup (onboarding) ---

/** Tick or untick Play Console steps, and/or save the Google Group. */
export const setupPatchSchema = z.object({
  steps: z.array(z.enum(SETUP_STEP_IDS)).max(SETUP_STEP_IDS.length).default([]),
  done: z.boolean().default(true),
  googleGroupUrl: z
    .string()
    .max(300, "That link is too long")
    .transform((v, ctx) => {
      const group = parseGoogleGroup(v);
      if (group) return group.url;
      ctx.addIssue({ code: "custom", message: "Enter a link like https://groups.google.com/g/your-testers" });
      return z.NEVER;
    })
    .optional(),
});
export type SetupPatch = z.input<typeof setupPatchSchema>;

// --- Cohorts ---

export const installSchema = z.object({
  appId: z.uuid(),
  installed: z.boolean(),
});

export const checkInSchema = z.object({
  appId: z.uuid(),
  feedback: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(2000, "At most 2000 characters").optional(),
  ),
});

export const threadPostSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(2000, "At most 2000 characters"),
  parentId: z.uuid().optional(),
});
