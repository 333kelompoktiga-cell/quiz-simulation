<script setup>
// Pop-up pesan di tengah layar. Dipakai untuk error yang harus langsung
// terlihat, karena kotak pesan di atas form tidak kelihatan kalau pengguna
// sedang menggulir jauh ke bawah saat menekan tombol.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

defineProps({
  pesan: { type: String, required: true },
  judul: { type: String, default: 'Belum bisa diproses' },
})
const emit = defineEmits(['tutup'])

const tombolTutup = ref(null)
// Setelah ditutup, fokus kembali ke tombol yang memicu pesan ini.
let fokusSebelumnya = null

function saatTekanTombol(e) {
  if (e.key === 'Escape') emit('tutup')
}

onMounted(() => {
  fokusSebelumnya = document.activeElement
  window.addEventListener('keydown', saatTekanTombol)
  nextTick(() => tombolTutup.value?.focus())
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', saatTekanTombol)
  fokusSebelumnya?.focus?.()
})
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="emit('tutup')">
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="popup-pesan-judul"
      aria-describedby="popup-pesan-isi"
      class="w-full max-w-[440px] bg-wf-card border border-wf-border-subtle rounded-xl p-6 flex flex-col gap-4 shadow-lg"
    >
      <p id="popup-pesan-judul" class="font-mono text-[15px] leading-5 font-bold tracking-[1px] uppercase text-wf-no">{{ judul }}</p>
      <p id="popup-pesan-isi" class="text-[17px] leading-6 text-wf-text wrap-break-word">{{ pesan }}</p>
      <div class="flex justify-end">
        <button
          ref="tombolTutup"
          type="button"
          class="rounded-xl bg-wf-accent hover:bg-wf-accent-hover px-6 py-3 text-[17px] leading-6 font-semibold tracking-[0.2px] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wf-brand focus-visible:ring-offset-2"
          @click="emit('tutup')"
        >
          OK
        </button>
      </div>
    </div>
  </div>
</template>
