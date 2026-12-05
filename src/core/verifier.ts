import type {
  Ayat,
  Diagnostik,
  DokumenKontrak,
  LaporanVerifikasi,
  LangkahJejak,
  Pasal,
  RingkasanPihak
} from './ast.js';
import { addRational, isOne, rational, rationalToPercentString } from './rational.js';

interface AyatAktif {
  readonly pasal: Pasal;
  readonly ayat: Ayat;
  readonly keadaan: string;
}

function jendelaBeririsan(a: Ayat, b: Ayat): boolean {
  const start = Math.max(a.mulaiHari, b.mulaiHari);
  const end = Math.min(a.akhirHari, b.akhirHari);
  return start <= end;
}

function cekKonflikModalitas(a: Ayat, b: Ayat): string | null {
  if (a.pihak !== b.pihak || a.aksi !== b.aksi) {
    return null;
  }
  // Pasangan modalitas/polaritas yang saling bertabrakan
  // 1) WAJIB LAKUKAN X vs DILARANG LAKUKAN X
  if (
    (a.modalitas === 'WAJIB' && a.polaritas === 'LAKUKAN' && b.modalitas === 'DILARANG' && b.polaritas === 'LAKUKAN') ||
    (b.modalitas === 'WAJIB' && b.polaritas === 'LAKUKAN' && a.modalitas === 'DILARANG' && a.polaritas === 'LAKUKAN')
  ) {
    return `Subjek "${a.pihak}" diwajibkan sekaligus dilarang melakukan "${a.aksi}" dalam waktu yang beririsan.`;
  }

  // 2) WAJIB LAKUKAN X vs BERHAK TOLAK/TAHAN X
  if (
    (a.modalitas === 'WAJIB' && a.polaritas === 'LAKUKAN' && b.modalitas === 'BERHAK' && (b.polaritas === 'TOLAK' || b.polaritas === 'TAHAN')) ||
    (b.modalitas === 'WAJIB' && b.polaritas === 'LAKUKAN' && a.modalitas === 'BERHAK' && (a.polaritas === 'TOLAK' || a.polaritas === 'TAHAN'))
  ) {
    return `Subjek "${a.pihak}" diwajibkan melakukan "${a.aksi}" (batas ${a.akhirHari} hari), tetapi sekaligus diberi hak menolak/menahan "${a.aksi}" (hingga ${b.akhirHari} hari).`;
  }

  // 3) Dua kewajiban untuk aksi yang sama pada pihak sama dengan tenggat berbeda pada keadaan sama
  if (
    a.modalitas === 'WAJIB' &&
    b.modalitas === 'WAJIB' &&
    a.polaritas === b.polaritas &&
    a.akhirHari !== b.akhirHari
  ) {
    return `Kewajiban ganda untuk "${a.pihak}" melakukan "${a.aksi}" dengan batas waktu bertentangan (${a.akhirHari} hari vs ${b.akhirHari} hari).`;
  }

  return null;
}

