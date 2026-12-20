import type { Metadata } from "next";
import { RefreshCw } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Replacements" };

export default function ReplacementsPage() {
  return (
    <ComingSoon
      icon={RefreshCw}
      points={["Open spots in cohorts that lost a tester", "How many days each spot has left", "A clear note that you start your own opt-in period", "Your past replacements"]}
      title="Replacements"
      description="Cohorts that lost a tester will list open spots here so you can step in."
    />
  );
}
