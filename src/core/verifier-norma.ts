import type { Diagnostik, DokumenKontrak, RingkasanPihak } from './ast.js';
import { addRational, isOne, rational, rationalToPercentString } from './rational.js';

/**
 * Memeriksa invarian UDG-V005 (bagi hasil), UDG-V006 (ketercapaian keadaan),
 * dan UDG-V007 (norma hukum positif PKWT & ketimpangan kontrak baku).
 */
export function periksaNormaDanBagiHasil(
  kontrak: DokumenKontrak,
  visited: Set<string>,
  diagnostik: Diagnostik[]
): {
  keadaanTerjangkau: string[];
  keadaanTakTerjangkau: string[];
  ringkasanPihak: RingkasanPihak[];
} {
  // ---------------------------------------------------------------------------
  // UDG-V005: PARTITION_MISMATCH (Ketidaklengkapan Partisi Bagi Hasil)
  // ---------------------------------------------------------------------------
  for (const bh of kontrak.bagiHasil) {
    const hasUntung = bh.cabang.some((c) => c.kondisi === 'UNTUNG');
    const hasRugi = bh.cabang.some((c) => c.kondisi === 'RUGI');

    if (hasUntung && !hasRugi) {
      diagnostik.push({
        kode: 'UDG-V005',
        tingkat: 'CACAT_LOGIKA',
        kategori: 'Celah Bagi Hasil',
        pesan: `Blok BAGI_HASIL "${bh.judul}" hanya mengatur pembagian SAAT UNTUNG tanpa mencantumkan skenario SAAT RUGI.`,
        span: bh.span,
        saranPerbaikan: 'Tambahkan blok "SAAT RUGI { ... }" dengan total porsi tepat 100%.'
      });
    }

    for (const cab of bh.cabang) {
      let total = rational(0n, 1n);
      for (const porsi of cab.porsi) {
        total = addRational(total, porsi.rasional);
      }
      if (!isOne(total)) {
        const pers = rationalToPercentString(total);
        diagnostik.push({
          kode: 'UDG-V005',
          tingkat: 'CACAT_LOGIKA',
          kategori: 'Ketidakseimbangan Bagi Hasil',
          pesan: `Jumlah porsi BAGI_HASIL "${bh.judul}" pada kondisi SAAT ${cab.kondisi} bernilai ${pers} (${total.pembilang.toString()}/${total.penyebut.toString()}), seharusnya tepat 100% (1/1).`,
          span: cab.span,
          saranPerbaikan: `Sesuaikan persentase/pecahan pada SAAT ${cab.kondisi} agar seluruh pihak berjumlah tepat 100%.`
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // UDG-V006: UNREACHABLE_STATE (Keadaan / Pasal Mati)
  // ---------------------------------------------------------------------------
  const keadaanTerjangkau = kontrak.daftarKeadaan.filter((s) => visited.has(s));
  const keadaanTakTerjangkau = kontrak.daftarKeadaan.filter((s) => !visited.has(s));

  for (const s of keadaanTakTerjangkau) {
    const pasalMengikat = kontrak.pasal.find((p) => p.padaKeadaan.includes(s));
    diagnostik.push({
      kode: 'UDG-V006',
      tingkat: 'PERINGATAN_NORMA',
      kategori: 'Keadaan Terisolasi',
      pesan: `Keadaan "${s}" tidak dapat dicapai melalui jalur transisi mana pun dari KEADAAN_AWAL "${kontrak.keadaanAwal}".`,
      pasalTerkait: pasalMengikat ? `Pasal ${pasalMengikat.nomor}` : undefined,
      span: pasalMengikat?.span ?? kontrak.keadaanAwalSpan ?? { baris: 1, kolom: 1, awal: 0, akhir: 0 },
      saranPerbaikan: `Tambahkan transisi MENUJU ${s} dari salah satu ayat aktif, atau hapus keadaan "${s}" bila tidak diperlukan.`
    });
  }

  // ---------------------------------------------------------------------------
  // UDG-V007: STATUTORY_HAZARD (Pelanggaran Norma Hukum Positif & Ketimpangan)
  // ---------------------------------------------------------------------------
  const kk = kontrak.ketentuanKhusus;
  if (kontrak.rezim === 'PKWT_PP35_2021') {
    if (kk?.masaPercobaanHari && kk.masaPercobaanHari > 0) {
      diagnostik.push({
        kode: 'UDG-V007',
        tingkat: 'CACAT_LOGIKA',
        kategori: 'Pelanggaran Hukum Positif',
        pesan: `Kontrak PKWT menetapkan masa percobaan ${kk.masaPercobaanHari} hari. Berdasarkan Pasal 58 UU Ketenagakerjaan (PP 35/2021), Perjanjian Kerja Waktu Tertentu dilarang mensyaratkan masa percobaan; klausul ini batal demi hukum.`,
        span: kk.masaPercobaanSpan ?? kk.span,
        saranPerbaikan: 'Ubah menjadi "masa_percobaan: TIDAK_ADA" atau ubah rezim menjadi PKWTT.'
      });
    }
    if (kontrak.durasiKontrak && kontrak.durasiKontrak.totalHari > 5 * 365) {
      diagnostik.push({
        kode: 'UDG-V007',
        tingkat: 'CACAT_LOGIKA',
        kategori: 'Pelanggaran Hukum Positif',
        pesan: `Durasi PKWT (${kontrak.durasiKontrak.jumlah} ${kontrak.durasiKontrak.satuan}) melampaui batas maksimum 5 tahun (60 bulan) menurut Pasal 8 PP No. 35 Tahun 2021.`,
        span: kontrak.durasiKontrak.span,
        saranPerbaikan: 'Sesuaikan total jangka waktu PKWT beserta perpanjangannya agar tidak melebihi 5 tahun.'
      });
    }
    if (kk && kk.kompensasiAkhirAda === false) {
      diagnostik.push({
        kode: 'UDG-V007',
        tingkat: 'CACAT_LOGIKA',
        kategori: 'Pelanggaran Hukum Positif',
        pesan: 'Kontrak PKWT meniadakan uang kompensasi berakhirnya kontrak (kompensasi_akhir: TIDAK_ADA). Menurut Pasal 15 PP No. 35 Tahun 2021, pengusaha wajib memberikan uang kompensasi kepada pekerja PKWT.',
        span: kk.kompensasiAkhirSpan ?? kk.span,
        saranPerbaikan: 'Tetapkan rumus atau nominal kompensasi berakhirnya kontrak pada ketentuan khusus dan pasal penutup.'
      });
    }
  }

  if (kk?.pemberitahuanPutusHari !== undefined && kk.pemberitahuanPutusHari < 7) {
    diagnostik.push({
      kode: 'UDG-V007',
      tingkat: 'PERINGATAN_NORMA',
      kategori: 'Ketimpangan Pemutusan',
      pesan: `Jangka pemberitahuan pemutusan sepihak hanya ${kk.pemberitahuanPutusHari} hari (< 7 hari), berisiko merugikan pihak penerima secara mendadak.`,
      span: kk.pemberitahuanPutusSpan ?? kk.span,
      saranPerbaikan: 'Tetapkan tenggang pemberitahuan tertulis minimal 14–30 hari.'
    });
  }

  // Hitung Ringkasan Kewajiban/Hak per Pihak
  const ringkasanPihak: RingkasanPihak[] = kontrak.pihak.map((pihak) => {
    let jumlahWajib = 0;
    let jumlahWajibBerdenda = 0;
    let jumlahBerhak = 0;
    let jumlahDilarang = 0;

    for (const ps of kontrak.pasal) {
      for (const a of ps.ayat) {
        if (a.pihak !== pihak.id) continue;
        if (a.modalitas === 'WAJIB') {
          jumlahWajib++;
          if (a.sanksi?.denda || a.sanksi?.kompensasi) {
            jumlahWajibBerdenda++;
          }
        } else if (a.modalitas === 'BERHAK') {
          jumlahBerhak++;
        } else if (a.modalitas === 'DILARANG') {
          jumlahDilarang++;
        }
      }
    }

    return {
      id: pihak.id,
      sebutan: pihak.sebutan,
      nama: pihak.nama,
      jumlahWajib,
      jumlahWajibBerdenda,
      jumlahBerhak,
      jumlahDilarang
    };
  });

  if (ringkasanPihak.length >= 2) {
    const maksBerdenda = Math.max(...ringkasanPihak.map((r) => r.jumlahWajibBerdenda));
    const minBerdenda = Math.min(...ringkasanPihak.map((r) => r.jumlahWajibBerdenda));
    if (maksBerdenda >= 3 && minBerdenda === 0) {
      const pihakTerbebani = ringkasanPihak.find((r) => r.jumlahWajibBerdenda === maksBerdenda)!;
      diagnostik.push({
        kode: 'UDG-V007',
        tingkat: 'PERINGATAN_NORMA',
        kategori: 'Ketimpangan Kontrak Baku',
        pesan: `Kontrak berat sebelah: "${pihakTerbebani.sebutan}" memikul ${maksBerdenda} kewajiban berdenda/berkompensasi, sedangkan pihak lawan tidak memikul satu pun kewajiban berdenda.`,
        span: pihakTerbebani.id
          ? kontrak.pihak.find((p) => p.id === pihakTerbebani.id)?.span ?? { baris: 1, kolom: 1, awal: 0, akhir: 0 }
          : { baris: 1, kolom: 1, awal: 0, akhir: 0 },
        saranPerbaikan: 'Tambahkan sanksi atau kompensasi yang seimbang apabila pihak lain melalaikan kewajiban pokoknya.'
      });
    }
  }

  return {
    keadaanTerjangkau,
    keadaanTakTerjangkau,
    ringkasanPihak
  };
}
