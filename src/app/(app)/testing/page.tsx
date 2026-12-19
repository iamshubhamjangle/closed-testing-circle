import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Testing" };

export default function TestingPage() {
  return (
    <ComingSoon
      title="Testing"
      description="Your cohort's apps, daily check-ins and feedback tasks will live here once you're matched."
    />
  );
}
