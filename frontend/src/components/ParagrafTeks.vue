<script setup>
// Teks bebas dari editor soal atau impor PDF (pembahasan, ringkasan,
// rekomendasi) bisa panjang dan memuat baris baru. Tiap baris jadi paragraf
// sendiri yang rata kanan-kiri, dan kata panjang tanpa spasi dipatahkan
// supaya tidak meluber keluar card. Di layar HP tetap rata kiri: kolomnya
// terlalu sempit, justify malah membuat celah lebar antar-kata.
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
    <p v-for="(isi, index) in paragraf" :key="index" class="hyphens-auto wrap-break-word sm:text-justify">{{ isi }}</p>
  </div>
</template>
