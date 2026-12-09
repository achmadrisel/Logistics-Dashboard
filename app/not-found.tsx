import Link from "next/link";

import { ShelLogo } from "@/components/shel-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col items-start justify-center gap-5 px-6">
      <ShelLogo />
      <p className="text-[11px] font-semibold tracking-[0.08em] text-gray-500 uppercase">404</p>
      <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.01em] text-gray-900">
        Halaman tidak ditemukan
      </h1>
      <p className="text-[15px] leading-[1.6] text-gray-700">
        Alamat ini tidak ada atau sudah dipindah. Kembali ke pencarian karyawan untuk mulai lagi.
      </p>
      <Button asChild>
        <Link href="/dashboard">Ke pencarian karyawan</Link>
      </Button>
    </main>
  );
}
