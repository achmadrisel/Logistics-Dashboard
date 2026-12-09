# Desain Sistem — Dashboard Karyawan
**PT Shelter Indonesia Gemilang**

Dokumen ini adalah panduan redesain tampilan Dashboard Karyawan dari tema gelap (hitam) menjadi tema terang yang **dominan putih dan biru**, sesuai identitas perusahaan. Gunakan sebagai acuan tunggal untuk warna, tipografi, spasi, dan komponen.

---

## 1. Prinsip Desain

1. **Bersih & terpercaya** — Latar putih luas, biru sebagai warna aksi dan identitas. Kesan profesional, aman, dan stabil (sesuai citra perusahaan jasa keamanan/outsourcing).
2. **Biru untuk aksi, abu-abu untuk informasi** — Biru hanya dipakai untuk elemen yang bisa diklik, status aktif, dan aksen merek. Teks pendukung memakai abu-abu kebiruan.
3. **Hierarki jelas** — Satu tindakan utama per halaman (mis. tombol *Impor*), terlihat paling menonjol.
4. **Mudah dibaca** — Kontras teks minimal WCAG AA (4.5:1).
5. **Tanpa elemen dekoratif yang tidak berguna** — Tidak ada overlay, bentuk hiasan, gradien, blob, badge mengambang, watermark, tombol melayang (floating button), atau garis aksen di pojok maupun pinggir layar/kartu. Setiap elemen di layar harus punya fungsi.

---

## 2. Palet Warna

### 2.1 Warna Merek (Biru)

| Token | Hex | Penggunaan |
|---|---|---|
| `--blue-900` | `#0B2A5B` | Header/navbar, judul besar opsional |
| `--blue-800` | `#0F3D82` | Hover tombol utama |
| `--blue-700` | `#1450A8` | **Warna utama (primary)** — tombol, tab aktif, link |
| `--blue-600` | `#1D64D0` | Focus ring, ikon aktif |
| `--blue-500` | `#3B82F6` | Aksen ringan, grafik |
| `--blue-200` | `#BFD6FA` | Border elemen aktif/terpilih |
| `--blue-100` | `#DCE9FD` | Latar hover, latar badge |
| `--blue-50`  | `#EFF5FF` | Latar area unggah, latar section lembut |

### 2.2 Netral (Putih & Abu Kebiruan)

| Token | Hex | Penggunaan |
|---|---|---|
| `--white` | `#FFFFFF` | Latar kartu, input |
| `--gray-25` | `#F7F9FC` | **Latar halaman** |
| `--gray-100` | `#EEF2F7` | Latar tombol sekunder, divider lembut |
| `--gray-200` | `#E2E8F0` | Border kartu & input |
| `--gray-400` | `#94A3B8` | Placeholder, ikon nonaktif |
| `--gray-500` | `#64748B` | Teks bantu (helper text) |
| `--gray-700` | `#334155` | Teks isi |
| `--gray-900` | `#0F172A` | Judul & teks utama |

### 2.3 Warna Status

| Token | Hex | Latar lembut | Penggunaan |
|---|---|---|---|
| `--success` | `#16A34A` | `#ECFDF3` | Impor berhasil |
| `--warning` | `#D97706` | `#FFF7E6` | Peringatan (mis. file besar) |
| `--danger` | `#DC2626` | `#FEF2F2` | Error, validasi gagal |
| `--info` | `#1D64D0` | `#EFF5FF` | Informasi umum |

> **Aturan proporsi:** ±70% putih/abu sangat terang, ±20% biru, ±10% teks gelap & status.

---

## 3. Tipografi

- **Font utama:** `Plus Jakarta Sans` (Google Fonts) — fallback `Inter, system-ui, sans-serif`.
- **Font angka/tabel (opsional):** `JetBrains Mono` atau `tabular-nums` untuk kolom angka COD.

