export interface PresetKontrak {
  readonly id: string;
  readonly namaBerkas: string;
  readonly judulSingkat: string;
  readonly ringkasan: string;
  readonly statusHarapan: 'BERCACAT' | 'SAH';
  readonly kode: string;
  readonly kodePerbaikan?: string;
}

export const PRESET_KONTRAK: readonly PresetKontrak[] = [
  {
    id: 'sewa-ruko-jebakan',
    namaBerkas: '01-sewa-ruko-jebakan.udg',
    judulSingkat: 'Sewa Ruko UMKM (3 Cacat Logika)',
    ringkasan:
      'Draf sewa ruko komersial yang menyimpan 3 jebakan nyata: kontradiksi hak menahan kunci vs wajib kosongkan dalam 7 hari, denda harian tanpa batas maksimum, dan kewajiban perbaikan atap tanpa sanksi.',
    statusHarapan: 'BERCACAT',
    kode: `PERJANJIAN "Perjanjian Sewa Menyewa Ruko Dua Lantai Jl. Sultan Syarif Kasim"
NOMOR "014/SRK-SIAK/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Siak Sri Indrapura, Riau"
REZIM SEWA_MENYEWA
DURASI 12 bulan

PIHAK Pemilik SEBAGAI "Pihak Pertama (Pemilik Ruko)" {
  nama: "H. Datuk Darmawan",
  identitas: "1408011205680003",
  alamat: "Jl. Dr. Sutomo No. 18, Kampung Dalam, Siak",
  peran: "Pemilik sah bangunan ruko SHM No. 412"
}

PIHAK Penyewa SEBAGAI "Pihak Kedua (Penyewa Usaha)" {
  nama: "Rizky Ramadhan Pratama",
  identitas: "1408042108960001",
  alamat: "Jl. Raja Kecik No. 45, Siak Sri Indrapura",
  peran: "Pengelola usaha kedai alat tulis dan percetakan"
}

DEFINISI {
  NilaiSewaTahunan = Rp 48_000_000
  UangJaminan = Rp 5_000_000
  DendaHarian = Rp 250_000
}

KEADAAN_AWAL Penandatanganan
KEADAAN Penandatanganan, MasaSewaAktif, MasaPengosongan, SelesaiSah, SengketaSewa
KEADAAN_AKHIR SelesaiSah, SengketaSewa

PASAL 1 "Pembayaran Sewa dan Penyerahan Kunci" PADA Penandatanganan {
  AYAT 1:
    WAJIB Penyewa LAKUKAN BayarSewaPenuh(NilaiSewaTahunan)
    DALAM 3 hari
    NARASI "Penyewa wajib melunasi nilai sewa satu tahun di muka sebelum serah terima kunci ruko."
    MENUJU MasaSewaAktif
    APABILA DILANGGAR:
      KOMPENSASI Rp 1_000_000
      MENUJU SengketaSewa
      CATATAN "Pembatalan pemesanan sewa dan penyitaan uang tanda jadi."
}

PASAL 2 "Pemeliharaan Atap dan Struktur Bangunan" PADA MasaSewaAktif {
  AYAT 1:
    WAJIB Pemilik LAKUKAN PerbaikiKebocoranAtap
    DALAM 7 hari
    NARASI "Pemilik berkewajiban memperbaiki kerusakan struktur atap dan kebocoran pipa utama dalam 7 hari sejak laporan tertulis."
    MENUJU MasaSewaAktif

  AYAT 2:
    WAJIB Penyewa LAKUKAN SerahkanRukoUntukPengosongan
    DALAM 365 hari
    MENUJU MasaPengosongan
    APABILA DILANGGAR:
      DENDA DendaHarian PER hari
      TENGGANG 5 hari
      MENUJU SengketaSewa
      CATATAN "Keterlambatan pengosongan ruko dikenakan denda harian tanpa batas."
}

PASAL 3 "Pengembalian Jaminan dan Pengosongan Akhir" PADA MasaPengosongan {
  AYAT 1:
    WAJIB Penyewa LAKUKAN KosongkanBangunan
    DALAM 7 hari
    NARASI "Penyewa wajib mengosongkan seluruh barang dagangan dalam 7 hari setelah masa sewa berakhir."
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 300_000 PER hari MAKSIMUM UangJaminan
      MENUJU SengketaSewa
      CATATAN "Pemotongan uang jaminan kerusakan dan pengosongan."

  AYAT 2:
    BERHAK Penyewa TAHAN KosongkanBangunan
    DALAM 14 hari
    NARASI "Penyewa berhak menahan pengosongan bangunan hingga 14 hari selama uang jaminan belum dikembalikan Pemilik."
    MENUJU SelesaiSah
}`,
    kodePerbaikan: `PERJANJIAN "Perjanjian Sewa Menyewa Ruko Dua Lantai Jl. Sultan Syarif Kasim"
NOMOR "014/SRK-SIAK/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Siak Sri Indrapura, Riau"
REZIM SEWA_MENYEWA
DURASI 12 bulan

PIHAK Pemilik SEBAGAI "Pihak Pertama (Pemilik Ruko)" {
  nama: "H. Datuk Darmawan",
  identitas: "1408011205680003",
  alamat: "Jl. Dr. Sutomo No. 18, Kampung Dalam, Siak",
  peran: "Pemilik sah bangunan ruko SHM No. 412"
}

PIHAK Penyewa SEBAGAI "Pihak Kedua (Penyewa Usaha)" {
  nama: "Rizky Ramadhan Pratama",
  identitas: "1408042108960001",
  alamat: "Jl. Raja Kecik No. 45, Siak Sri Indrapura",
  peran: "Pengelola usaha kedai alat tulis dan percetakan"
}

DEFINISI {
  NilaiSewaTahunan = Rp 48_000_000
  UangJaminan = Rp 5_000_000
  DendaHarian = Rp 250_000
  PlafonDenda = Rp 5_000_000
}

KEADAAN_AWAL Penandatanganan
KEADAAN Penandatanganan, MasaSewaAktif, MasaPengosongan, SelesaiSah, SengketaSewa
KEADAAN_AKHIR SelesaiSah, SengketaSewa

PASAL 1 "Pembayaran Sewa dan Penyerahan Kunci" PADA Penandatanganan {
  AYAT 1:
    WAJIB Penyewa LAKUKAN BayarSewaPenuh(NilaiSewaTahunan)
    DALAM 3 hari
    NARASI "Penyewa wajib melunasi nilai sewa satu tahun di muka sebelum serah terima kunci ruko."
    MENUJU MasaSewaAktif
    APABILA DILANGGAR:
      KOMPENSASI Rp 1_000_000
      MENUJU SengketaSewa
      CATATAN "Pembatalan pemesanan sewa dan penggantian biaya administrasi."
}

PASAL 2 "Pemeliharaan Atap dan Transisi Akhir Masa Sewa" PADA MasaSewaAktif {
  AYAT 1:
    WAJIB Pemilik LAKUKAN PerbaikiKebocoranAtap
    DALAM 7 hari
    NARASI "Pemilik berkewajiban memperbaiki kerusakan struktur atap dan kebocoran pipa utama dalam 7 hari sejak laporan tertulis."
    MENUJU MasaSewaAktif
    APABILA DILANGGAR:
      KOMPENSASI Rp 500_000
      TENGGANG 3 hari
      MENUJU SengketaSewa
      CATATAN "Penyewa berhak memotong biaya perbaikan darurat dari uang sewa atau menempuh musyawarah sengketa."

  AYAT 2:
    WAJIB Penyewa LAKUKAN SerahkanRukoUntukPengosongan
    DALAM 365 hari
    MENUJU MasaPengosongan
    APABILA DILANGGAR:
      DENDA DendaHarian PER hari MAKSIMUM PlafonDenda
      TENGGANG 5 hari
      MENUJU SengketaSewa
      CATATAN "Keterlambatan penyerahan ruko dikenakan denda harian paling tinggi sebesar plafon uang jaminan."
}

PASAL 3 "Pengembalian Jaminan dan Pengosongan Akhir" PADA MasaPengosongan {
  AYAT 1:
    WAJIB Pemilik LAKUKAN KembalikanUangJaminan(UangJaminan)
    DALAM 3 hari
    NARASI "Pemilik wajib mengembalikan uang jaminan setelah inspeksi kondisi ruko pada hari berakhirnya masa sewa."
    MENUJU MasaPengosongan
    APABILA DILANGGAR:
      DENDA Rp 150_000 PER hari MAKSIMUM Rp 3_000_000
      MENUJU SengketaSewa
      CATATAN "Keterlambatan pengembalian jaminan menunda kewajiban pengosongan tanpa denda bagi Penyewa."

  AYAT 2:
    SETELAH KembalikanUangJaminan
    WAJIB Penyewa LAKUKAN KosongkanBangunan
    DALAM 7 hari
    NARASI "Setelah uang jaminan diterima kembali, Penyewa wajib mengosongkan bangunan dalam 7 hari."
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 300_000 PER hari MAKSIMUM UangJaminan
      MENUJU SengketaSewa
      CATATAN "Pemotongan uang jaminan kerusakan dan pengosongan."
}`
  },
  {
    id: 'pkwt-melanggar-uu',
    namaBerkas: '02-pkwt-melanggar-uu.udg',
    judulSingkat: 'PKWT Melanggar PP 35/2021 (Cacat)',
    ringkasan:
      'Contoh kontrak kerja waktu tertentu yang mencantumkan masa percobaan 90 hari (batal demi hukum), meniadakan uang kompensasi akhir, serta menjebak pekerja dalam deadlock serah terima aset vs gaji.',
    statusHarapan: 'BERCACAT',
    kode: `PERJANJIAN "Perjanjian Kerja Waktu Tertentu (PKWT) Teknisi Jaringan"
NOMOR "088/HRD-PKWT/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Pekanbaru, Riau"
REZIM PKWT_PP35_2021
DURASI 12 bulan

PIHAK Perusahaan SEBAGAI "Pengusaha" {
  nama: "PT Sinar Lintas Nusantara",
  identitas: "NIB-0220104981123",
  alamat: "Jl. Jenderal Sudirman Kav. 42, Pekanbaru",
  peran: "Pemberi kerja badan hukum perseroan terbatas"
}

PIHAK Pekerja SEBAGAI "Pekerja PKWT" {
  nama: "Bagas Adi Saputra",
  identitas: "1471081503980002",
  alamat: "Jl. Kaharuddin Nasution No. 12, Marpoyan Damai",
  peran: "Teknisi pemeliharaan menara dan jaringan serat optik"
}

DEFINISI {
  UpahPokok = Rp 5_200_000
}

KEADAAN_AWAL MasaAktifKerja
KEADAAN MasaAktifKerja, PengakhiranKerja, SelesaiSah, SengketaHubunganKerja
KEADAAN_AKHIR SelesaiSah, SengketaHubunganKerja

KETENTUAN_KHUSUS {
  masa_percobaan: 90 hari,
  kompensasi_akhir: TIDAK_ADA,
  pemberitahuan_putus_sepihak: 3 hari
}

PASAL 1 "Kewajiban Kerja Bulanan dan Pembayaran Upah" PADA MasaAktifKerja {
  AYAT 1:
    WAJIB Pekerja LAKUKAN PenuhiTargetKerjaBulanan
    DALAM 30 hari
    MENUJU PengakhiranKerja
    APABILA DILANGGAR:
      TENGGANG 7 hari
      MENUJU SengketaHubunganKerja
      CATATAN "Pembinaan dan surat peringatan tertulis."

  AYAT 2:
    WAJIB Perusahaan LAKUKAN BayarUpahBulanan(UpahPokok)
    DALAM 30 hari
    MENUJU PengakhiranKerja
    APABILA DILANGGAR:
      DENDA 5% PER minggu MAKSIMUM 25%
      MENUJU SengketaHubunganKerja
      CATATAN "Denda keterlambatan upah sesuai PP Pengupahan."
}

PASAL 2 "Serah Terima Aset dan Pelunasan Hak Akhir" PADA PengakhiranKerja {
  AYAT 1:
    SETELAH LunasiGajiTerakhir
    WAJIB Pekerja LAKUKAN KembalikanLaptopDanKunci
    DALAM 7 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      KOMPENSASI Rp 2_000_000
      MENUJU SengketaHubunganKerja

  AYAT 2:
    SETELAH KembalikanLaptopDanKunci
    WAJIB Perusahaan LAKUKAN LunasiGajiTerakhir(UpahPokok)
    DALAM 7 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 150_000 PER hari MAKSIMUM Rp 3_000_000
      MENUJU SengketaHubunganKerja
}`
  },
  {
    id: 'bagi-hasil-kedai-kopi',
    namaBerkas: '03-bagi-hasil-kedai-kopi.udg',
    judulSingkat: 'Bagi Hasil Kedai Kopi Siak (Sah)',
    ringkasan:
      'Perjanjian kerja sama usaha kuliner UMKM antara pemodal dan pengelola harian. Seluruh modalitas seimbang, denda berplafon, dan porsi untung-rugi genap 100% secara eksak.',
    statusHarapan: 'SAH',
    kode: `PERJANJIAN "Perjanjian Kerja Sama Bagi Hasil Kedai Kopi Panglima"
NOMOR "007/KKS-SIAK/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Siak Sri Indrapura, Riau"
REZIM BAGI_HASIL_UMKM
DURASI 24 bulan

PIHAK Pemodal SEBAGAI "Pihak Pertama (Pemodal)" {
  nama: "Siti Aminah Syarifah",
  identitas: "1408015407890001",
  alamat: "Jl. Sultan Ismail No. 22, Kampung Rempak, Siak",
  peran: "Penyedia modal awal tunai dan mesin espresso"
}

PIHAK Pengelola SEBAGAI "Pihak Kedua (Pengelola Operasional)" {
  nama: "Fajar Hidayatullah",
  identitas: "1408011904940004",
  alamat: "Jl. Hang Tuah No. 09, Siak Sri Indrapura",
  peran: "Pengelola harian operasional kedai dan pembukuan"
}

DEFINISI {
  ModalAwal = Rp 80_000_000
  PlafonDendaLaporan = Rp 1_500_000
}

KEADAAN_AWAL PenyetoranModal
KEADAAN PenyetoranModal, OperasionalBulanan, PenutupanBuku, SelesaiSah, SengketaUsaha
KEADAAN_AKHIR SelesaiSah, SengketaUsaha

KETENTUAN_KHUSUS {
  pemberitahuan_putus_sepihak: 30 hari
}

BAGI_HASIL "Pembagian Laba Bersih dan Risiko Rugi Bulanan" {
  SAAT UNTUNG {
    Pemodal: 45%,
    Pengelola: 45%,
    KasCadangan: 10%
  }
  SAAT RUGI {
    Pemodal: 70%,
    Pengelola: 30%
  }
}

PASAL 1 "Penyetoran Modal Usaha Awal" PADA PenyetoranModal {
  AYAT 1:
    WAJIB Pemodal LAKUKAN SetorModalAwal(ModalAwal)
    DALAM 7 hari
    NARASI "Pemodal menyetor dana modal usaha ke rekening bersama kedai selambat-lambatnya 7 hari sejak penandatanganan."
    MENUJU OperasionalBulanan
    APABILA DILANGGAR:
      KOMPENSASI Rp 1_000_000
      TENGGANG 3 hari
      MENUJU SengketaUsaha
      CATATAN "Perjanjian gugur dan penggantian biaya persiapan pembukaan kedai."
}

PASAL 2 "Pelaporan Pembukuan dan Penyaluran Bagi Hasil" PADA OperasionalBulanan {
  AYAT 1:
    SETELAH SetorModalAwal
    WAJIB Pengelola LAKUKAN KirimLaporanKeuanganBulanan
    DALAM 30 hari
    NARASI "Pengelola menyampaikan laporan arus kas beserta bukti nota setiap akhir periode 30 hari."
    MENUJU PenutupanBuku
    APABILA DILANGGAR:
      DENDA Rp 100_000 PER hari MAKSIMUM PlafonDendaLaporan
      TENGGANG 5 hari
      MENUJU SengketaUsaha
      CATATAN "Penundaan distribusi bagi hasil hingga laporan teraudit diserahkan."

  AYAT 2:
    SETELAH KirimLaporanKeuanganBulanan
    WAJIB Pemodal LAKUKAN SetujuiAuditDanBagiHasil
    DALAM 5 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      KOMPENSASI Rp 500_000
      TENGGANG 3 hari
      MENUJU SengketaUsaha
      CATATAN "Jika tidak ada keberatan tertulis dalam 5 hari, laporan dianggap disetujui dan transfer laba dapat dilakukan."
}

PASAL 3 "Penyelesaian Akhir Periode Kerja Sama" PADA PenutupanBuku {
  AYAT 1:
    WAJIB Pengelola LAKUKAN TutupBukuTahunan
    DALAM 14 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 150_000 PER hari MAKSIMUM Rp 1_500_000
      MENUJU SengketaUsaha
}`
  },
  {
    id: 'proyek-aplikasi-deadlock',
    namaBerkas: '04-proyek-aplikasi-deadlock.udg',
    judulSingkat: 'Jasa Sistem Kasir Freelance (Cacat)',
    ringkasan:
      'Kontrak pembuatan perangkat lunak yang memiliki kebuntuan melingkar (serah kode sumber menunggu pelunasan, pelunasan menunggu serah kode sumber) dan salah hitung persentase royalti.',
    statusHarapan: 'BERCACAT',
    kode: `PERJANJIAN "Perjanjian Pembuatan Sistem Kasir Toko Multi-Cabang"
NOMOR "029/DEV-POS/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Batam, Kepulauan Riau"
REZIM JASA_PROYEK
DURASI 90 hari

PIHAK Klien SEBAGAI "Pemberi Tugas" {
  nama: "CV Niaga Sejahtera Mandiri",
  identitas: "AHU-0041920.AH.01.11",
  alamat: "Komplek Ruko Nagoya Blok C No. 11, Batam",
  peran: "Pemilik jaringan toko ritel"
}

PIHAK Pengembang SEBAGAI "Pengembang Sistem" {
  nama: "Naufal Hakim Wijaya",
  identitas: "2171030911970005",
  alamat: "Perumahan Tiban Indah Permai No. 7, Batam",
  peran: "Insinyur perangkat lunak independen"
}

DEFINISI {
  NilaiProyek = Rp 35_000_000
  TerminAkhir = Rp 17_500_000
}

KEADAAN_AWAL Pengembangan
KEADAAN Pengembangan, SerahTerima, SelesaiSah, SengketaProyek
KEADAAN_AKHIR SelesaiSah, SengketaProyek

BAGI_HASIL "Pembagian Royalti Lisensi Modul Tambahan" {
  SAAT UNTUNG {
    Klien: 60%,
    Pengembang: 35%
  }
  SAAT RUGI {
    Klien: 50%,
    Pengembang: 50%
  }
}

PASAL 1 "Pengerjaan Modul Inti" PADA Pengembangan {
  AYAT 1:
    WAJIB Pengembang LAKUKAN SelesaikanUjiCobaSistem
    DALAM 60 hari
    MENUJU SerahTerima
    APABILA DILANGGAR:
      DENDA Rp 200_000 PER hari MAKSIMUM Rp 4_000_000
      MENUJU SengketaProyek
}

PASAL 2 "Penyerahan Kode Sumber dan Pelunasan Termin" PADA SerahTerima {
  AYAT 1:
    SETELAH LunasiTerminAkhir
    WAJIB Pengembang LAKUKAN SerahkanKodeSumber
    DALAM 7 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      KOMPENSASI Rp 5_000_000
      MENUJU SengketaProyek

  AYAT 2:
    SETELAH SerahkanKodeSumber
    WAJIB Klien LAKUKAN LunasiTerminAkhir(TerminAkhir)
    DALAM 7 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 250_000 PER hari MAKSIMUM Rp 5_000_000
      MENUJU SengketaProyek
}`
  },
  {
    id: 'kebun-sawit-riau',
    namaBerkas: '05-kebun-sawit-riau.udg',
    judulSingkat: 'Bagi Hasil Kebun Sawit Rakyat (Sah)',
    ringkasan:
      'Akad pengelolaan kebun kelapa sawit rakyat 4 hektare dengan porsi pecahan rasional eksak (3/5 dan 2/5), perlindungan gagal panen, serta batas maksimum penalti.',
    statusHarapan: 'SAH',
    kode: `PERJANJIAN "Perjanjian Pengelolaan dan Bagi Hasil Kebun Kelapa Sawit Rakyat"
NOMOR "003/KPR-BUNGARAYA/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Kecamatan Bunga Raya, Kabupaten Siak, Riau"
REZIM BAGI_HASIL_UMKM
DURASI 36 bulan

PIHAK PemilikLahan SEBAGAI "Pihak Pertama (Pemilik Lahan)" {
  nama: "H. Mukhtaruddin",
  identitas: "1408050402620001",
  alamat: "Kampung Tuah Indrapura, Bunga Raya, Siak",
  peran: "Pemilik lahan perkebunan sawit seluas 4 hektare"
}

PIHAK Penggarap SEBAGAI "Pihak Kedua (Pengelola Kebun)" {
  nama: "Suherman",
  identitas: "1408051708830007",
  alamat: "Dusun Jaya Makmur, Bunga Raya, Siak",
  peran: "Pelaksana pemupukan, panen TBS, dan pengiriman ke RAM"
}

DEFINISI {
  BiayaPupukKuartal = Rp 6_500_000
  PlafonGantiRugi = Rp 4_000_000
}

KEADAAN_AWAL MasaPanenAktif
KEADAAN MasaPanenAktif, EvaluasiTahunan, SelesaiSah, SengketaLahan
KEADAAN_AKHIR SelesaiSah, SengketaLahan

KETENTUAN_KHUSUS {
  pemberitahuan_putus_sepihak: 60 hari
}

BAGI_HASIL "Hasil Penjualan Tandan Buah Segar (TBS) Bersih Setelah Pupuk" {
  SAAT UNTUNG {
    PemilikLahan: 3/5,
    Penggarap: 2/5
  }
  SAAT RUGI {
    PemilikLahan: 1/2,
    Penggarap: 1/2
  }
}

PASAL 1 "Pemupukan Berkala dan Penyerahan Nota Timbang" PADA MasaPanenAktif {
  AYAT 1:
    WAJIB Penggarap LAKUKAN SerahkanSlipTimbangDanHasilPanen
    DALAM 30 hari
    NARASI "Penggarap wajib menyerahkan slip timbang asli pabrik/RAM beserta porsi hasil bersih setiap siklus panen bulanan."
    MENUJU EvaluasiTahunan
    APABILA DILANGGAR:
      DENDA Rp 150_000 PER minggu MAKSIMUM PlafonGantiRugi
      TENGGANG 7 hari
      MENUJU SengketaLahan
      CATATAN "Audit langsung di kebun bersama saksi perangkat kampung."

  AYAT 2:
    WAJIB PemilikLahan LAKUKAN SediakanAnggaranPupuk(BiayaPupukKuartal)
    DALAM 14 hari
    NARASI "Pemilik Lahan menyediakan dana pembelian pupuk subsidi/nonsubsidi tepat waktu sebelum musim pemupukan."
    MENUJU EvaluasiTahunan
    APABILA DILANGGAR:
      KOMPENSASI Rp 1_000_000
      TENGGANG 7 hari
      MENUJU SengketaLahan
      CATATAN "Penyesuaian target tonase panen karena keterlambatan pupuk."
}

PASAL 2 "Evaluasi Tahunan dan Perpanjangan Kelola" PADA EvaluasiTahunan {
  AYAT 1:
    WAJIB Penggarap LAKUKAN LaporkanKondisiPohonTahunan
    DALAM 14 hari
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      KOMPENSASI Rp 500_000
      MENUJU SengketaLahan
}`
  },
  {
    id: 'sewa-indekos-mahasiswa',
    namaBerkas: '06-sewa-indekos-mahasiswa.udg',
    judulSingkat: 'Sewa Indekos Mahasiswa Adil (Sah)',
    ringkasan:
      'Perjanjian sewa kamar kos tahunan yang melindungi privasi penghuni (larangan masuk kamar tanpa izin tertulis 24 jam sebelumnya) dan menjamin pengembalian deposit utuh.',
    statusHarapan: 'SAH',
    kode: `PERJANJIAN "Perjanjian Sewa Kamar Indekos Putri Melati Putih"
NOMOR "021/KOS-MP/XII/2026"
TANGGAL 2026-12-05
TEMPAT "Yogyakarta"
REZIM SEWA_MENYEWA
DURASI 12 bulan

PIHAK PengelolaKos SEBAGAI "Pemilik Indekos" {
  nama: "Ibu Hartini Kusuma",
  identitas: "3404075103710002",
  alamat: "Jl. Kaliurang Km 5,5 Gg. Srinindita No. 8, Sleman",
  peran: "Pemilik dan pengelola kamar indekos"
}

PIHAK Penghuni SEBAGAI "Penyewa Kamar" {
  nama: "Aulia Rahmawati",
  identitas: "1408016204040001",
  alamat: "Kamar B-04 Indekos Melati Putih, Sleman",
  peran: "Mahasiswi penyewa kamar berfasilitas lengkap"
}

DEFINISI {
  SewaTahunan = Rp 14_400_000
  DepositKunci = Rp 1_000_000
}

KEADAAN_AWAL MasukKamar
KEADAAN MasukKamar, MasaHuni, PemeriksaanKeluar, SelesaiSah, SengketaKos
KEADAAN_AKHIR SelesaiSah, SengketaKos

KETENTUAN_KHUSUS {
  pemberitahuan_putus_sepihak: 30 hari
}

PASAL 1 "Serah Terima Kunci dan Jaminan Kebersihan" PADA MasukKamar {
  AYAT 1:
    WAJIB Penghuni LAKUKAN BayarSewaDanDeposit(SewaTahunan)
    DALAM 2 hari
    MENUJU MasaHuni
    APABILA DILANGGAR:
      KOMPENSASI Rp 250_000
      MENUJU SengketaKos
}

PASAL 2 "Perlindungan Privasi Penghuni Selama Masa Huni" PADA MasaHuni {
  AYAT 1:
    DILARANG PengelolaKos LAKUKAN MasukKamarTanpaPemberitahuan
    DALAM 365 hari
    NARASI "Pemilik indekos dilarang memasuki kamar penyewa tanpa izin atau pemberitahuan 24 jam sebelumnya kecuali darurat kebakaran/bencana."

  AYAT 2:
    WAJIB Penghuni LAKUKAN SerahkanKunciSaatBerakhir
    DALAM 365 hari
    MENUJU PemeriksaanKeluar
    APABILA DILANGGAR:
      DENDA Rp 50_000 PER hari MAKSIMUM DepositKunci
      MENUJU SengketaKos
}

PASAL 3 "Pemeriksaan Kamar dan Pengembalian Deposit" PADA PemeriksaanKeluar {
  AYAT 1:
    WAJIB PengelolaKos LAKUKAN KembalikanDepositUtuh(DepositKunci)
    DALAM 2 hari
    NARASI "Pemilik wajib mengembalikan deposit Rp 1.000.000 secara penuh dalam 2 hari apabila tidak ada kerusakan struktural di luar keausan wajar."
    MENUJU SelesaiSah
    APABILA DILANGGAR:
      DENDA Rp 50_000 PER hari MAKSIMUM Rp 1_000_000
      MENUJU SengketaKos
}`
  }
];
