import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { AppNav } from "@/components/app-nav";
import { UserMenu } from "@/components/user-menu";
import { requireUser } from "@/lib/session";

async function SignedInUserMenu() {
  const user = await requireUser();
  return <UserMenu name={user.name} image={user.image} />;
}

/** Redirects signed-out visitors without holding up the page (it runs alongside it). */
async function AuthGate() {
  await requireUser();
  return null;
}

// The shell (header, nav) renders straight away; only the user menu waits on the session.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 md:px-5">
          <Logo href="/dashboard" compactOnMobile />
          <AppNav variant="top" />
          <div className="ml-auto">
            <Suspense fallback={<div className="size-9 animate-pulse rounded-full bg-muted" />}>
              <SignedInUserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 md:px-5 md:py-10 md:pb-12 print:max-w-none print:p-0">
        <Suspense>
          <AuthGate />
        </Suspense>
        {children}
      </main>
      <div className="print:hidden">
        <AppNav variant="bottom" />
      </div>
    </div>
  );
}
