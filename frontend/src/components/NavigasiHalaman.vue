<script setup>
// Navigasi Sebelumnya/Berikutnya di bawah daftar admin. Hanya tampil kalau
// datanya lebih dari satu halaman (lihat composables/paginasi.js).
import { computed, nextTick, ref } from 'vue'
import { DATA_PER_HALAMAN } from '../composables/paginasi'

const halaman = defineModel({ type: Number, required: true })
const props = defineProps({
  totalData: { type: Number, required: true },
  // Kata benda di teks ringkasan, mis. "bab", "kuis", "akun".
  satuan: { type: String, required: true },
})

const totalHalaman = computed(() => Math.max(1, Math.ceil(props.totalData / DATA_PER_HALAMAN)))
const awal = computed(() => (halaman.value - 1) * DATA_PER_HALAMAN + 1)
const akhir = computed(() => Math.min(halaman.value * DATA_PER_HALAMAN, props.totalData))

const akar = ref(null)

async function pindah(ke) {
  halaman.value = ke
  await nextTick()
  // Tombol ada di bawah daftar, jadi bawa pengguna kembali ke awal daftar.
  const daftar = akar.value?.parentElement
  if (daftar && daftar.getBoundingClientRect().top < 0) daftar.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <nav
    v-if="totalData > DATA_PER_HALAMAN"
    ref="akar"
    :aria-label="`Navigasi halaman ${satuan}`"
    class="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-wf-border-subtle pt-4"
  >
    <p class="font-mono text-[14px] text-wf-secondary" aria-live="polite">
      Menampilkan {{ awal }}–{{ akhir }} dari {{ totalData }} {{ satuan }} · Halaman {{ halaman }} dari {{ totalHalaman }}
    </p>
    <div class="flex items-center gap-3">
      <button
        type="button"
        :disabled="halaman <= 1"
        @click="pindah(halaman - 1)"
        class="rounded-xl border border-wf-brand-border bg-wf-card px-4 py-2.5 text-[16px] font-semibold text-wf-brand hover:bg-wf-brand-soft disabled:cursor-not-allowed disabled:opacity-40"
      >
        Sebelumnya
      </button>
      <button
        type="button"
        :disabled="halaman >= totalHalaman"
        @click="pindah(halaman + 1)"
        class="rounded-xl border border-wf-brand-border bg-wf-card px-4 py-2.5 text-[16px] font-semibold text-wf-brand hover:bg-wf-brand-soft disabled:cursor-not-allowed disabled:opacity-40"
      >
        Berikutnya
      </button>
    </div>
  </nav>
</template>
