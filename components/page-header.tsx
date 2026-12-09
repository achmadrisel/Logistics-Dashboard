import type { ReactNode } from "react";

/**
 * Tata letak standar halaman: judul H1 dan deskripsi berada di area konten
 * di atas kartu putih, sesuai panduan desain.
 */
export function Panel({
  title,
  description,
  aside,
  children,
  className,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-[1.75rem] leading-[1.25] font-bold tracking-[-0.01em] text-gray-900">
            {title}
          </h1>
          {description === undefined ? null : (
            <p className="max-w-[70ch] text-[15px] leading-[1.6] text-gray-500">{description}</p>
          )}
        </div>
        {aside === undefined ? null : <div className="shrink-0">{aside}</div>}
      </header>
      <section className={`card-surface p-5 md:p-8 ${className ?? ""}`}>{children}</section>
    </div>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h2 className="text-xl leading-[1.3] font-semibold text-gray-900">{children}</h2>;
}