| Gaya | Ukuran | Tebal | Line-height | Contoh |
|---|---|---|---|---|
| Display / Judul halaman | 28px | 700 | 1.25 | "Impor XLSX" |
| H2 / Judul kartu | 20px | 600 | 1.3 | "Ringkasan Impor" |
| Label grup | 12px | 600, UPPERCASE, letter-spacing 0.08em | 1.4 | "DASHBOARD KARYAWAN" |
| Body | 15px | 400 | 1.6 | Deskripsi halaman |
| Label input | 14px | 600 | 1.4 | "File XLSX" |
| Helper / caption | 13px | 400 | 1.5 | "Belum ada file dipilih" |
| Tombol | 14px | 600 | 1 | "Impor" |

---

## 4. Spasi, Radius, Bayangan

**Skala spasi (kelipatan 4px):** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`

| Token | Nilai | Penggunaan |
|---|---|---|
| `--radius-sm` | 8px | Badge, input kecil |
| `--radius-md` | 10px | Input, tombol |
| `--radius-lg` | 16px | Kartu |
| `--radius-full` | 999px | Tab pill |
| `--shadow-sm` | `0 1px 2px rgba(15, 23, 42, 0.06)` | Input, tab |
| `--shadow-md` | `0 4px 16px rgba(15, 42, 90, 0.08)` | Kartu utama |
| `--shadow-focus` | `0 0 0 3px rgba(29, 100, 208, 0.25)` | Focus ring |

---

## 5. Tata Letak

Layout dua kolom: **sidebar navigasi di kiri** (tetap/fixed) dan **area konten di kanan**. Tidak ada navbar atas dan tidak ada tab horizontal.

- **Sidebar:** lebar 248px, tinggi penuh layar (100vh), posisi tetap di kiri, latar `--white`, border kanan 1px `--gray-200`. Tanpa bayangan.
- **Area konten:** mulai setelah sidebar (`margin-left: 248px`), latar `--gray-25`, padding 32px. Lebar isi maks 960px, rata kiri (tidak dipusatkan agar dekat dengan navigasi).
- **Struktur halaman:**

```
┌──────────────────────┬─────────────────────────────────────────────┐
│ SIDEBAR (putih)      │ KONTEN (gray-25)                            │
│                      │                                             │
│ [Logo] Shelter       │  Impor XLSX                                 │
│        Indonesia     │  Unggah file XLSX lalu tinjau ringkasan     │
│        Gemilang      │  impor.                                     │
│                      │                                             │
│ DASHBOARD KARYAWAN   │  ┌───────────────────────────────────────┐  │
│                      │  │ KARTU PUTIH                           │  │
│  🔍 Pencarian        │  │  File XLSX                            │  │
│     karyawan         │  │  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │  │
│ ▌📄 Impor XLSX   ◀── │  │  │ ⬆ Seret file ke sini atau     │  │  │
│  ⌗  Ekstraksi COD    │  │  │   Pilih File                  │  │  │
│  ✎  Catatan COD      │  │  │   Format .xlsx · maks. 10 MB  │  │  │
│  📊 Ringkasan COD    │  │  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │  │
│                      │  │                                       │  │
│                      │  │  [ Impor ]                            │  │
│                      │  │  ⓘ Impor file master (±10 MB) bisa    │  │
│                      │  │    memakan waktu sampai 30 detik.     │  │
│                      │  └───────────────────────────────────────┘  │
│ ──────────────────── │                                             │
│ (A) Nama Pengguna    │                                             │
│     Keluar           │                                             │
└──────────────────────┴─────────────────────────────────────────────┘
```

- **Judul halaman** ("Impor XLSX") dan deskripsinya berada di area konten, di atas kartu — bukan di dalam kartu.
- **Bagian bawah sidebar:** nama pengguna dan tautan "Keluar", dipisah garis 1px `--gray-200`. Ini satu-satunya elemen di luar menu.
- **Dilarang:** tombol melayang di pojok, chat bubble, toast permanen, banner/ribbon di pinggir, ornamen latar, garis aksen di tepi kartu, atau overlay apa pun yang menutupi konten. Notifikasi hasil impor ditampilkan sebagai alert di dalam kartu (lihat 6.7), bukan pop-up di pojok.

**Responsif:**
- `≥ 1024px`: sidebar selalu tampil.
- `< 1024px`: sidebar disembunyikan; muncul bar atas tipis (56px, putih) berisi tombol menu ☰ dan logo. Menekan ☰ membuka sidebar dari kiri sebagai drawer. Ini satu-satunya overlay yang diizinkan karena fungsional, dan harus tertutup saat menu dipilih atau area luar diklik.
- **Breakpoint:** `sm 640px`, `md 768px`, `lg 1024px`.

---

## 6. Komponen

### 6.1 Sidebar Navigasi

**Isi sidebar (urutan dari atas):**
1. Logo + nama perusahaan (padding 20px, tinggi area 72px).
2. Label grup "DASHBOARD KARYAWAN" (12px/600 uppercase, `--gray-500`, padding `16px 20px 8px`).
3. Menu:

| Menu | Rute | Ikon (Lucide) |
|---|---|---|
| Pencarian karyawan | `/dashboard` | `search` |
| Impor XLSX | `/import` | `file-spreadsheet` |
| Ekstraksi COD | `/cod` | `scan-text` |
| Catatan COD | `/cod-records` | `notebook-pen` |
| Ringkasan COD | `/summary` | `bar-chart-3` |

4. Bagian bawah (menempel di bawah): nama pengguna + "Keluar".

**Item menu:**

| State | Latar | Teks & ikon | Penanda |
|---|---|---|---|
| Default | transparan | `--gray-700` / ikon `--gray-500` | — |
| Hover | `--gray-100` | `--gray-900` | — |
| **Aktif** | `--blue-50` | `--blue-700`, font 600 | — |
| Focus | + `--shadow-focus` | — | — |

Ukuran: tinggi 40px, padding `0 12px`, margin `2px 8px`, radius 8px, gap ikon–teks 12px, ikon 18px, font 14px/500.
Item aktif ditentukan dari URL saat ini dan diberi `aria-current="page"`. Penanda aktif cukup latar biru muda + teks biru — tanpa garis/bar tambahan di pinggir.

### 6.2 Kartu

- Latar `--white`, border 1px `--gray-200`, radius 16px, `--shadow-sm` (bayangan tipis saja).
- Padding 32px (desktop), 20px (mobile).
- Tanpa garis aksen, ornamen, atau badge di pojok kartu.

### 6.3 Area Unggah File (Dropzone)

Menggantikan input file bawaan browser.

| State | Latar | Border | Catatan |
|---|---|---|---|
| Default | `--blue-50` | 1.5px dashed `--blue-200` | Ikon unggah biru, teks "Seret file ke sini atau **Pilih File**" |
| Hover / Drag-over | `--blue-100` | 1.5px dashed `--blue-600` | — |
| File terpilih | `--white` | 1px solid `--gray-200` | Tampilkan ikon file Excel, nama file, ukuran, tombol "Ganti" / ✕ |
| Error | `--danger` lembut `#FEF2F2` | 1.5px dashed `--danger` | Pesan error di bawahnya |

