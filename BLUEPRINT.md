# BLUEPRINT ARSITEKTUR — UNDANG (`.udg`)
**Bahasa Spesifikasi Formal, Pemeriksa Model Logika Deontik, & Kompilator Kontrak Hukum Indonesia**

Pemilik & Pencipta: **M. Ilmi Alfaridzi (`@Ilmialfa`)**
Direktori Mandiri: `01-undang/`
Biaya Infrastruktur: **Rp 0 ($0 Forever — Pure Client-Side Compiler + Static Edge Hosting + Zero-Dep CLI)**

---

## 1. Visi Produk & Diferensiasi Mutlak

Perjanjian tertulis di masyarakat (kontrak kerja PKWT, sewa ruko/indekos, bagi hasil UMKM/kebun, perjanjian jasa freelance) hampir selalu disusun sebagai paragraf prosa bebas yang menyimpan cacat logika tersembunyi: dua pasal saling bertabrakan pada kondisi yang sama, kewajiban yang prasyaratnya saling menunggu (*deadlock*), denda keterlambatan majemuk tanpa plafon batas atas, persentase bagi hasil yang melenceng saat skenario rugi, atau klausul yang melanggar hukum positif (misalnya masa percobaan di dalam PKWT).

Di dunia akademik terdapat bahasa kontrak komputasional (seperti *Catala* di Prancis untuk aturan pajak/tunjangan atau *Ergo* untuk smart contract), namun **belum pernah ada** bahasa spesifikasi kontrak formal berbahasa Indonesia yang:
1. Mengawinkan **Logika Deontik Berwaktu (*Timed Deontic Finite-State Machine*)** dengan **Aritmatika Pecahan Rasional Eksak (`BigInt`)** dalam sintaks deklaratif Bahasa Indonesia yang bersih.
2. Membuktikan konsistensi perjanjian melalui **7 Pemeriksa Model Formal (`UDG-V001` s.d. `UDG-V007`)** dan membangkitkan **Jalur Bukti Sengketa (*Counterexample Trace*)** langkah-demi-langkah layaknya *model checker* TLA+.
3. Mengompilasi satu berkas `.udg` tunggal menjadi 4 keluaran nyata sekaligus: **Naskah Akta Perjanjian Resmi siap cetak A4** (lengkap dengan konversi *Terbilang* hingga triliunan & Segel Integritas SHA-256), **Simulator Sengketa & Pembagian Laba/Rugi Interaktif**, **Diagram Graf Keadaan SVG**, dan **Kalender Tenggat Kewajiban `.ics` (RFC 5545)**.

---

## 2. Arsitektur Sistem & Struktur Direktori

