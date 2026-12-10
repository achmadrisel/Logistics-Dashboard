import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dashboard Karyawan",
    template: "%s · Dashboard Karyawan",
  },
  description:
    "Dashboard karyawan PT Shelter Indonesia Gemilang: pencarian, sinkronisasi data, ekstraksi COD, dan catatan COD.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