Tinggi minimal 140px, radius 12px, konten rata tengah. Teks "Pilih File" berwarna `--blue-700`, bergaris bawah saat hover.

### 6.4 Tombol

| Varian | Latar | Teks | Hover | Nonaktif |
|---|---|---|---|---|
| **Primary** | `--blue-700` | `--white` | `--blue-800` | latar `--gray-100`, teks `--gray-400`, cursor not-allowed |
| Secondary | `--white` | `--blue-700` | latar `--blue-50` | border `--gray-200`, teks `--gray-400` |
| Ghost | transparan | `--gray-700` | latar `--gray-100` | — |
| Danger | `--danger` | `--white` | `#B91C1C` | — |

Ukuran: tinggi 44px, padding `0 24px`, radius 10px, font 14px/600.
**Loading:** spinner putih 16px di kiri teks, teks berubah menjadi "Mengimpor…".

### 6.5 Input Teks (untuk Pencarian Karyawan, dll.)

- Tinggi 44px, latar putih, border 1px `--gray-200`, radius 10px, padding `0 14px`.
- Placeholder `--gray-400`. Ikon kaca pembesar `--gray-400` di kiri.
- Focus: border `--blue-600` + `--shadow-focus`.
- Error: border `--danger`, pesan 13px `--danger` di bawah.

