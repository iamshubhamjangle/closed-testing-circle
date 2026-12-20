import type { Metadata } from "next";
import { TestingView } from "./testing-view";

export const metadata: Metadata = { title: "Testing" };

export default function TestingPage() {
  return <TestingView />;
}
