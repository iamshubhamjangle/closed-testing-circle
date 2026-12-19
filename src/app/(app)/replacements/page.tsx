import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Replacements" };

export default function ReplacementsPage() {
  return (
    <ComingSoon
      title="Replacements"
      description="Cohorts that lost a tester will list open spots here so you can step in."
    />
  );
}