### 6.6 Teks Bantu & Info

- Helper text: 13px, `--gray-500`, jarak 6px dari elemen di atasnya.
- Catatan info (mis. waktu impor): bungkus dalam kotak `--blue-50`, radius 8px, padding `10px 14px`, ikon ⓘ `--blue-600`, teks `--gray-700`.

### 6.7 Alert / Notifikasi Hasil Impor

Kotak dengan latar warna status lembut, border kiri 4px warna status, ikon, judul tebal, deskripsi.
Contoh sukses: "**Impor berhasil** — 1.248 baris diproses, 3 baris dilewati."

### 6.8 Tabel (Ringkasan / Catatan COD)

- Header: latar `--gray-25`, teks 12px/600 uppercase `--gray-500`.
- Baris: tinggi 48px, border bawah `--gray-100`, hover latar `--blue-50`.
- Angka & nominal rata kanan, `font-variant-numeric: tabular-nums`.
- Format rupiah: `Rp 1.250.000`.

### 6.9 Badge Status

Pill 24px, font 12px/600: Berhasil (hijau lembut), Diproses (biru lembut), Gagal (merah lembut), Menunggu (abu).

---

## 7. Ikon

- Gunakan **Lucide Icons** (stroke 1.75px, ukuran 18–20px).
- Warna mengikuti teks; ikon aktif `--blue-700`.
- Ikon yang disarankan: `search` (Pencarian), `file-spreadsheet` (Impor XLSX), `scan-text` (Ekstraksi COD), `notebook-pen` (Catatan COD), `bar-chart-3` (Ringkasan COD), `upload-cloud` (dropzone).

---

## 8. Interaksi & Animasi

- Transisi standar: `150ms ease-out` untuk warna, border, bayangan.
- Tombol saat ditekan: `transform: translateY(1px)`.
- Progress impor: progress bar tipis 4px `--blue-600` di atas kartu atau di dalam tombol.
- Hormati `prefers-reduced-motion`: matikan animasi non-esensial.

---

## 9. Aksesibilitas

- Semua kombinasi teks/latar memenuhi kontras ≥ 4.5:1 (`--blue-700` di atas putih ≈ 7.6:1 ✔).
- Focus ring selalu terlihat (jangan `outline: none` tanpa pengganti).
- Dropzone tetap bisa diakses keyboard (Enter/Space membuka pemilih file) dan memiliki `aria-describedby` ke helper text.
- Tab memakai `role="tablist"`, `role="tab"`, dan `aria-selected`.

---

## 10. Token CSS (siap pakai)

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

:root {
  /* Biru merek */
  --blue-900: #0B2A5B;
  --blue-800: #0F3D82;
  --blue-700: #1450A8; /* primary */
  --blue-600: #1D64D0;
  --blue-500: #3B82F6;
  --blue-200: #BFD6FA;
  --blue-100: #DCE9FD;
  --blue-50:  #EFF5FF;

  /* Netral */
  --white:    #FFFFFF;
  --gray-25:  #F7F9FC;
  --gray-100: #EEF2F7;
  --gray-200: #E2E8F0;
  --gray-400: #94A3B8;
  --gray-500: #64748B;
  --gray-700: #334155;
  --gray-900: #0F172A;

  /* Status */
  --success: #16A34A; --success-bg: #ECFDF3;
  --warning: #D97706; --warning-bg: #FFF7E6;
  --danger:  #DC2626; --danger-bg:  #FEF2F2;
  --info:    #1D64D0; --info-bg:    #EFF5FF;

  /* Semantik */
  --bg-page: var(--gray-25);
  --bg-card: var(--white);
  --text-primary: var(--gray-900);
  --text-body: var(--gray-700);
  --text-muted: var(--gray-500);
  --border: var(--gray-200);
  --primary: var(--blue-700);
  --primary-hover: var(--blue-800);

  /* Bentuk */
  --radius-sm: 8px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-full: 999px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 4px 16px rgba(15, 42, 90, 0.08);
  --shadow-focus: 0 0 0 3px rgba(29, 100, 208, 0.25);

  --font-sans: 'Plus Jakarta Sans', Inter, system-ui, sans-serif;
}

