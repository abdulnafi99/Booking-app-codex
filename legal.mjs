import PDFDocument from 'pdfkit'
import { createWriteStream } from 'node:fs'
const doc = new PDFDocument({
  size: 'A4',
  margin: 0,
  info: { Title: 'BookingKita | Terma & Syarat dan Notis Privasi' },
})
doc.pipe(createWriteStream('public/Terma-PDPA.pdf'))
const page = (n, title, subtitle, sections) => {
  if (n === 2) doc.addPage()
  doc.rect(0, 0, 595, 136).fill('#11172f')
  doc.image('public/icon-192.png', 42, 24, { width: 30 })
  doc.font('Helvetica-Bold').fontSize(14).fillColor('#d4c3ff').text('BookingKita by Pwastudio', 82, 33)
  doc.fontSize(25).fillColor('white').text(title, 42, 71)
  doc.font('Helvetica').fontSize(11).fillColor('#c6cbe7').text(subtitle, 42, 107)
  let y = 162
  for (const [head, body] of sections) {
    doc.font('Helvetica-Bold').fillColor('#5c3cba').fontSize(12).text(head, 42, y)
    doc
      .font('Helvetica')
      .fillColor('#21283c')
      .fontSize(10.6)
      .text(body, 42, y + 19, { width: 510, lineGap: 3 })
    y = doc.y + 17
  }
  if (y > 778) throw Error('Semak susun atur ' + y)
  doc.moveTo(42, 781).lineTo(553, 781).strokeColor('#ccd0de').stroke()
  doc
    .fontSize(9)
    .fillColor('#5f687b')
    .text('BookingKita    /    Draf untuk semakan undang-undang    /    Versi 1.0', 42, 796)
    .text(n + '   /   2', 524, 796)
}
page(1, 'Terma & Syarat Penggunaan', 'Pelanggan, pemilik kedai dan pentadbir platform', [
  [
    '01    Penerimaan dan akaun',
    'Dengan menandakan persetujuan, anda menerima terma ini dan mengesahkan maklumat anda tepat. Gunakan akaun Google anda sendiri. Anda bertanggungjawab menjaga akses akaun dan melaporkan penggunaan tanpa kebenaran kepada pengendali platform.',
  ],
  [
    '02    Fungsi BookingKita',
    'Platform membantu pelanggan mencari kedai dan mengurus janji temu. Kedai bertanggungjawab terhadap harga, kelayakan staf, keselamatan, kualiti dan penyampaian servis. Semak butiran kedai dan maklumkan keperluan khusus terus kepada penyedia sebelum menerima rawatan.',
  ],
  [
    '03    Tempahan dan bayaran',
    'Pilih servis, staf, tarikh serta masa dalam waktu Malaysia. Slot tertakluk pada ketersediaan semasa penghantaran. Status Menunggu memerlukan pengesahan kedai. Semak Tempahan Saya untuk status terkini. Bayaran servis dibuat di kedai mengikut harga tempahan dalam ringgit Malaysia.',
  ],
  [
    '04    Pembatalan dan aduan',
    'Had pembatalan kedai dipaparkan sebelum penghantaran. Selepas had tersebut, hubungi kedai untuk pilihan yang ada. Jika kedai membatalkan janji temu, semak notifikasi dan pilih slot baharu. Pertikaian tentang servis atau bayaran hendaklah dirujuk kepada kedai tanpa menjejaskan hak pengguna di bawah undang-undang.',
  ],
  [
    '05    Percubaan dan Studio Pro',
    'Percubaan dan harga semasa dinyatakan pada halaman pelan. Apabila tempoh tamat, pelan Percuma memaparkan sepuluh servis pertama. Untuk Pro, semak penerima DuitNow, bayar jumlah yang dipaparkan dan serahkan resit sah. Tempoh Pro ialah 30 hari bagi setiap kelulusan. Pembaharuan dibuat secara manual.',
  ],
  [
    '06    Penggunaan wajar dan liabiliti',
    'Dilarang membuat tempahan palsu, memuat naik resit palsu atau mengakses data pihak lain tanpa kebenaran. Akses boleh digantung untuk menyiasat penyalahgunaan. Gangguan teknikal boleh melambatkan notifikasi. Terma tertakluk kepada undang-undang Malaysia dan tidak mengecualikan hak statutori yang terpakai.',
  ],
])
page(
  2,
  'Notis Privasi & Persetujuan PDPA',
  'Akta Perlindungan Data Peribadi 2010 (Akta 709) Malaysia dan pindaan yang berkuat kuasa',
  [
    [
      '01    Data dan sumber',
      'Pengendali BookingKita by Pwastudio memproses pengecam Google, nama, e-mel, telefon, rekod persetujuan, kegemaran dan butiran tempahan. Pemilik turut memberi data kedai, staf, jadual dan resit. Langganan push melibatkan pengecam pelayar. Data diterima daripada anda, Google, peranti dan kedai yang berkenaan.',
    ],
    [
      '02    Tujuan dan pilihan',
      'Data digunakan untuk mengenal pasti pengguna, mengurus janji temu, mengelakkan pertindihan, menghubungkan pelanggan dengan kedai, menghantar kemas kini dan menyemak langganan. Tanpa data wajib, akaun, tempahan atau permohonan Pro tidak dapat diproses. Push adalah pilihan dan boleh dimatikan dalam profil.',
    ],
    [
      '03    Pendedahan dan pemindahan',
      'Maklumat kedai dan jadual staf tersedia untuk carian. Pemilik berkaitan menerima butiran pelanggan bagi janji temu. Pentadbir mengakses rekod bagi pengurusan dan semakan resit. Google Firebase, penyedia hos dan penyedia push mungkin memproses data di luar Malaysia, tertakluk pada perlindungan yang diwajibkan undang-undang.',
    ],
    [
      '04    Keselamatan dan penyimpanan',
      'Akses dihadkan mengikut peranan. Simpan hanya data yang diperlukan sepanjang penyediaan perkhidmatan, penyelesaian pertikaian dan kewajipan undang-undang. Rekod hendaklah dipadam atau dinyahkenal apabila tidak diperlukan. Lindungi peranti dan padamkan butiran bank yang tidak berkaitan sebelum menghantar resit.',
    ],
    [
      '05    Hak anda',
      'Anda boleh meminta akses, pembetulan, penarikan balik persetujuan, had pemprosesan dan pemindahan data jika terpakai. Kemas kini profil dalam aplikasi. Penarikan persetujuan boleh menjejaskan tempahan aktif. Anda boleh mengemukakan aduan kepada Pesuruhjaya Perlindungan Data Peribadi Malaysia.',
    ],
    [
      '06    Pertanyaan dan permintaan',
      'Hubungi pengendali melalui saluran privasi rasmi yang akan dilengkapkan sebelum pelancaran. Nyatakan e-mel akaun, permintaan dan rujukan tempahan jika berkaitan. Pengesahan identiti mungkin diperlukan. Pemilik wajib mendapat kebenaran staf sebelum menerbitkan maklumat mereka.',
    ],
  ],
)
doc.end()
