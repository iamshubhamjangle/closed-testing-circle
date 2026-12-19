import { PageHeader } from "@/components/page-header";

export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="rounded-xl border border-dashed p-8 text-center sm:p-12">
        <p className="font-medium">Coming soon</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
    </>
  );
}
