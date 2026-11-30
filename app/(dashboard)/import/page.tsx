import type { Metadata } from "next";

import { ImportPanel } from "../../_components/import-panel";
import styles from "../../dashboard.module.css";

export const metadata: Metadata = {
  title: "Impor XLSX · Dashboard Karyawan",
};

export default function ImportPage() {
  return (
    <section className={styles.panel}>
      <h1 className={styles.title}>Impor XLSX</h1>
      <p className={styles.subtitle}>Unggah file XLSX lalu tinjau ringkasan impor.</p>
      <ImportPanel />
    </section>
  );
}