```text
01-undang/
├── BLUEPRINT.md                     # Dokumen arsitektur teknis lengkap
├── CHANGELOG.md                     # Catatan rilis versi
├── LICENSE                          # Lisensi MIT
├── README.md                        # Dokumentasi rekayasa kelas dunia
├── package.json                     # Konfigurasi paket @ilmialfa/undang & skrip build/test
├── tsconfig.json                    # Konfigurasi TypeScript dasar (strict)
├── tsconfig.cli.json                # Kompilasi mesin inti + CLI ke dist-cli/
├── tsconfig.test.json               # Kompilasi kode + tests ke .test-dist/
├── vite.config.ts                   # Konfigurasi Vite statis ke dist/
├── vercel.json                      # Konfigurasi deploy gratis Vercel Hobby
├── index.html                       # Entri Studio Web Lembaran Negara 1950
├── bin/
│   └── undang.mjs                   # Pembungkus executable CLI `undang`
├── grammar/
│   └── undang.ebnf                  # Spesifikasi tata bahasa formal ISO/IEC 14977 EBNF
├── examples/                        # 6+ korpus kontrak nyata .udg siap uji via CLI
│   ├── 01-sewa-ruko-jebakan.udg
│   ├── 01-sewa-ruko-perbaikan.udg
│   ├── 02-pkwt-melanggar-uu.udg
│   ├── 03-bagi-hasil-kedai-kopi.udg
│   ├── 04-proyek-aplikasi-deadlock.udg
│   ├── 05-kebun-sawit-riau.udg
│   └── 06-sewa-indekos-mahasiswa.udg
├── scripts/
│   └── publish.ps1                  # Skrip publikasi GitHub + deploy produksi Vercel
├── .github/workflows/
│   └── ci.yml                       # GitHub Actions CI (Node 22 & 24)
├── src/
│   ├── core/                        # Mesin inti 0-dependensi (murni bebas DOM)
│   │   ├── ast.ts                   # Tipe Token, Span, dan simpul AST lengkap
│   │   ├── hash.ts                  # SHA-256 murni FIPS 180-4
│   │   ├── rational.ts              # Pecahan eksak BigInt + pemformat Rupiah
│   │   ├── terbilang.ts             # Terbilang angka, Rupiah, & tanggal resmi akta
│   │   ├── lexer.ts                 # Penganalisis leksikal toleran galat
│   │   ├── parser.ts                # Recursive-descent parser + resolusi DEFINISI
│   │   ├── verifier.ts              # Model checker 7 aturan + Counterexample Trace
│   │   ├── simulator.ts             # Simulator sengketa, denda & bagi hasil
│   │   ├── formatter.ts             # Formatter kode .udg deterministik idempoten
│   │   ├── index.ts                 # Pintu ekspor terpadu
│   │   └── codegen/
│   │       ├── legal-doc.ts         # Generator Naskah Akta HTML/Markdown anti-XSS
│   │       ├── ics.ts               # Generator iCalendar RFC 5545
│   │       └── svg-graph.ts         # Generator diagram vektor mesin keadaan SVG
│   ├── presets/
│   │   └── index.ts                 # Korpus preset dunia nyata & catatan kasus
│   ├── cli/
│   │   └── main.ts                  # Antarmuka baris perintah (`periksa`, `cetak`, `rapikan`, `contoh`)
│   └── web/
│       ├── styles.css               # Sistem desain Lembaran Negara & Mahkamah 1950-an
│       ├── url-state.ts             # Kompresi Deflate + Base64URL untuk berbagi via hash
│       └── main.ts                  # Pengendali meja kerja Studio Web (Direct-to-Instrument)
└── tests/
    ├── core-math-terbilang.test.ts
    ├── parser-formatter.test.ts
    ├── verifier.test.ts
    ├── simulator-codegen.test.ts
    └── anti-slop.test.ts
```

---

## 3. Spesifikasi Algoritma, Matematika, & Protokol Teknis

### 3.1 Aritmatika Rasional Eksak (`Rational`)
Seluruh persentase, pecahan bagi hasil, dan pengali denda direpresentasikan sebagai pasangan bilangan bulat besar `(pembilang: bigint, penyebut: bigint)` dengan invariansi `penyebut > 0n` dan `gcd(|pembilang|, penyebut) == 1n`:
- Persentase `45%` dipetakan eksak menjadi `45/100 -> 9/20`.
- Persentase desimal `12.5%` dipetakan eksak menjadi `125/1000 -> 1/8`.
- Pecahan `1/3` tetap `1/3` tanpa galat pembulatan IEEE-754.
- Pada `UDG-V005` (`PARTITION_MISMATCH`), jumlah seluruh porsi dalam blok `SAAT UNTUNG` atau `SAAT RUGI` diverifikasi dengan kesamaan mutlak:
  $$\sum_{i=1}^{k} r_i = \frac{1}{1}$$