body {
  margin: 0;
  background: var(--bg-page);
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
}

/* Tab */
.tab {
  height: 36px; padding: 0 16px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  background: var(--white); color: var(--gray-700);
  font: 600 14px/1 var(--font-sans);
  transition: all .15s ease-out; cursor: pointer;
}
.tab:hover { background: var(--blue-50); color: var(--primary); border-color: var(--blue-200); }
.tab[aria-selected="true"] { background: var(--primary); color: #fff; border-color: var(--primary); }
.tab:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

/* Kartu */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-top: 4px solid var(--primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 32px;
}

/* Dropzone */
.dropzone {
  min-height: 140px;
  display: grid; place-items: center; text-align: center;
  background: var(--blue-50);
  border: 1.5px dashed var(--blue-200);
  border-radius: 12px;
  color: var(--gray-700);
  transition: all .15s ease-out; cursor: pointer;
}
.dropzone:hover, .dropzone.is-dragover { background: var(--blue-100); border-color: var(--blue-600); }
.dropzone .link { color: var(--primary); font-weight: 600; }

/* Tombol */
.btn-primary {
  height: 44px; padding: 0 24px;
  background: var(--primary); color: #fff;
  border: 0; border-radius: var(--radius-md);
  font: 600 14px/1 var(--font-sans);
  transition: background .15s ease-out; cursor: pointer;
}
.btn-primary:hover { background: var(--primary-hover); }
.btn-primary:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
.btn-primary:disabled { background: var(--gray-100); color: var(--gray-400); cursor: not-allowed; }

/* Catatan info */
.note-info {
  display: flex; gap: 8px; align-items: flex-start;
  background: var(--info-bg); color: var(--gray-700);
  border-radius: var(--radius-sm); padding: 10px 14px;
  font-size: 13px;
}
```

---

## 11. Konfigurasi Tailwind (opsional)

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF5FF', 100: '#DCE9FD', 200: '#BFD6FA', 500: '#3B82F6',
          600: '#1D64D0', 700: '#1450A8', 800: '#0F3D82', 900: '#0B2A5B',
        },
        page: '#F7F9FC',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '16px', control: '10px' },
      boxShadow: {
        card: '0 4px 16px rgba(15, 42, 90, 0.08)',
        focus: '0 0 0 3px rgba(29, 100, 208, 0.25)',
      },
    },
  },
};
```

---

## 12. Checklist Migrasi dari Tema Gelap

- [ ] Ganti latar halaman hitam → `--gray-25`
- [ ] Ganti kartu hitam → putih + border `--gray-200` + shadow + aksen biru atas
- [ ] Ubah semua teks putih → `--gray-900` (judul) / `--gray-700` (isi) / `--gray-500` (bantu)
- [ ] Tab aktif: dari putih → biru `--blue-700` dengan teks putih
- [ ] Ganti input file bawaan dengan dropzone biru muda
- [ ] Tombol *Impor*: biru solid saat aktif, abu muda saat nonaktif (sebelum file dipilih)
- [ ] Bungkus catatan "±10 MB / 30 detik" dalam kotak info biru muda
- [ ] Tambahkan navbar dengan logo PT Shelter Indonesia Gemilang
- [ ] Ganti font ke Plus Jakarta Sans
- [ ] Uji kontras & navigasi keyboard
- [ ] Jika logo resmi memiliki kode biru tertentu, sesuaikan `--blue-700` dengan warna logo tersebut
