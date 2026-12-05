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

export function pisahkanCamelCase(id: string): string {
  return id
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

export function deskripsiNilaiAkta(expr: NilaiEkspresi): string {
  if (expr.jenis === 'RUPIAH') {
    return `${formatRupiah(expr.nilai)} (${rupiahKeTerbilang(expr.nilai)})`;
  }
  if (expr.jenis === 'DURASI') {
    return `${expr.durasi.jumlah} (${angkaKeTerbilang(BigInt(expr.durasi.jumlah))}) ${expr.durasi.satuan}`;
  }
  return expr.teksAsli;
}

export function kalimatAyatHukum(kontrak: DokumenKontrak, ayat: Ayat): string {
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
