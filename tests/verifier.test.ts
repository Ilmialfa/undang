import test from 'node:test';
import assert from 'node:assert/strict';
import { kompilasiDanPeriksa } from '../src/core/index.js';
import { PRESET_KONTRAK } from '../src/presets/index.js';

const HEADER_MINIMAL = `PERJANJIAN "Kontrak Uji"
TANGGAL 2026-12-05
TEMPAT "Siak"
PIHAK P1 SEBAGAI "Pihak Pertama" { nama: "Ali", identitas: "1", alamat: "Siak", peran: "Pemilik" }
PIHAK P2 SEBAGAI "Pihak Kedua" { nama: "Budi", identitas: "2", alamat: "Siak", peran: "Penyewa" }
`;

test('Preset bercacat vs preset sah menghasilkan putusan yang tepat', () => {
  for (const preset of PRESET_KONTRAK) {
    const hasil = kompilasiDanPeriksa(preset.kode);
    if (preset.statusHarapan === 'SAH') {
      assert.equal(
        hasil.laporan.sahSecaraFormal,
        true,
        `Preset sah ${preset.id} justru dianggap bercacat: ${hasil.laporan.diagnostik.map((d) => d.pesan).join('; ')}`
      );
    } else {
      assert.equal(
        hasil.laporan.sahSecaraFormal,
        false,
        `Preset bercacat ${preset.id} lolos tanpa cacat!`
      );
    }
    if (preset.kodePerbaikan) {
      const diperbaiki = kompilasiDanPeriksa(preset.kodePerbaikan);
      assert.equal(
        diperbaiki.laporan.sahSecaraFormal,
        true,
        `Versi perbaikan ${preset.id} harus sah 100%: ${diperbaiki.laporan.diagnostik.map((d) => d.pesan).join('; ')}`
      );
    }
  }
});

test('UDG-V001 mendeteksi konflik WAJIB vs DILARANG serta WAJIB vs BERHAK TAHAN lengkap dengan Counterexample Trace', () => {
  const konflik = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai, Sengketa
PASAL 1 "Konflik" PADA Aktif {
  AYAT 1:
    WAJIB P2 LAKUKAN KosongkanTempat
    DALAM 7 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Sengketa
  AYAT 2:
    DILARANG P2 LAKUKAN KosongkanTempat
    DALAM 14 hari
}`;
  const hasil = kompilasiDanPeriksa(konflik);
  const temuan = hasil.laporan.diagnostik.find((d) => d.kode === 'UDG-V001');
  assert.ok(temuan, 'Harus mendeteksi UDG-V001');
  assert.ok((temuan.jejakSengketa?.length ?? 0) >= 2);
});

test('UDG-V002 mendeteksi siklus prasyarat melingkar 3 arah lintas pasal', () => {
  const deadlock = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai, Gagal
PASAL 1 "Rantai A-B" PADA Aktif {
  AYAT 1:
    SETELAH AksiC
    WAJIB P1 LAKUKAN AksiA
    DALAM 5 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Gagal
  AYAT 2:
    SETELAH AksiA
    WAJIB P2 LAKUKAN AksiB
    DALAM 5 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Gagal
}
PASAL 2 "Rantai C" PADA Aktif {
  AYAT 1:
    SETELAH AksiB
    WAJIB P1 LAKUKAN AksiC
    DALAM 5 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Gagal
}`;
  const hasil = kompilasiDanPeriksa(deadlock);
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V002'));
});

test('UDG-V003 mendeteksi kewajiban WAJIB berbatas waktu tanpa APABILA DILANGGAR', () => {
  const gantung = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai
PASAL 1 "Gantung" PADA Aktif {
  AYAT 1:
    WAJIB P1 LAKUKAN SerahkanBarang
    DALAM 7 hari
    MENUJU Selesai
}`;
  const hasil = kompilasiDanPeriksa(gantung);
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V003'));
});

test('UDG-V004 mendeteksi denda harian tanpa plafon MAKSIMUM', () => {
  const tanpaPlafon = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai, Sengketa
PASAL 1 "Denda" PADA Aktif {
  AYAT 1:
    WAJIB P2 LAKUKAN Bayar
    DALAM 7 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      DENDA 2% PER hari
      MENUJU Sengketa
}`;
  const hasil = kompilasiDanPeriksa(tanpaPlafon);
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V004'));
});

