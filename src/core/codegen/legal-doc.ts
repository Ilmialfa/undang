import type { Ayat, DokumenKontrak, LaporanVerifikasi, NilaiEkspresi } from '../ast.js';
import { formatRupiah } from '../rational.js';
import {
  angkaKeTerbilang,
  rupiahKeTerbilang,
  tanggalKeFormatPendek,
  tanggalKeKalimatAkta
} from '../terbilang.js';

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pisahkanCamelCase(id: string): string {
  return id
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

function deskripsiNilaiAkta(expr: NilaiEkspresi): string {
  if (expr.jenis === 'RUPIAH') {
    return `${formatRupiah(expr.nilai)} (${rupiahKeTerbilang(expr.nilai)})`;
  }
  if (expr.jenis === 'DURASI') {
    return `${expr.durasi.jumlah} (${angkaKeTerbilang(BigInt(expr.durasi.jumlah))}) ${expr.durasi.satuan}`;
  }
  return expr.teksAsli;
}

function kalimatAyatHukum(kontrak: DokumenKontrak, ayat: Ayat): string {
  const pihakObj = kontrak.pihak.find((p) => p.id === ayat.pihak);
  const namaSubjek = pihakObj ? pihakObj.sebutan.toUpperCase() : ayat.pihak;

  if (ayat.narasi) {
    return ayat.narasi;
  }

  const kataModal =
    ayat.modalitas === 'WAJIB'
      ? 'berkewajiban'
      : ayat.modalitas === 'BERHAK'
      ? 'berhak'
      : 'dilarang';

  const kataPolar =
    ayat.polaritas === 'LAKUKAN'
      ? 'melaksanakan'
      : ayat.polaritas === 'TOLAK'
      ? 'menolak'
      : 'menahan pelaksanaan';

  const frasaAksi = pisahkanCamelCase(ayat.aksi).toLowerCase();
  const argTeks = ayat.argumen ? ` sebesar/senilai ${deskripsiNilaiAkta(ayat.argumen)}` : '';
  const prasyaratTeks = ayat.setelah
    ? `Setelah ${pisahkanCamelCase(ayat.setelah).toLowerCase()} diselesaikan terlebih dahulu, `
    : '';

  let waktuTeks = '';
  if (ayat.durasi && ayat.durasiAkhir) {
    waktuTeks = ` dalam rentang waktu ${ayat.durasi.jumlah} ${ayat.durasi.satuan} sampai dengan ${ayat.durasiAkhir.jumlah} ${ayat.durasiAkhir.satuan}`;
  } else if (ayat.durasi) {
    waktuTeks = ` paling lambat dalam jangka waktu ${ayat.durasi.jumlah} (${angkaKeTerbilang(BigInt(ayat.durasi.jumlah))}) ${ayat.durasi.satuan}`;
  }

  let sanksiTeks = '';
  if (ayat.sanksi) {
    const bagian: string[] = [];
    if (ayat.sanksi.tenggang) {
      bagian.push(
        `diberikan masa tenggang perbaikan ${ayat.sanksi.tenggang.jumlah} ${ayat.sanksi.tenggang.satuan}`
      );
    }
    if (ayat.sanksi.denda) {
      let teksDenda = `dikenakan denda sebesar ${deskripsiNilaiAkta(ayat.sanksi.denda)}`;
      if (ayat.sanksi.dendaPerSatuan) {
        teksDenda += ` per ${ayat.sanksi.dendaPerSatuan}`;
      }
      if (ayat.sanksi.dendaMaksimum) {
        teksDenda += ` dengan batas maksimum ${deskripsiNilaiAkta(ayat.sanksi.dendaMaksimum)}`;
      }
      bagian.push(teksDenda);
    }
    if (ayat.sanksi.kompensasi) {
      bagian.push(`wajib membayar kompensasi sebesar ${deskripsiNilaiAkta(ayat.sanksi.kompensasi)}`);
    }
    if (ayat.sanksi.catatan) {
      bagian.push(ayat.sanksi.catatan);
    }
    if (bagian.length > 0) {
      sanksiTeks = ` Apabila ketentuan ini dilanggar, maka ${bagian.join('; ')}.`;
    }
  }

  return `${prasyaratTeks}${namaSubjek} ${kataModal} untuk ${kataPolar} ${frasaAksi}${argTeks}${waktuTeks}.${sanksiTeks}`;
}

export function bangunAktaFragmentHtml(
  kontrak: DokumenKontrak,
  laporan: LaporanVerifikasi,
  sha256: string
): string {
  const pihakHtml = kontrak.pihak
    .map((p, idx) => {
      const romawi = ['I', 'II', 'III', 'IV', 'V', 'VI'][idx] ?? String(idx + 1);
      return `
        <li class="akta-pihak-item">
          <div class="akta-pihak-nama"><strong>${escapeHtml(p.nama)}</strong> — Nomor Identitas/NIK: <code>${escapeHtml(p.identitas)}</code>, bertempat tinggal di ${escapeHtml(p.alamat)}, bertindak selaku ${escapeHtml(p.peran)}, untuk selanjutnya dalam perjanjian ini disebut sebagai <strong>${escapeHtml(p.sebutan.toUpperCase())}</strong> (Pihak ${romawi}).</div>
        </li>`;
    })
    .join('\n');

  const definisiHtml =
    kontrak.definisi.length > 0
      ? `
      <section class="akta-seksi">
        <h3>KETENTUAN DEFINISI DAN NILAI POKOK</h3>
        <table class="akta-tabel">
          <thead>
            <tr>
              <th>Istilah</th>
              <th>Nilai / Ketetapan</th>
              <th>Terbilang</th>
            </tr>
          </thead>
          <tbody>
            ${kontrak.definisi
              .map((d) => {
                const nilaiStr =
                  d.nilai.jenis === 'RUPIAH'
                    ? formatRupiah(d.nilai.nilai)
                    : d.nilai.jenis === 'DURASI'
                    ? `${d.nilai.durasi.jumlah} ${d.nilai.durasi.satuan}`
                    : d.nilai.teksAsli;
                const terbilangStr =
                  d.nilai.jenis === 'RUPIAH'
                    ? rupiahKeTerbilang(d.nilai.nilai)
                    : d.nilai.jenis === 'DURASI'
                    ? `${angkaKeTerbilang(BigInt(d.nilai.durasi.jumlah))} ${d.nilai.durasi.satuan}`
                    : '-';
                return `<tr>
                  <td><code>${escapeHtml(pisahkanCamelCase(d.nama))}</code></td>
                  <td class="num">${escapeHtml(nilaiStr)}</td>
                  <td>${escapeHtml(terbilangStr)}</td>
                </tr>`;
              })
              .join('\n')}
          </tbody>
        </table>
      </section>`
      : '';

  const bagiHasilHtml = kontrak.bagiHasil
    .map(
      (bh) => `
      <section class="akta-seksi">
        <h3>SKEMA PEMBAGIAN HASIL: ${escapeHtml(bh.judul.toUpperCase())}</h3>
        <table class="akta-tabel">
          <thead>
            <tr>
              <th>Kondisi Usaha</th>
              <th>Pihak Penerima / Pos</th>
              <th>Porsi</th>
            </tr>
          </thead>
          <tbody>
            ${bh.cabang
              .flatMap((cab) =>
                cab.porsi.map(
                  (p) => `<tr>
                    <td>Saat ${escapeHtml(cab.kondisi)}</td>
                    <td>${escapeHtml(pisahkanCamelCase(p.pihak))}</td>
                    <td class="num">${escapeHtml(p.teksAsli)}</td>
                  </tr>`
                )
              )
              .join('\n')}
          </tbody>
        </table>
      </section>`
    )
    .join('\n');

  const pasalHtml = kontrak.pasal
    .map(
      (p) => `
      <article class="akta-pasal">
        <div class="akta-pasal-kepala">
          <div class="akta-pasal-nomor">PASAL ${p.nomor}</div>
          <div class="akta-pasal-judul">${escapeHtml(p.judul.toUpperCase())}</div>
          <div class="akta-pasal-keadaan">Berlaku pada keadaan: ${escapeHtml(p.padaKeadaan.join(', '))}</div>
        </div>
        <ol class="akta-ayat-daftar">
          ${p.ayat
            .map(
              (a) => `<li>${escapeHtml(kalimatAyatHukum(kontrak, a))}</li>`
            )
            .join('\n')}
        </ol>
      </article>`
    )
    .join('\n');

  const ttdHtml = kontrak.pihak
    .map(
      (p, idx) => `
      <div class="akta-ttd-kolom">
        <div class="akta-ttd-peran">${escapeHtml(p.sebutan.toUpperCase())}</div>
        ${idx === 0 ? '<div class="akta-meterai">METERAI<br/>Rp 10.000</div>' : '<div class="akta-meterai-spacer"></div>'}
        <div class="akta-ttd-garis"></div>
        <div class="akta-ttd-nama">${escapeHtml(p.nama)}</div>
      </div>`
    )
    .join('\n');

  const statusSegel = laporan.sahSecaraFormal
    ? 'TERVERIFIKASI SAH SECARA FORMAL (0 CACAT LOGIKA)'
    : `PERINGATAN AUDIT: DITEMUKAN ${laporan.jumlahCacatLogika} CACAT LOGIKA & ${laporan.jumlahGalatSintaks} GALAT SINTAKS`;

  return `
    <div class="akta-lembaran">
      <header class="akta-kepala">
        <div class="akta-stempel ${laporan.sahSecaraFormal ? 'stempel-sah' : 'stempel-cacat'}">${escapeHtml(statusSegel)}</div>
        <h2 class="akta-judul">${escapeHtml(kontrak.judul.toUpperCase())}</h2>
        ${kontrak.nomor ? `<div class="akta-nomor">Nomor: ${escapeHtml(kontrak.nomor)}</div>` : ''}
        <div class="akta-meta">Rezim Hukum: ${escapeHtml(kontrak.rezim)}${kontrak.durasiKontrak ? ` — Jangka Waktu: ${kontrak.durasiKontrak.jumlah} (${angkaKeTerbilang(BigInt(kontrak.durasiKontrak.jumlah))}) ${kontrak.durasiKontrak.satuan}` : ''}</div>
      </header>

      <p class="akta-komparisi">
        Pada ${escapeHtml(tanggalKeKalimatAkta(kontrak.tanggal))} (${escapeHtml(tanggalKeFormatPendek(kontrak.tanggal))}), bertempat di ${escapeHtml(kontrak.tempat)}, kami yang bertanda tangan di bawah ini:
      </p>

      <ol class="akta-pihak-daftar">
        ${pihakHtml}
      </ol>

      <p class="akta-pembuka">
        Para Pihak terlebih dahulu menerangkan bahwa masing-masing pihak cakap bertindak hukum dan sepakat mengikatkan diri dalam perjanjian dengan ketentuan dan syarat-syarat sebagai berikut:
      </p>

      ${definisiHtml}
      ${bagiHasilHtml}

      <section class="akta-seksi">
        ${pasalHtml}
      </section>

      <p class="akta-penutup">
        Demikian perjanjian ini dibuat dalam rangkap secukupnya yang masing-masing mempunyai kekuatan hukum yang sama, dan ditandatangani oleh Para Pihak dalam keadaan sadar serta tanpa paksaan dari pihak mana pun.
      </p>

      <div class="akta-ttd-grid">
        ${ttdHtml}
      </div>

      <footer class="akta-segel-kaki">
        <div><strong>Segel Integritas SHA-256 Sumber .udg:</strong></div>
        <code>${escapeHtml(sha256)}</code>
        <div>Dicetak dan diverifikasi oleh Kompilator Formal UNDANG (.udg)</div>
      </footer>
    </div>
  `;
}

export function bangunAktaDokumenHtmlUtuh(
  kontrak: DokumenKontrak,
  laporan: LaporanVerifikasi,
  sha256: string
): string {
  const fragment = bangunAktaFragmentHtml(kontrak, laporan, sha256);
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(kontrak.judul)} — Akta Perjanjian Resmi UNDANG</title>
  <style>
    @page { size: A4; margin: 22mm 22mm 22mm 22mm; }
    body {
      margin: 0;
      padding: 32px 20px;
      background: #F8F5EC;
      color: #191816;
      font-family: "Newsreader", Georgia, "Times New Roman", serif;
      line-height: 1.65;
      font-size: 11.5pt;
    }
    .akta-lembaran {
      max-width: 760px;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 44px 48px;
      border: 1px solid #191816;
    }
    .akta-kepala {
      text-align: center;
      border-bottom: 2px solid #191816;
      padding-bottom: 16px;
      margin-bottom: 22px;
    }
    .akta-stempel {
      display: inline-block;
      font-family: "IBM Plex Mono", monospace;
      font-size: 9pt;
      letter-spacing: 0.06em;
      padding: 3px 10px;
      border: 1px solid currentColor;
      margin-bottom: 12px;
    }
    .stempel-sah { color: #1A5C38; }
    .stempel-cacat { color: #9E1B16; }
    .akta-judul { margin: 0 0 6px; font-size: 16pt; letter-spacing: 0.03em; }
    .akta-nomor, .akta-meta { font-family: "IBM Plex Mono", monospace; font-size: 9.5pt; color: #524E46; }
    .akta-pihak-daftar { padding-left: 20px; }
    .akta-pihak-item { margin-bottom: 10px; }
    .akta-seksi { margin-top: 22px; }
    .akta-seksi h3 { font-size: 11pt; letter-spacing: 0.04em; border-bottom: 1px solid #CBC3AE; padding-bottom: 4px; }
    .akta-tabel { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 10.5pt; }
    .akta-tabel th, .akta-tabel td { border: 1px solid #CBC3AE; padding: 6px 10px; text-align: left; }
    .akta-tabel th { background: #EFEAD8; }
    .akta-tabel td.num { font-family: "IBM Plex Mono", monospace; font-variant-numeric: tabular-nums; }
    .akta-pasal { margin-top: 18px; page-break-inside: avoid; }
    .akta-pasal-kepala { text-align: center; margin-bottom: 8px; }
    .akta-pasal-nomor { font-weight: 700; font-size: 11.5pt; }
    .akta-pasal-judul { font-weight: 600; font-size: 11pt; }
    .akta-pasal-keadaan { font-family: "IBM Plex Mono", monospace; font-size: 8.5pt; color: #524E46; }
    .akta-ayat-daftar { padding-left: 22px; margin-top: 6px; }
    .akta-ayat-daftar li { margin-bottom: 8px; text-align: justify; }
    .akta-ttd-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 36px; margin-top: 36px; page-break-inside: avoid; }
    .akta-ttd-kolom { text-align: center; }
    .akta-ttd-peran { font-weight: 700; font-size: 10.5pt; margin-bottom: 12px; }
    .akta-meterai {
      display: inline-block;
      border: 1px dashed #787265;
      padding: 6px 14px;
      font-family: "IBM Plex Mono", monospace;
      font-size: 8pt;
      color: #524E46;
      margin: 12px 0 38px;
    }
    .akta-meterai-spacer { height: 86px; }
    .akta-ttd-garis { border-bottom: 1px solid #191816; width: 80%; margin: 0 auto 6px; }
    .akta-ttd-nama { font-weight: 700; }
    .akta-segel-kaki {
      margin-top: 32px;
      padding-top: 12px;
      border-top: 1px solid #CBC3AE;
      font-family: "IBM Plex Mono", monospace;
      font-size: 8.5pt;
      color: #524E46;
      word-break: break-all;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .akta-lembaran { border: none; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  ${fragment}
</body>
</html>`;
}

export function bangunAktaMarkdown(
  kontrak: DokumenKontrak,
  laporan: LaporanVerifikasi,
  sha256: string
): string {
  const lines: string[] = [];
  lines.push(`# ${kontrak.judul.toUpperCase()}`);
  if (kontrak.nomor) lines.push(`Nomor: ${kontrak.nomor}`);
  lines.push(`Status Audit Formal: ${laporan.sahSecaraFormal ? 'SAH (0 Cacat Logika)' : `TIDAK SAH (${laporan.jumlahCacatLogika} cacat logika)`}`);
  lines.push('');
  lines.push(
    `Pada ${tanggalKeKalimatAkta(kontrak.tanggal)} (${tanggalKeFormatPendek(kontrak.tanggal)}), bertempat di ${kontrak.tempat}, Para Pihak yang bertanda tangan di bawah ini:`
  );
  lines.push('');

  kontrak.pihak.forEach((p, idx) => {
    lines.push(
      `${idx + 1}. **${p.nama}** (Identitas: \`${p.identitas}\`), beralamat di ${p.alamat}, bertindak selaku ${p.peran}, selanjutnya disebut **${p.sebutan.toUpperCase()}**.`
    );
  });
  lines.push('');

  if (kontrak.definisi.length > 0) {
    lines.push('## Definisi dan Nilai Pokok');
    for (const d of kontrak.definisi) {
      lines.push(`- **${pisahkanCamelCase(d.nama)}**: ${deskripsiNilaiAkta(d.nilai)}`);
    }
    lines.push('');
  }

  for (const bh of kontrak.bagiHasil) {
    lines.push(`## Skema Bagi Hasil: ${bh.judul}`);
    for (const cab of bh.cabang) {
      const porsiText = cab.porsi.map((p) => `${pisahkanCamelCase(p.pihak)} ${p.teksAsli}`).join(', ');
      lines.push(`- **Saat ${cab.kondisi}**: ${porsiText}`);
    }
    lines.push('');
  }

  for (const p of kontrak.pasal) {
    lines.push(`## Pasal ${p.nomor} — ${p.judul}`);
    lines.push(`*Keadaan berlaku: ${p.padaKeadaan.join(', ')}*`);
    lines.push('');
    for (const a of p.ayat) {
      lines.push(`${a.nomor}. ${kalimatAyatHukum(kontrak, a)}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push(`Segel Integritas SHA-256 Sumber \`.udg\`: \`${sha256}\``);
  return lines.join('\n');
}