export function verifikasiKontrak(
  kontrak: DokumenKontrak,
  galatSintaksAwal: readonly Diagnostik[] = []
): LaporanVerifikasi {
  const diagnostik: Diagnostik[] = [...galatSintaksAwal];

  // Bangun peta semua ayat aktif per keadaan
  const ayatPerKeadaan = new Map<string, AyatAktif[]>();
  const semuaAyat: AyatAktif[] = [];

  for (const s of kontrak.daftarKeadaan) {
    ayatPerKeadaan.set(s, []);
  }

  for (const p of kontrak.pasal) {
    for (const s of p.padaKeadaan) {
      const list = ayatPerKeadaan.get(s) ?? [];
      for (const a of p.ayat) {
        const entry: AyatAktif = { pasal: p, ayat: a, keadaan: s };
        list.push(entry);
        semuaAyat.push(entry);
      }
      ayatPerKeadaan.set(s, list);
    }
  }

  // Hitung ketercapaian keadaan dari KEADAAN_AWAL (BFS State-Space Exploration)
  const parentMap = new Map<string, { dari: string; keterangan: string }>();
  const visited = new Set<string>();
  const queue: string[] = [];

  if (kontrak.keadaanAwal) {
    visited.add(kontrak.keadaanAwal);
    queue.push(kontrak.keadaanAwal);
  }

  let totalTransisiSah = 0;
  let totalTransisiSanksi = 0;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const list = ayatPerKeadaan.get(cur) ?? [];
    for (const item of list) {
      const tujuan = item.ayat.menuju;
      if (tujuan) {
        totalTransisiSah++;
        if (!visited.has(tujuan)) {
          visited.add(tujuan);
          parentMap.set(tujuan, {
            dari: cur,
            keterangan: `Pasal ${item.pasal.nomor} Ayat ${item.ayat.nomor}: ${item.ayat.pihak} ${item.ayat.modalitas} ${item.ayat.polaritas} ${item.ayat.aksi}`
          });
          queue.push(tujuan);
        }
      }
      const tujuanSanksi = item.ayat.sanksi?.menuju;
      if (tujuanSanksi) {
        totalTransisiSanksi++;
        if (!visited.has(tujuanSanksi)) {
          visited.add(tujuanSanksi);
          parentMap.set(tujuanSanksi, {
            dari: cur,
            keterangan: `Pelanggaran Pasal ${item.pasal.nomor} Ayat ${item.ayat.nomor} (${item.ayat.aksi})`
          });
          queue.push(tujuanSanksi);
        }
      }
    }
  }

  const buatJejakMenuju = (targetKeadaan: string): LangkahJejak[] => {
    const rantai: { keadaan: string; keterangan: string }[] = [];
    let cursor: string | undefined = targetKeadaan;
    let guard = 0;
    while (cursor && guard < 32) {
      const info = parentMap.get(cursor);
      if (!info) {
        rantai.unshift({
          keadaan: cursor,
          keterangan: cursor === kontrak.keadaanAwal ? 'Kontrak ditandatangani dan mulai berlaku.' : 'Titik awal.'
        });
        break;
      }
      rantai.unshift({ keadaan: cursor, keterangan: info.keterangan });
      cursor = info.dari;
      guard++;
    }
    return rantai.map((step, i) => ({
      urutan: i + 1,
      keadaan: step.keadaan,
      pelaku: 'Sistem/Para Pihak',
      tindakan: i === 0 ? 'Inisiasi Keadaan Awal' : `Transisi ke ${step.keadaan}`,
      keterangan: step.keterangan
    }));
  };

  // ---------------------------------------------------------------------------
  // UDG-V001: DEONTIC_CONFLICT (Kontradiksi Modalitas Antar-Ayat)
  // ---------------------------------------------------------------------------
  for (const [keadaan, list] of ayatPerKeadaan.entries()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const x = list[i]!;
        const y = list[j]!;
        if (!jendelaBeririsan(x.ayat, y.ayat)) {
          continue;
        }
        const alasan = cekKonflikModalitas(x.ayat, y.ayat);
        if (alasan) {
          const jejakDasar = buatJejakMenuju(keadaan);
          const langkahKonflik: LangkahJejak[] = [
            ...jejakDasar,
            {
              urutan: jejakDasar.length + 1,
              keadaan,
              pelaku: x.ayat.pihak,
              tindakan: `Pasal ${x.pasal.nomor} Ayat ${x.ayat.nomor} vs Pasal ${y.pasal.nomor} Ayat ${y.ayat.nomor}`,
              keterangan: alasan
            }
          ];
          diagnostik.push({
            kode: 'UDG-V001',
            tingkat: 'CACAT_LOGIKA',
            kategori: 'Kontradiksi Deontik',
            pesan: `Konflik pada keadaan "${keadaan}": Pasal ${x.pasal.nomor} Ayat ${x.ayat.nomor} bertabrakan dengan Pasal ${y.pasal.nomor} Ayat ${y.ayat.nomor}. ${alasan}`,
            pasalTerkait: `Pasal ${x.pasal.nomor}:${x.ayat.nomor} & Pasal ${y.pasal.nomor}:${y.ayat.nomor}`,
            span: y.ayat.span,
            jejakSengketa: langkahKonflik,
            saranPerbaikan: `Selaraskan modalitas atau pisahkan batas hari pada Pasal ${x.pasal.nomor} Ayat ${x.ayat.nomor} dan Pasal ${y.pasal.nomor} Ayat ${y.ayat.nomor} agar tidak bertabrakan.`
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // UDG-V002: CIRCULAR_PREREQUISITE (Kebuntuan Prasyarat Melingkar / Deadlock)
  // ---------------------------------------------------------------------------
  const aksiToItem = new Map<string, AyatAktif>();
  for (const item of semuaAyat) {
    if (!aksiToItem.has(item.ayat.aksi)) {
      aksiToItem.set(item.ayat.aksi, item);
    }
  }

  const adj = new Map<string, Set<string>>();
  for (const item of semuaAyat) {
    if (item.ayat.setelah) {
      const deps = adj.get(item.ayat.aksi) ?? new Set<string>();
      deps.add(item.ayat.setelah);
      adj.set(item.ayat.aksi, deps);
    }
  }

  const color = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];
  const reportedCycles = new Set<string>();

  const dfsCycle = (u: string): void => {
    color.set(u, 1);
    stack.push(u);
    const deps = adj.get(u);
    if (deps) {
      for (const v of deps) {
        const c = color.get(v) ?? 0;
        if (c === 1) {
          const idx = stack.indexOf(v);
          const cycle = [...stack.slice(idx), v];
          const signature = [...cycle].sort().join('>');
          if (!reportedCycles.has(signature)) {
            reportedCycles.add(signature);
            const anchor = aksiToItem.get(u) ?? aksiToItem.get(v);
            const jejak: LangkahJejak[] = cycle.map((act, k) => {
              const info = aksiToItem.get(act);
              return {
                urutan: k + 1,
                keadaan: info?.keadaan ?? kontrak.keadaanAwal,
                pelaku: info?.ayat.pihak ?? '-',
                tindakan: `Menunggu prasyarat ${act}`,
                keterangan: info
                  ? `Pasal ${info.pasal.nomor} Ayat ${info.ayat.nomor}: "${act}" baru bisa dijalankan SETELAH "${info.ayat.setelah ?? '-'}"`
                  : `Ketergantungan melingkar pada "${act}".`
              };
            });
            diagnostik.push({
              kode: 'UDG-V002',
              tingkat: 'CACAT_LOGIKA',
              kategori: 'Kebuntuan (Deadlock)',
              pesan: `Kebuntuan prasyarat melingkar terdeteksi: ${cycle.join(' -> ')}. Tidak satu pun pihak dapat memulai kewajibannya secara sah.`,
              pasalTerkait: anchor ? `Pasal ${anchor.pasal.nomor}:${anchor.ayat.nomor}` : undefined,
              span: anchor?.ayat.setelahSpan ?? anchor?.ayat.span ?? { baris: 1, kolom: 1, awal: 0, akhir: 0 },
              jejakSengketa: jejak,
              saranPerbaikan: `Cabut salah satu ketergantungan "SETELAH ..." dalam rantai (${cycle.join(' -> ')}) atau tetapkan urutan eksekusi pertama secara tegas (misal melalui rekening penampung/escrow).`
            });
          }
        } else if (c === 0) {
          dfsCycle(v);
        }
      }
    }
    stack.pop();
    color.set(u, 2);
  };

  for (const node of adj.keys()) {
    if ((color.get(node) ?? 0) === 0) {
      dfsCycle(node);
    }
  }

  // ---------------------------------------------------------------------------
  // UDG-V003: DANGLING_OBLIGATION & UDG-V004: UNBOUNDED_PENALTY
  // ---------------------------------------------------------------------------
  for (const p of kontrak.pasal) {
    for (const a of p.ayat) {
      if (a.modalitas === 'WAJIB' && a.durasi && !a.sanksi) {
        const keadaanRef = p.padaKeadaan[0] ?? kontrak.keadaanAwal;
        const jejakBase = buatJejakMenuju(keadaanRef);
        diagnostik.push({
          kode: 'UDG-V003',
          tingkat: 'CACAT_LOGIKA',
          kategori: 'Kewajiban Menggantung',
          pesan: `Pasal ${p.nomor} Ayat ${a.nomor} mewajibkan "${a.pihak}" melakukan "${a.aksi}" dalam ${a.durasi.jumlah} ${a.durasi.satuan}, tetapi tidak menetapkan blok "APABILA DILANGGAR:". Akibat hukum saat tenggat terlampaui tidak terdefinisi.`,
          pasalTerkait: `Pasal ${p.nomor}:${a.nomor}`,
          span: a.span,
          jejakSengketa: [
            ...jejakBase,
            {
              urutan: jejakBase.length + 1,
              keadaan: keadaanRef,
              pelaku: a.pihak,
              tindakan: `Melewati tenggat ${a.akhirHari} hari tanpa "${a.aksi}"`,
              keterangan: 'Kontrak tidak memiliki cabang status hukum berikutnya (menggantung tanpa kepastian).'
            }
          ],
          saranPerbaikan: `Tambahkan blok "APABILA DILANGGAR: TENGGANG 7 hari MENUJU ... CATATAN \"...\"" di akhir Pasal ${p.nomor} Ayat ${a.nomor}.`
        });
      }

      if (a.sanksi && a.sanksi.denda && a.sanksi.dendaPerSatuan && !a.sanksi.dendaMaksimum) {
        const keadaanRef = p.padaKeadaan[0] ?? kontrak.keadaanAwal;
        const jejakBase = buatJejakMenuju(keadaanRef);
        diagnostik.push({
          kode: 'UDG-V004',
          tingkat: 'CACAT_LOGIKA',
          kategori: 'Denda Tanpa Batas',
          pesan: `Pasal ${p.nomor} Ayat ${a.nomor} membebankan denda berkala (${a.sanksi.denda.teksAsli} PER ${a.sanksi.dendaPerSatuan}) tanpa batas plafon MAKSIMUM. Dalam keterlambatan jangka panjang, denda dapat melampaui nilai pokok perjanjian secara tak terbatas.`,
          pasalTerkait: `Pasal ${p.nomor}:${a.nomor}`,
          span: a.sanksi.span,
          jejakSengketa: [
            ...jejakBase,
            {
              urutan: jejakBase.length + 1,
              keadaan: keadaanRef,
              pelaku: a.pihak,
              tindakan: `Terlambat memenuhi "${a.aksi}" selama 365 hari`,
              keterangan: `Denda "${a.sanksi.denda.teksAsli} per ${a.sanksi.dendaPerSatuan}" terus bertambah tanpa batas atas.`
            }
          ],
          saranPerbaikan: `Tambahkan "MAKSIMUM <NominalAtauPersen>" pada klausa DENDA Pasal ${p.nomor} Ayat ${a.nomor} (misalnya MAKSIMUM 10% atau plafon Rupiah tertentu).`
        });
      }
    }
  }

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
        span: pihakTerbebani.id ? (kontrak.pihak.find((p) => p.id === pihakTerbebani.id)?.span ?? { baris: 1, kolom: 1, awal: 0, akhir: 0 }) : { baris: 1, kolom: 1, awal: 0, akhir: 0 },
        saranPerbaikan: 'Tambahkan sanksi atau kompensasi yang seimbang apabila pihak lain melalaikan kewajiban pokoknya.'
      });
    }
  }

  const jumlahGalatSintaks = diagnostik.filter((d) => d.tingkat === 'GALAT_SINTAKS').length;
  const jumlahCacatLogika = diagnostik.filter((d) => d.tingkat === 'CACAT_LOGIKA').length;
  const jumlahPeringatanNorma = diagnostik.filter((d) => d.tingkat === 'PERINGATAN_NORMA').length;

  return {
    sahSecaraFormal: jumlahGalatSintaks === 0 && jumlahCacatLogika === 0,
    jumlahGalatSintaks,
    jumlahCacatLogika,
    jumlahPeringatanNorma,
    diagnostik,
    keadaanTerjangkau,
    keadaanTakTerjangkau,
    ringkasanPihak,
    totalTransisiSah,
    totalTransisiSanksi
  };
}
