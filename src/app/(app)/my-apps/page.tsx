import type { Metadata } from "next";
import { MyApps } from "./my-apps";

export const metadata: Metadata = { title: "My Apps" };

export default function MyAppsPage() {
  return <MyApps />;
}
