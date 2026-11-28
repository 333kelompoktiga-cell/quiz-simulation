// Batas panjang teks yang diisi admin. Backend belum mengecek batas ini
// (lihat bagian 6 di frontend/docs/KONTRAK_API_SOAL.md), jadi kalau angkanya
// diubah, samakan juga di validasi backend.
export const BATAS_KARAKTER = Object.freeze({
  judul: 100, // nama kuis, judul bab
  deskripsi: 500, // deskripsi kuis, ringkasan bab
  pertanyaan: 1000, // termasuk stimulus soal
  opsi: 200, // per opsi jawaban
  pembahasan: 2000,
})

// Spasi di awal dan akhir tidak dihitung karena memang dibuang saat disimpan.
export function panjangTeks(teks) {
  return (teks ?? '').trim().length
}

export function formatAngka(n) {
  return n.toLocaleString('id-ID')
}

// Pesan error kalau teks melebihi batas, null kalau masih aman.
export function cekPanjang(teks, batas, nama) {
  const panjang = panjangTeks(teks)
  if (panjang <= batas) return null
  return `${nama} terlalu panjang (${formatAngka(panjang)} karakter, maksimal ${formatAngka(batas)})`
}
