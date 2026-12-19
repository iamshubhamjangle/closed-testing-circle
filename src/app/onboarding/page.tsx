import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.user.username && session.user.lowestAndroidVersion) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Set up your profile</h1>
        <p className="text-sm text-muted-foreground">
          Two quick things before you join. Your username is public; your email never is.
        </p>
      </div>
      <OnboardingForm />
    </main>
  );
}
