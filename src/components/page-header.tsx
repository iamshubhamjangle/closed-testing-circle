export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8">
      <div className="min-w-0 space-y-1">
        <h1 className="font-display text-3xl font-bold md:text-[2.5rem] md:leading-[1.05]">{title}</h1>
        {description && <p className="max-w-[60ch] text-sm text-muted-foreground md:text-[0.95rem]">{description}</p>}
      </div>
      {action}
    </div>
  );
}
