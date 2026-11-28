<script setup>
// Teks bebas dari editor soal atau impor PDF (pembahasan, ringkasan,
// rekomendasi) bisa panjang dan memuat baris baru. Tiap baris jadi paragraf
// sendiri yang rata kanan-kiri, dan kata panjang tanpa spasi dipatahkan
// supaya tidak meluber keluar card.
import { computed } from 'vue'

const props = defineProps({
  teks: { type: String, default: '' },
})

const paragraf = computed(() =>
  (props.teks || '')
    .split(/\r?\n/)
    .map((baris) => baris.trim())
    .filter(Boolean),
)
</script>

<template>
  <div class="flex flex-col gap-3">
    <p v-for="(isi, index) in paragraf" :key="index" class="teks-rata">{{ isi }}</p>
  </div>
</template>
