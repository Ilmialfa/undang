import type { DokumenKontrak, NilaiEkspresi } from './ast.js';
import { formatRupiah } from './rational.js';
import { parseUndang } from './parser.js';

function formatRpUnderscore(nilai: bigint): string {
  const s = nilai.toString();
  return `Rp ${s.replace(/\B(?=(\d{3})+(?!\d))/g, '_')}`;
}

function formatEkspresi(expr: NilaiEkspresi): string {
  if (expr.refNama) return expr.refNama;
  if (expr.jenis === 'RUPIAH') return formatRpUnderscore(expr.nilai);
  if (expr.jenis === 'PERSEN' || expr.jenis === 'PECAHAN' || expr.jenis === 'ANGKA') {
    return expr.teksAsli;
  }
  if (expr.jenis === 'DURASI') {
    return `${expr.durasi.jumlah} ${expr.durasi.satuan}`;
  }
  if (expr.jenis === 'TEKS') {
    return `"${expr.teks.replace(/"/g, '\\"')}"`;
  }
  return expr.nama;
}

function escStr(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function formatDokumenKontrak(k: DokumenKontrak): string {
  const lines: string[] = [];

  lines.push(`PERJANJIAN "${escStr(k.judul)}"`);
  if (k.nomor) lines.push(`NOMOR "${escStr(k.nomor)}"`);
  lines.push(`TANGGAL ${k.tanggal}`);
  lines.push(`TEMPAT "${escStr(k.tempat)}"`);
  lines.push(`REZIM ${k.rezim}`);
  if (k.durasiKontrak) {
    lines.push(`DURASI ${k.durasiKontrak.jumlah} ${k.durasiKontrak.satuan}`);
  }
  lines.push('');

  for (const p of k.pihak) {
    lines.push(`PIHAK ${p.id} SEBAGAI "${escStr(p.sebutan)}" {`);
    lines.push(`  nama: "${escStr(p.nama)}",`);
    lines.push(`  identitas: "${escStr(p.identitas)}",`);
    lines.push(`  alamat: "${escStr(p.alamat)}",`);
    lines.push(`  peran: "${escStr(p.peran)}"`);
    lines.push('}');
    lines.push('');
  }

  if (k.definisi.length > 0) {
    lines.push('DEFINISI {');
    for (const d of k.definisi) {
      let valStr: string;
      if (d.nilai.jenis === 'RUPIAH') {
        valStr = formatRpUnderscore(d.nilai.nilai);
      } else if (d.nilai.jenis === 'PERSEN' || d.nilai.jenis === 'PECAHAN' || d.nilai.jenis === 'ANGKA') {
        valStr = d.nilai.teksAsli;
      } else if (d.nilai.jenis === 'DURASI') {
        valStr = `${d.nilai.durasi.jumlah} ${d.nilai.durasi.satuan}`;
      } else if (d.nilai.jenis === 'TEKS') {
        valStr = `"${escStr(d.nilai.teks)}"`;
      } else {
        valStr = d.nilai.nama;
      }
      lines.push(`  ${d.nama} = ${valStr}`);
    }
    lines.push('}');
    lines.push('');
  }

  lines.push(`KEADAAN_AWAL ${k.keadaanAwal}`);
  lines.push(`KEADAAN ${k.daftarKeadaan.join(', ')}`);
  if (k.keadaanAkhir.length > 0) {
    lines.push(`KEADAAN_AKHIR ${k.keadaanAkhir.join(', ')}`);
  }
  lines.push('');

  if (k.ketentuanKhusus) {
    const kk = k.ketentuanKhusus;
    lines.push('KETENTUAN_KHUSUS {');
    if (kk.masaPercobaanHari !== undefined) {
      lines.push(
        kk.masaPercobaanHari === 0
          ? '  masa_percobaan: TIDAK_ADA,'
          : `  masa_percobaan: ${kk.masaPercobaanHari} hari,`
      );
    }
    if (kk.kompensasiAkhirAda !== undefined) {
      if (!kk.kompensasiAkhirAda) {
        lines.push('  kompensasi_akhir: TIDAK_ADA,');
      } else if (kk.kompensasiAkhirNominal !== undefined) {
        lines.push(`  kompensasi_akhir: ${formatRpUnderscore(kk.kompensasiAkhirNominal)},`);
      } else {
        lines.push('  kompensasi_akhir: ADA,');
      }
    }
    if (kk.pemberitahuanPutusHari !== undefined) {
      lines.push(`  pemberitahuan_putus_sepihak: ${kk.pemberitahuanPutusHari} hari`);
    }
    lines.push('}');
    lines.push('');
  }

  for (const bh of k.bagiHasil) {
    lines.push(`BAGI_HASIL "${escStr(bh.judul)}" {`);
    for (const cab of bh.cabang) {
      lines.push(`  SAAT ${cab.kondisi} {`);
      cab.porsi.forEach((p, idx) => {
        const comma = idx < cab.porsi.length - 1 ? ',' : '';
        lines.push(`    ${p.pihak}: ${p.teksAsli}${comma}`);
      });
      lines.push('  }');
    }
    lines.push('}');
    lines.push('');
  }

  for (const p of k.pasal) {
    lines.push(`PASAL ${p.nomor} "${escStr(p.judul)}" PADA ${p.padaKeadaan.join(', ')} {`);
    for (let idx = 0; idx < p.ayat.length; idx++) {
      const a = p.ayat[idx]!;
      lines.push(`  AYAT ${a.nomor}:`);
      if (a.setelah) {
        lines.push(`    SETELAH ${a.setelah}`);
      }
      const argPart = a.argumen ? `(${formatEkspresi(a.argumen)})` : '';
      lines.push(`    ${a.modalitas} ${a.pihak} ${a.polaritas} ${a.aksi}${argPart}`);
      if (a.durasi && a.durasiAkhir) {
        lines.push(
          `    RENTANG ${a.durasi.jumlah} ${a.durasi.satuan} SAMPAI ${a.durasiAkhir.jumlah} ${a.durasiAkhir.satuan}`
        );
      } else if (a.durasi) {
        lines.push(`    DALAM ${a.durasi.jumlah} ${a.durasi.satuan}`);
      }
      if (a.narasi) {
        lines.push(`    NARASI "${escStr(a.narasi)}"`);
      }
      if (a.menuju) {
        lines.push(`    MENUJU ${a.menuju}`);
      }
      if (a.sanksi) {
        lines.push('    APABILA DILANGGAR:');
        if (a.sanksi.denda) {
          let dendaLine = `      DENDA ${formatEkspresi(a.sanksi.denda)}`;
          if (a.sanksi.dendaPerSatuan) {
            dendaLine += ` PER ${a.sanksi.dendaPerSatuan}`;
          }
          if (a.sanksi.dendaMaksimum) {
            dendaLine += ` MAKSIMUM ${formatEkspresi(a.sanksi.dendaMaksimum)}`;
          }
          lines.push(dendaLine);
        }
        if (a.sanksi.kompensasi) {
          lines.push(`      KOMPENSASI ${formatEkspresi(a.sanksi.kompensasi)}`);
        }
        if (a.sanksi.tenggang) {
          lines.push(`      TENGGANG ${a.sanksi.tenggang.jumlah} ${a.sanksi.tenggang.satuan}`);
        }
        if (a.sanksi.menuju) {
          lines.push(`      MENUJU ${a.sanksi.menuju}`);
        }
        if (a.sanksi.catatan) {
          lines.push(`      CATATAN "${escStr(a.sanksi.catatan)}"`);
        }
      }
      if (idx < p.ayat.length - 1) {
        lines.push('');
      }
    }
    lines.push('}');
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

export function formatKodeUndang(source: string): string {
  const parsed = parseUndang(source);
  const hasSyntaxError = parsed.diagnostik.some((d) => d.tingkat === 'GALAT_SINTAKS');
  if (hasSyntaxError) {
    return source;
  }
  return formatDokumenKontrak(parsed.kontrak);
}

export function formatNilaiUntukManusia(expr: NilaiEkspresi): string {
  if (expr.jenis === 'RUPIAH') return formatRupiah(expr.nilai);
  if (expr.jenis === 'DURASI') return `${expr.durasi.jumlah} ${expr.durasi.satuan}`;
  return expr.teksAsli;
}
