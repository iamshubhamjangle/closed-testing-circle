import { Logo } from "@/components/logo";
import { AppNav } from "@/components/app-nav";
import { UserMenu } from "@/components/user-menu";
import { requireOnboardedUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireOnboardedUser();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4">
          <Logo href="/dashboard" />
          <AppNav variant="top" />
          <div className="ml-auto">
            <UserMenu username={user.username} image={user.image} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:py-10 md:pb-10">
        {children}
      </main>
      <AppNav variant="bottom" />
    </div>
  );
}