test('UDG-V005 mendeteksi partisi bagi hasil tidak 100% dan absennya skenario SAAT RUGI', () => {
  const salahBagi = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai
BAGI_HASIL "Usaha" {
  SAAT UNTUNG { P1: 50%, P2: 40% }
}`;
  const hasil = kompilasiDanPeriksa(salahBagi);
  const v005 = hasil.laporan.diagnostik.filter((d) => d.kode === 'UDG-V005');
  assert.equal(v005.length, 2);
});

test('UDG-V006 mendeteksi keadaan terisolasi yang tak terjangkau dari KEADAAN_AWAL', () => {
  const orphan = `${HEADER_MINIMAL}
KEADAAN_AWAL Mulai
KEADAAN Mulai, Selesai, RuangHantu
PASAL 1 "Utama" PADA Mulai {
  AYAT 1:
    WAJIB P1 LAKUKAN MulaiUsaha
    DALAM 3 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Selesai
}`;
  const hasil = kompilasiDanPeriksa(orphan);
  assert.ok(hasil.laporan.keadaanTakTerjangkau.includes('RuangHantu'));
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V006'));
});

test('UDG-V007 mendeteksi pelanggaran PKWT PP 35/2021 (durasi > 5 tahun, percobaan, tanpa kompensasi) & ketimpangan sepihak', () => {
  const pkwtSalah = `PERJANJIAN "PKWT Ilegal"
TANGGAL 2026-12-05
TEMPAT "Pekanbaru"
REZIM PKWT_PP35_2021
DURASI 72 bulan
PIHAK Bos SEBAGAI "Pengusaha" { nama: "PT X" }
PIHAK Staf SEBAGAI "Pekerja" { nama: "Andi" }
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai, Putus
KETENTUAN_KHUSUS {
  masa_percobaan: 60 hari,
  kompensasi_akhir: TIDAK_ADA,
  pemberitahuan_putus_sepihak: 2 hari
}
PASAL 1 "Beban" PADA Aktif {
  AYAT 1: WAJIB Staf LAKUKAN TugasA DALAM 10 hari MENUJU Selesai APABILA DILANGGAR: KOMPENSASI Rp 100_000 MENUJU Putus
  AYAT 2: WAJIB Staf LAKUKAN TugasB DALAM 20 hari MENUJU Selesai APABILA DILANGGAR: KOMPENSASI Rp 100_000 MENUJU Putus
  AYAT 3: WAJIB Staf LAKUKAN TugasC DALAM 30 hari MENUJU Selesai APABILA DILANGGAR: KOMPENSASI Rp 100_000 MENUJU Putus
}`;
  const hasil = kompilasiDanPeriksa(pkwtSalah);
  const v007 = hasil.laporan.diagnostik.filter((d) => d.kode === 'UDG-V007');
  assert.ok(v007.length >= 4);
});

test('UDG-V001 tidak memicu alarm palsu ketika rentang waktu dua ayat pada keadaan sama tidak beririsan', () => {
  const aman = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai
PASAL 1 "Terpisah Waktu" PADA Aktif {
  AYAT 1:
    BERHAK P2 TAHAN KosongkanTempat
    RENTANG 1 hari SAMPAI 7 hari
  AYAT 2:
    WAJIB P2 LAKUKAN KosongkanTempat
    RENTANG 8 hari SAMPAI 14 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Selesai
}`;
  const hasil = kompilasiDanPeriksa(aman);
  assert.equal(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V001'), false);
});

test('UDG-V001 mendeteksi kewajiban ganda pada aksi yang sama dengan tenggat berbeda', () => {
  const ganda = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai
PASAL 1 "Ganda" PADA Aktif {
  AYAT 1:
    WAJIB P2 LAKUKAN BayarSewa
    DALAM 7 hari
    MENUJU Selesai
    APABILA DILANGGAR: MENUJU Selesai
  AYAT 2:
    WAJIB P2 LAKUKAN BayarSewa
    DALAM 14 hari
    MENUJU Selesai
    APABILA DILANGGAR: MENUJU Selesai
}`;
  const hasil = kompilasiDanPeriksa(ganda);
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V001'));
});

test('UDG-V005 mendeteksi pecahan bagi hasil melampaui 100% (3/5 + 3/5 = 6/5)', () => {
  const lebih = `${HEADER_MINIMAL}
KEADAAN_AWAL Aktif
KEADAAN Aktif
BAGI_HASIL "Sawit" {
  SAAT UNTUNG { P1: 3/5, P2: 3/5 }
  SAAT RUGI { P1: 1/2, P2: 1/2 }
}`;
  const hasil = kompilasiDanPeriksa(lebih);
  assert.ok(hasil.laporan.diagnostik.some((d) => d.kode === 'UDG-V005'));
});