### 3.2 Ruang Keadaan Berhingga Berwaktu (*Timed Deontic Finite-State Machine*)
Setiap kontrak mendefinisikan tupel $M = (S, s_0, \Sigma, \Delta, A)$:
- $S$: Himpunan keadaan (`KEADAAN`), selalu memuat $s_0 = \text{KEADAAN\_AWAL}$.
- $\Delta$: Himpunan ayat norma deontik yang setiap ayatnya memiliki `(pasal, ayat, keadaanAsal, modalitas ∈ {WAJIB, BERHAK, DILARANG}, pihak, polaritas ∈ {LAKUKAN, TOLAK, TAHAN}, aksi, jendelaWaktu [t_min, t_max], prasyarat, tujuanSah, sanksi?)`.
- Untuk menentukan konflik deontik `UDG-V001`, dua ayat aktif $(a_1, a_2)$ pada keadaan $s$ yang sama diperiksa irisannya:
  $$\text{irisanWaktu}(a_1, a_2) \iff [t_{1,\min}, t_{1,\max}] \cap [t_{2,\min}, t_{2,\max}] \neq \emptyset$$
  Konflik terjadi bila pihak & aksi sama (atau pasangan modalitas/polaritas berlawanan: `WAJIB LAKUKAN X` vs `DILARANG LAKUKAN X`, `WAJIB LAKUKAN X` vs `BERHAK TOLAK X` / `BERHAK TAHAN X`, atau `WAJIB` lebih cepat dari batas `BERHAK` menunda/menahan).
- Untuk mendeteksi kebuntuan prasyarat `UDG-V002`, dibangun graf ketergantungan terarah $G = (V, E)$ di mana sisi $u \to v$ berarti aksi $u$ memiliki `SETELAH v`. Pencarian siklus DFS 3-warna (*White-Gray-Black*) menangkap siklus prasyarat sekecil apa pun beserta daftar aksi di dalam lingkar kebuntuan.

### 3.3 Daftar 12 Kasus Ekstrem (*Edge Cases*) Wajib Ditangani
1. Angka ribuan bergaris bawah (`Rp 120_000_000`) dan angka terbilang triliunan (`1_002_000_050_000`, angka belasan `11`, `100`, `1000`).
2. Tanggal kabisat & format tanggal tidak valid pada header `TANGGAL` (divalidasi dalam kalender UTC murni tanpa geseran zona waktu lokal).
3. Konstanta `DEFINISI` yang dirujuk di dalam `DENDA`, `MAKSIMUM`, `DALAM`, dan `SAAT UNTUNG`.
4. Denda berbasis persentase (misal `DENDA 2% PER hari` tanpa `MAKSIMUM` -> terdeteksi `UDG-V004`).
5. Ayat dengan daftar keadaan majemuk (`PADA Aktif, MasaTenggang`).
6. Siklus prasyarat 2 simpul maupun 3 simpul lintas pasal berbeda (`SETELAH`).
7. Kontradiksi tersembunyi antara `WAJIB X DALAM 7 hari` dan `BERHAK TAHAN X DALAM 14 hari` pada keadaan yang sama.
8. Bagi hasil dengan `SAAT UNTUNG` lengkap 100%, namun `SAAT RUGI` tidak didefinisikan atau berjumlah `95%` / `105%`.
9. Keadaan terisolasi (*orphan state*) yang hanya bisa dicapai dari dirinya sendiri atau tidak memiliki jalur masuk dari `KEADAAN_AWAL`.
10. Rezim `PKWT_PP35_2021` dengan `masa_percobaan > 0 hari`, `DURASI > 60 bulan` (5 tahun), atau `kompensasi_akhir: TIDAK_ADA`.
11. Sanitasi karakter berbahaya HTML (`<script>`, `&`, `"`, `'`) pada nama pihak atau narasi kontrak saat menghasilkan naskah akta HTML dan SVG.
12. Pemulihan parser (*panic-mode recovery*) ketika pengguna mengetik sintaks belum selesai di editor web secara *live* sehingga UI tidak pernah blank atau crash.

---

## 4. Daftar Fitur Lengkap (Full Feature Set)

