import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireOnboardedUser();
  const rows = [
    ["Username", `@${user.username}`],
    ["Lowest Android version", `Android ${user.lowestAndroidVersion}`],
    ["Email", `${user.email} (private)`],
  ];

  return (
    <>
      <PageHeader title="Profile" description="Points, ranking and history will appear here." />
      <Card className="max-w-md">
        <CardContent>
          <dl className="space-y-3 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  );
}
