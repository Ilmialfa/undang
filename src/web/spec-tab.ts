/** Memasang konten tab Spesifikasi Bahasa & CLI secara modular. */
export function pasangTabSpesifikasi(): void {
  const host = document.getElementById('tab-spesifikasi');
  if (!host) return;
  host.innerHTML = `<div class="spec-prose">
  <h2>Tujuh Invarian Pemeriksa Model (UDG-V001 s.d. UDG-V007)</h2>
  <table class="spec-table">
    <thead>
      <tr>
        <th>Kode</th>
        <th>Invarian Formal</th>
        <th>Kondisi Penolakan</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>UDG-V001</code></td>
        <td>Konsistensi Deontik</td>
        <td>Pihak yang sama dikenai modalitas bertabrakan (misal <code>WAJIB LAKUKAN</code> vs <code>DILARANG</code> atau <code>BERHAK TAHAN</code>) pada keadaan dan jendela hari beririsan.</td>
      </tr>
      <tr>
        <td><code>UDG-V002</code></td>
        <td>Bebas Kebuntuan Prasyarat</td>
        <td>Siklus ketergantungan <code>SETELAH</code> yang membuat dua pasal saling menunggu selamanya.</td>
      </tr>
      <tr>
        <td><code>UDG-V003</code></td>
        <td>Kewajiban Tuntas</td>
        <td>Ayat <code>WAJIB ... DALAM ...</code> tanpa klausa akibat hukum <code>APABILA DILANGGAR:</code>.</td>
      </tr>
      <tr>
        <td><code>UDG-V004</code></td>
        <td>Batas Plafon Denda</td>
        <td>Denda berkala (<code>PER hari/minggu/bulan</code>) tanpa batas maksimum <code>MAKSIMUM</code>.</td>
      </tr>
      <tr>
        <td><code>UDG-V005</code></td>
        <td>Partisi Rasional Utuh</td>
        <td>Jumlah porsi <code>SAAT UNTUNG</code> atau <code>SAAT RUGI</code> tidak tepat 1/1 (100%), atau skenario rugi dihilangkan.</td>
      </tr>
      <tr>
        <td><code>UDG-V006</code></td>
        <td>Ketercapaian Keadaan</td>
        <td>Terdapat keadaan yang tidak dapat dicapai dari <code>KEADAAN_AWAL</code> melalui jalur transisi mana pun.</td>
      </tr>
      <tr>
        <td><code>UDG-V007</code></td>
        <td>Norma Positif &amp; Keseimbangan</td>
        <td>Pemeriksaan syarat masa percobaan/durasi/kompensasi pada <code>PKWT_PP35_2021</code> dan ketimpangan sanksi sepihak.</td>
      </tr>
    </tbody>
  </table>

  <h2>Penggunaan Baris Perintah (CLI) Lokal</h2>
  <p>Repositori sumber terbuka <code>Ilmialfa/undang</code> menyertakan perkakas CLI untuk validasi otomatis di terminal atau alur CI tanpa koneksi internet:</p>
  <pre class="spec-code">git clone https://github.com/Ilmialfa/undang.git
cd undang
npm install &amp;&amp; npm run build

# Periksa kelayakan logika perjanjian (kode keluar 0 = sah, 1 = bercacat)
node bin/undang.mjs periksa examples/01-sewa-ruko-jebakan.udg
node bin/undang.mjs periksa examples/03-bagi-hasil-kedai-kopi.udg

# Kompilasi menjadi Akta HTML, Markdown, Kalender ICS, atau Graf SVG
node bin/undang.mjs cetak examples/03-bagi-hasil-kedai-kopi.udg --format html -o akta.html
node bin/undang.mjs cetak examples/03-bagi-hasil-kedai-kopi.udg --format ics -o tenggat.ics</pre>

  <h2>Kerahasiaan &amp; Arsitektur Tanpa Peladen</h2>
  <p>
    Seluruh analisis leksikal, pembangunan AST, eksplorasi ruang keadaan, penghitungan pecahan BigInt, dan penandatanganan SHA-256 dieksekusi di peramban. Berkas kontrak Anda tidak pernah dikirim ke server pihak ketiga.
  </p>
</div>`;
}
