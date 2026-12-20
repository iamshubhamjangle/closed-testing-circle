import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Testing" };

export default function TestingPage() {
  return (
    <ComingSoon
      icon={FlaskConical}
      points={["Your cohort's 15 apps, with their opt-in links", "A daily check-in for the apps you tested", "Feedback tasks for each app", "Your progress through the 15 days"]}
      title="Testing"
      description="Your cohort's apps, daily check-ins and feedback tasks will live here once you're matched."
    />
  );
}
