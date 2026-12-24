import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { AppSetup } from "./app-setup";

export const metadata: Metadata = { title: "Set up your app" };

export default async function AppSetupPage({ params }: PageProps<"/my-apps/[appId]/setup">) {
  await requireUser();
  const { appId } = await params;
  if (!z.uuid().safeParse(appId).success) notFound();
  return <AppSetup appId={appId} />;
}
