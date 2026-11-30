import { SiteNav } from "../_components/site-nav";
import styles from "../dashboard.module.css";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>Dashboard Karyawan</p>
        <SiteNav />
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
