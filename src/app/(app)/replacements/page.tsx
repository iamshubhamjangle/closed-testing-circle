import type { Metadata } from "next";
import { OpenSpots } from "@/components/open-spots";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Replacements" };

export default function ReplacementsPage() {
  return (
    <>
      <PageHeader
        title="Replacements"
        description="Cohorts that lost a tester will list open spots here so users who are not in any active cohort can help with completion."
      />
      <div className="space-y-4">
        <OpenSpots />
        <p className="max-w-[60ch] text-xs text-muted-foreground">
          A replacement tests the cohort&apos;s apps without adding one, and starts their own opt-in period on the day
          they join. You can&apos;t add apps while you&apos;re in a running cohort.
        </p>
      </div>
    </>
  );
}
