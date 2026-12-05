import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  bangunAktaDokumenHtmlUtuh,
  bangunAktaMarkdown,
  bangunGrafSVG,
  bangunKalenderICS,
  formatKodeUndang,
  kompilasiDanPeriksa
} from '../core/index.js';
import { PRESET_KONTRAK } from '../presets/index.js';

const VERSI = '1.0.0';

function cetakBantuan(): void {
  console.log(`UNDANG v${VERSI} — Bahasa Spesifikasi Formal & Pemeriksa Model Kontrak Hukum (.udg)
Pencipta: M. Ilmi Alfaridzi (@Ilmialfa)

PENGGUNAAN:
  undang periksa <berkas.udg>
      Memeriksa sintaks, 7 invarian logika deontik, dan menampilkan jalur bukti sengketa.
      Kode keluar: 0 bila sah secara formal, 1 bila ditemukan galat sintaks atau cacat logika.

  undang cetak <berkas.udg> --format <html|md|ics|svg|json> [-o <berkas_keluaran>]
      Mengompilasi sumber .udg menjadi Akta HTML siap cetak A4, Markdown, Kalender .ics,
      Diagram Keadaan .svg, atau Laporan Audit JSON.

  undang rapikan <berkas.udg> [--tulis]
      Merapikan indentasi dan struktur penulisan berkas .udg secara deterministik.

  undang contoh [--keluar <folder>]
      Menampilkan daftar contoh kontrak nyata atau menyalinnya ke folder kerja.

  undang --versi | --bantuan
      Menampilkan versi atau panduan ini.`);
}

function bacaBerkas(targetPath: string): string {
  const fullPath = resolve(process.cwd(), targetPath);
  return readFileSync(fullPath, 'utf8');
}

function tulisKeluaran(outputPath: string, konten: string): void {
  const fullPath = resolve(process.cwd(), outputPath);
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, konten, 'utf8');
}

export function jalankanCli(argv: string[]): number {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--bantuan') || args.includes('-h') || args.includes('--help')) {
    cetakBantuan();
    return 0;
  }

  if (args.includes('--versi') || args.includes('-v')) {
    console.log(`undang v${VERSI}`);
    return 0;
  }

  const sub = args[0]!;

  if (sub === 'contoh') {
    const outIdx = args.indexOf('--keluar');
    if (outIdx !== -1 && args[outIdx + 1]) {
      const folder = resolve(process.cwd(), args[outIdx + 1]!);
      mkdirSync(folder, { recursive: true });
      for (const p of PRESET_KONTRAK) {
        writeFileSync(resolve(folder, p.namaBerkas), p.kode, 'utf8');
      }
      console.log(`Berhasil menyalin ${PRESET_KONTRAK.length} berkas contoh ke: ${folder}`);
      return 0;
    }
    console.log('Daftar Contoh Kontrak Nyata UNDANG (.udg):');
    for (const p of PRESET_KONTRAK) {
      console.log(`  - ${p.namaBerkas.padEnd(32)} [${p.statusHarapan}] ${p.judulSingkat}`);
    }
    return 0;
  }

  const fileArg = args[1];
  if (!fileArg) {
    console.error(`Kesalahan: Sub-perintah "${sub}" memerlukan argumen berkas .udg.`);
    return 1;
  }

  let sumber: string;
  try {
    sumber = bacaBerkas(fileArg);
  } catch (err) {
    console.error(`Gagal membaca berkas "${fileArg}": ${(err as Error).message}`);
    return 1;
  }

  if (sub === 'rapikan') {
    const rapi = formatKodeUndang(sumber);
    if (args.includes('--tulis') || args.includes('-w')) {
      tulisKeluaran(fileArg, rapi);
      console.log(`Berkas "${fileArg}" telah dirapikan.`);
    } else {
      process.stdout.write(rapi);
    }
    return 0;
  }

  const hasil = kompilasiDanPeriksa(sumber);

  if (sub === 'periksa') {
    const { kontrak, laporan, sha256, waktuKompilasiMs } = hasil;
    console.log(`BERKAS  : ${fileArg}`);
    console.log(`JUDUL   : ${kontrak.judul}`);
    console.log(`REZIM   : ${kontrak.rezim}`);
    console.log(`SHA-256 : ${sha256}`);
    console.log(`WAKTU   : ${waktuKompilasiMs} ms`);
    console.log('------------------------------------------------------------------------');

    if (laporan.sahSecaraFormal) {
      console.log(`STATUS  : SAH SECARA FORMAL (0 cacat logika, ${laporan.jumlahPeringatanNorma} peringatan norma)`);
    } else {
      console.log(
        `STATUS  : TIDAK SAH (${laporan.jumlahGalatSintaks} galat sintaks, ${laporan.jumlahCacatLogika} cacat logika, ${laporan.jumlahPeringatanNorma} peringatan norma)`
      );
    }

    if (laporan.diagnostik.length > 0) {
      console.log('');
      for (const d of laporan.diagnostik) {
        console.log(`[${d.kode}] (${d.tingkat}) Baris ${d.span.baris}:${d.span.kolom} — ${d.kategori}`);
        console.log(`  Pesan : ${d.pesan}`);
        if (d.jejakSengketa && d.jejakSengketa.length > 0) {
          console.log('  Jalur Bukti Sengketa:');
          for (const step of d.jejakSengketa) {
            console.log(`    ${step.urutan}. [${step.keadaan}] ${step.tindakan} — ${step.keterangan}`);
          }
        }
        if (d.saranPerbaikan) {
          console.log(`  Saran : ${d.saranPerbaikan}`);
        }
        console.log('');
      }
    }

    return laporan.sahSecaraFormal ? 0 : 1;
  }

  if (sub === 'cetak') {
    const fmtIdx = args.indexOf('--format');
    const format = (fmtIdx !== -1 ? args[fmtIdx + 1] : 'html')?.toLowerCase() ?? 'html';
    const outIdx = args.indexOf('-o');
    const outPath = outIdx !== -1 ? args[outIdx + 1] : undefined;

    let keluaran = '';
    if (format === 'html') {
      keluaran = bangunAktaDokumenHtmlUtuh(hasil.kontrak, hasil.laporan, hasil.sha256);
    } else if (format === 'md' || format === 'markdown') {
      keluaran = bangunAktaMarkdown(hasil.kontrak, hasil.laporan, hasil.sha256);
    } else if (format === 'ics') {
      keluaran = bangunKalenderICS(hasil.kontrak, hasil.sha256);
    } else if (format === 'svg') {
      keluaran = bangunGrafSVG(hasil.kontrak, hasil.laporan);
    } else if (format === 'json') {
      keluaran = JSON.stringify(
        hasil,
        (_k, v) => (typeof v === 'bigint' ? v.toString() : v),
        2
      );
    } else {
      console.error(`Format "${format}" tidak didukung. Pilihan: html, md, ics, svg, json.`);
      return 1;
    }

    if (outPath) {
      tulisKeluaran(outPath, keluaran);
      console.log(`Keluaran berformat ${format.toUpperCase()} ditulis ke "${outPath}".`);
    } else {
      process.stdout.write(keluaran);
    }
    return 0;
  }

  console.error(`Sub-perintah "${sub}" tidak dikenali. Jalankan "undang --bantuan".`);
  return 1;
}

const isDirectEntry =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]?.endsWith('main.js'));

if (isDirectEntry) {
  const code = jalankanCli(process.argv);
  if (code !== 0) {
    process.exitCode = code;
  }
}
