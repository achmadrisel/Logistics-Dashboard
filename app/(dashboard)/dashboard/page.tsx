import type { Metadata } from "next";

import { EmployeeSearch } from "./components/employee-search";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Pencarian karyawan · Dashboard Karyawan",
};

export default function SearchPage() {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Pencarian karyawan"
        description="Cari karyawan berdasarkan NIK KTP atau NIK Karyawan."
      />
      <EmployeeSearch />
    </section>
  );
}
