import type { Metadata } from "next";

import { EmployeeSearch } from "./components/employee-search";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Pencarian karyawan",
};

export default function SearchPage() {
  return (
    <Panel
      title="Pencarian karyawan"
      description="Cari karyawan berdasarkan NIK KTP atau NIK Karyawan."
    >
      <EmployeeSearch />
    </Panel>
  );
}
