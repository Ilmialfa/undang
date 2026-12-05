# Catatan Perubahan (Changelog) — UNDANG

## [1.0.0] — 2026-12-05
### Rilis Perdana
- Spesifikasi tata bahasa formal EBNF (`grammar/undang.ebnf`).
- Lexer dan recursive-descent parser toleran galat dengan substitusi konstanta `DEFINISI`.
- Pemeriksa model logika deontik 7 invarian (`UDG-V001` sampai `UDG-V007`) lengkap dengan pembangkit jalur bukti sengketa (*Counterexample Trace*).
- Aritmatika pecahan rasional `BigInt`, konverter `Terbilang` angka/Rupiah/tanggal akta UTC, dan implementasi SHA-256 FIPS 180-4 tanpa dependensi.
- Kompilator multi-target: Akta HTML siap cetak A4, Markdown, iCalendar `.ics`, dan Diagram Graf Keadaan `.svg`.
- Antarmuka CLI `undang` (`periksa`, `cetak`, `rapikan`, `contoh`) serta Studio Web interaktif Lembaran Negara di Vercel.
