# UNDANG (`.udg`) — Bahasa Spesifikasi Formal & Pemeriksa Model Kontrak Hukum Indonesia

**UNDANG** adalah bahasa pemrograman deklaratif berbahasa Indonesia, pemeriksa model logika deontik berwaktu (*Timed Deontic Finite-State Machine Verifier*), dan kompilator naskah perjanjian hukum yang dirancang dan dibangun oleh **M. Ilmi Alfaridzi ([@Ilmialfa](https://github.com/Ilmialfa))**.

Seluruh proses leksikal, pembangunan *Abstract Syntax Tree* (AST), penelusuran ruang keadaan, aritmatika pecahan rasional `BigInt`, penandatanganan kriptografis SHA-256, hingga pembuatan akta siap cetak berjalan di memori perangkat pengguna tanpa peladen berbayar maupun ketergantungan API eksternal.

- **Studio Web Interaktif (Vercel):** `https://undang-lang.vercel.app` *(siap deploy statis dari folder `dist/`)*
- **Tata Bahasa Formal:** [grammar/undang.ebnf](./grammar/undang.ebnf)
- **Rancangan Arsitektur:** [BLUEPRINT.md](./BLUEPRINT.md)

---

## Masalah Nyata yang Diselesaikan

Perjanjian kerja (PKWT), akad bagi hasil usaha mikro, dan kontrak sewa menyewa tempat usaha di Indonesia lazim ditulis dalam paragraf prosa bebas yang kerap menyimpan cacat logika atau jebakan hukum tersembunyi:

1. **Kontradiksi antar-pasal:** Satu pasal mewajibkan penyewa mengosongkan bangunan dalam 7 hari, sedangkan pasal lain memberi hak menahan pengosongan selama 14 hari pada keadaan dan jendela waktu yang sama.
2. **Kebuntuan prasyarat melingkar (*Deadlock*):** Pihak A wajib menyerahkan kode sumber setelah pelunasan termin akhir, sedangkan Pihak B wajib melunasi termin akhir setelah kode sumber diserahkan.
3. **Kewajiban menggantung tanpa akibat hukum:** Sebuah tenggat waktu ditetapkan tanpa mendefinisikan status hukum maupun masa tenggang ketika kewajiban itu dilanggar.
4. **Jebakan denda harian tanpa plafon:** Denda keterlambatan harian dibebankan terus-menerus tanpa batas maksimum sehingga nominal denda dapat melampaui nilai pokok perjanjian.
5. **Ketidakseimbangan pecahan bagi hasil:** Jumlah porsi pembagian laba atau risiko rugi antar-pihak tidak genap `1/1` (`100%`), atau skenario rugi dihilangkan sama sekali.
6. **Pelanggaran norma hukum positif:** Perjanjian PKWT menyelipkan syarat masa percobaan (*probation*) atau meniadakan uang kompensasi akhir kontrak yang bertentangan dengan PP No. 35 Tahun 2021.

---

## Arsitektur Sistem

```text
  Sumber Kontrak (.udg)
          │
          ▼
   [1. Lexer & Parser] ──▶ Resolusi Konstanta DEFINISI + Validasi Referensi Pihak/Keadaan
          │
          ▼
   [2. Deontic Model Checker (UDG-V001 .. UDG-V007)]
       ├── Eksplorasi Ruang Keadaan (BFS Reachability)
       ├── Deteksi Kontradiksi Modalitas & Irisan Jendela Waktu
       ├── Deteksi Siklus Prasyarat (DFS 3-Warna)
       ├── Verifikasi Partisi Pecahan Rasional BigInt (SAAT UNTUNG / SAAT RUGI)
       └── Pembangkitan Jalur Bukti Sengketa (Counterexample Trace)
          │
          ├──▶ [Target 1] Naskah Akta Hukum (HTML Siap Cetak A4 + Terbilang + SHA-256 + Markdown)
          ├──▶ [Target 2] Simulator Sengketa, Akumulasi Denda Berplafon, & Bagi Hasil
          ├──▶ [Target 3] Diagram Graf Keadaan Vektor (.svg)
          └──▶ [Target 4] Kalender Tenggat Kewajiban RFC 5545 (.ics)
```

---

## Tujuh Invarian Pemeriksa Formal

| Kode | Kategori | Kondisi Pemeriksaan |
| :--- | :--- | :--- |
| `UDG-V001` | Kontradiksi Deontik | Tabrakan `WAJIB`, `BERHAK`, dan `DILARANG` pada pihak, aksi, keadaan, serta rentang hari yang beririsan. |
| `UDG-V002` | Kebuntuan Prasyarat | Siklus terarah pada klausa `SETELAH <Aksi>` yang memblokir seluruh pihak memulai eksekusi. |
| `UDG-V003` | Kewajiban Menggantung | Ayat `WAJIB` berbatas waktu `DALAM ...` tanpa blok `APABILA DILANGGAR:`. |
| `UDG-V004` | Denda Tanpa Batas | Klausa `DENDA ... PER <satuan>` tanpa penetapan batas `MAKSIMUM`. |
| `UDG-V005` | Partisi Bagi Hasil | Jumlah porsi `SAAT UNTUNG` atau `SAAT RUGI` tidak sama dengan `1/1` (`100%`), atau `SAAT RUGI` tidak diatur. |
| `UDG-V006` | Keadaan Terisolasi | Keadaan dalam `KEADAAN` yang tidak pernah terjangkau dari `KEADAAN_AWAL`. |
| `UDG-V007` | Norma Positif & Ketimpangan | Syarat `masa_percobaan`, batas `DURASI > 60 bulan`, atau `kompensasi_akhir: TIDAK_ADA` pada rezim `PKWT_PP35_2021`, serta beban sanksi sepihak. |

---

## Cuplikan Kode `.udg`

```text
PERJANJIAN "Perjanjian Kerja Sama Bagi Hasil Kedai Kopi Panglima"
NOMOR "007/KKS-SIAK/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Siak Sri Indrapura, Riau"
REZIM BAGI_HASIL_UMKM
DURASI 24 bulan

BAGI_HASIL "Pembagian Laba Bersih dan Risiko Rugi Bulanan" {
  SAAT UNTUNG { Pemodal: 45%, Pengelola: 45%, KasCadangan: 10% }
  SAAT RUGI   { Pemodal: 70%, Pengelola: 30% }
}
```

---

## Menjalankan Secara Lokal, CLI, & Pengujian

Persyaratan: **Node.js >= 22** (diuji penuh pada Node.js v24.13.0).

```bash
# 1. Pasang devDependencies (TypeScript dan Vite)
npm install

# 2. Jalankan seluruh suite pengujian (unit, integrasi CLI, dan audit antarmuka)
npm test

# 3. Bangun biner CLI (dist-cli/) dan Studio Web statis (dist/)
npm run build

# 4. Periksa naskah kontrak lewat CLI (exit code 0 = sah, 1 = bercacat)
node bin/undang.mjs periksa examples/01-sewa-ruko-jebakan.udg
node bin/undang.mjs periksa examples/03-bagi-hasil-kedai-kopi.udg

# 5. Kompilasi ke Akta HTML, Markdown, Kalender ICS, atau Graf SVG
node bin/undang.mjs cetak examples/03-bagi-hasil-kedai-kopi.udg --format html -o akta.html
node bin/undang.mjs cetak examples/03-bagi-hasil-kedai-kopi.udg --format ics -o tenggat.ics

# 6. Jalankan pratinjau Studio Web lokal
npm run preview
```

---

## Lisensi

Dilisensikan di bawah **MIT License**. Lihat berkas [LICENSE](./LICENSE). Hak Cipta (c) 2026 M. Ilmi Alfaridzi (`@Ilmialfa`).
