import type { Metadata } from "next";

import { EmployeeSearch } from "../_components/employee-search";
import styles from "../dashboard.module.css";

export const metadata: Metadata = {
  title: "Pencarian karyawan · Dashboard Karyawan",
};

export default function SearchPage() {
  return (
    <section className={styles.panel}>
      <h1 className={styles.title}>Pencarian karyawan</h1>
      <p className={styles.subtitle}>Cari karyawan berdasarkan NIK KTP atau NIK Karyawan.</p>
      <EmployeeSearch />
    </section>
  );
}
