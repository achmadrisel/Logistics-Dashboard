export default function SummaryLoading() {
  return (
    <section className="card-surface p-5 md:p-8" aria-busy="true">
      <p role="status" className="sr-only">
        Memuat ringkasan COD…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="h-3 w-24 animate-pulse rounded-sm bg-gray-100" />
        <div className="h-8 w-2/3 animate-pulse rounded-sm bg-gray-100" />
        <div className="h-4 w-1/2 animate-pulse rounded-sm bg-gray-100" />
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
          <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
        </div>
        <div className="h-28 animate-pulse rounded-lg bg-gray-100" />
      </div>
    </section>
  );
}
