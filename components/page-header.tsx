export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-3xl leading-tight font-semibold tracking-tight">{title}</h1>
      <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
