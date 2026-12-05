import type { DokumenKontrak, LaporanVerifikasi } from '../ast.js';
import {
  bangunAktaFragmentHtml,
  deskripsiNilaiAkta,
  escapeHtml,
  kalimatAyatHukum,
  pisahkanCamelCase
} from './legal-doc-fragment.js';
import { tanggalKeFormatPendek, tanggalKeKalimatAkta } from '../terbilang.js';

export { bangunAktaFragmentHtml, escapeHtml };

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
