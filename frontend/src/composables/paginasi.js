import { computed, ref, watch } from 'vue'

// Daftar panjang di halaman admin (bab, kuis, akun) dipecah 10 data per
// halaman supaya pengguna tidak perlu menggulir jauh.
export const DATA_PER_HALAMAN = 10

// daftar: data yang sudah difilter. resetSaat: kata cari, filter status, dan
// sejenisnya; begitu berubah, tampilan kembali ke halaman 1.
export function usePaginasi(daftar, resetSaat = []) {
  const halaman = ref(1)
  const totalHalaman = computed(() => Math.max(1, Math.ceil(daftar.value.length / DATA_PER_HALAMAN)))

  const isiHalaman = computed(() => {
    const mulai = (halaman.value - 1) * DATA_PER_HALAMAN
    return daftar.value.slice(mulai, mulai + DATA_PER_HALAMAN)
  })

  if (resetSaat.length) {
    watch(resetSaat, () => {
      halaman.value = 1
    })
  }

  // Setelah data dihapus, jangan tertinggal di halaman yang sudah kosong.
  watch(totalHalaman, (maks) => {
    if (halaman.value > maks) halaman.value = maks
  })

  return { halaman, isiHalaman }
}