1. **Kompilator Penuh Bahasa `.udg`:** Lexer, Recursive-Descent Parser dengan pemulihan kesalahan, Resolusi `DEFINISI`, dan Formatter Kode idempoten (`Alt+Shift+F`).
2. **Audit Formal 7 Aturan (`UDG-V001`–`UDG-V007`):** Lengkap dengan lokasi baris/kolom, tingkat keparahan, **Jalur Bukti Sengketa**, dan saran perbaikan konkret.
3. **Matriks Hak & Kewajiban Para Pihak:** Rangkuman terukur jumlah kewajiban, hak, larangan, dan kewajiban berdenda per pihak untuk menyingkap perjanjian berat sebelah.
4. **Naskah Akta Resmi Siap Cetak A4:** Lengkap dengan Terbilang Rupiah/tanggal otomatis, tabel bagi hasil, kolom meterai Rp 10.000, Segel SHA-256, cetak `@media print`, serta unduh `.html` dan `.md`.
5. **Peta Graf Keadaan SVG & Simulator Sengketa:** Eksekusi kontrak langkah demi langkah (`Penuhi Tepat Waktu` vs `Simulasikan Lalai`), kalkulator denda dengan plafon `MAKSIMUM`, dan simulator pembagian Rupiah Untung/Rugi nyata.
6. **Ekspor Kalender Tenggat `.ics`:** Berkas standar RFC 5545 untuk pengingat jadwal kewajiban kontrak.
7. **Berbagi Tanpa Server:** Kompresi hash URL (`#udg=...`) dengan `Deflate-Raw + Base64URL` dan cadangan otomatis `localStorage`.
8. **CLI Mandiri (`bin/undang.mjs`):** Sub-perintah `periksa`, `cetak`, `rapikan`, dan `contoh` dengan kode keluar CI (`0` sah, `1` cacat).

---

## 5. Spesifikasi Desain Visual & Sistem Tipografi (Anti-AI-Slop)

- **Mazhab Visual:** *Lembaran Negara Cetak Timbul & Naskah Mahkamah Tahun 1950-an*.
- **Palet Warna Eksak:**
  - `--paper-main: #F8F5EC` (Kertas Katun Gading)
  - `--paper-tint: #EFEAD8` (Kertas Margin & Bilah Kepala)
  - `--paper-deep: #E5DEC9` (Sorotan Baris / Bidang Aktif)
  - `--ink-primary: #191816` (Tinta Hitam Timah)
  - `--ink-secondary: #524E46` (Tinta Catatan)
  - `--ink-muted: #787265` (Penomoran Baris & Metadata)
  - `--rule-strong: #191816` (Garis Induk Mahkamah)
  - `--rule-hairline: #CBC3AE` (Garis Pemisah Lajur `1px`)
  - `--seal-red: #9E1B16` / `--seal-red-bg: #F4E4E2` (Cacat Logika / Pelanggaran)
  - `--seal-amber: #8A5300` / `--seal-amber-bg: #F5ECD9` (Peringatan Norma)
  - `--seal-green: #1A5C38` / `--seal-green-bg: #E3EFE7` (Sah Secara Formal)
- **Tipografi:** `Newsreader` (naskah akta, judul, & analisis) + `IBM Plex Mono` (editor kode, penomoran baris, hash SHA-256, angka `tabular-nums`).
- **Disiplin Tata Ruang:** Sudut siku murni (`border-radius: 0`), `box-shadow: none`, `backdrop-filter: none`, tidak ada kartu kaca transparan, tidak ada emoji dekoratif, dan halaman `/` langsung dibuka sebagai meja kerja aktif (*Direct-to-Instrument*).

---

## 6. Strategi Infrastruktur Rp 0 ($0 Forever)

Seluruh kompilasi leksikal, parsing, model checking, simulasi sengketa, hashing SHA-256, pembuatan dokumen HTML/MD/SVG/ICS, dan kompresi URL berjalan **100% di memori RAM peramban klien** (atau lokal di mesin pengguna via CLI Node.js). Situs produksi di Vercel hanya mengirim bundel aset statis murni dari `dist/` tanpa fungsi backend berbayar, tanpa database, dan tanpa panggilan API eksternal.
