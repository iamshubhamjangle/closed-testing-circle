import { z } from "zod";
import { MAX_ANDROID_VERSION, MIN_ANDROID_VERSION } from "./android";

// Shared by the forms (client) and the API routes (server).

const androidVersion = z
  .number({ error: "Choose an Android version" })
  .int()
  .min(MIN_ANDROID_VERSION, "Choose an Android version")
  .max(MAX_ANDROID_VERSION, "Choose an Android version");

export const onboardingSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "At least 3 characters")
    .max(20, "At most 20 characters")
    .regex(/^[a-z0-9_]+$/, "Use letters, numbers and underscores only"),
  lowestAndroidVersion: androidVersion,
});
export type OnboardingInput = z.input<typeof onboardingSchema>;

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
    googleGroupUrl: optionalUrl,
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

    const group = v.googleGroupUrl ? parseUrl(v.googleGroupUrl) : null;
    if (group && group.hostname !== "groups.google.com") {
      ctx.addIssue({
        code: "custom",
        path: ["googleGroupUrl"],
        message: "Expected a groups.google.com link",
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
