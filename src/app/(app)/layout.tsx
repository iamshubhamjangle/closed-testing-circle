import { Logo } from "@/components/logo";
import { AppNav } from "@/components/app-nav";
import { UserMenu } from "@/components/user-menu";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 md:px-5">
          <Logo href="/dashboard" compactOnMobile />
          <AppNav variant="top" />
          <div className="ml-auto">
            <UserMenu name={user.name} image={user.image} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 md:px-5 md:py-10 md:pb-12 print:max-w-none print:p-0">
        {children}
      </main>
      <div className="print:hidden">
        <AppNav variant="bottom" />
      </div>
    </div>
  );
}
