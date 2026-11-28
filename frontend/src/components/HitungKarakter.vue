<script setup>
// Penghitung karakter di bawah kolom isian, mis. "850/1.000". Teks yang
// melebihi batas tetap boleh diketik atau ditempel supaya tidak terpotong
// diam-diam; penyimpanannya yang ditolak lewat pop-up.
import { computed } from 'vue'
import { formatAngka, panjangTeks } from '../services/batasTeks'

const props = defineProps({
  teks: { type: String, default: '' },
  batas: { type: Number, required: true },
  // false: baru muncul setelah 80% batas terpakai, untuk kolom pendek yang
  // jumlahnya banyak (opsi jawaban, nama kuis) supaya form tidak ramai.
  selaluTampil: { type: Boolean, default: true },
})

const panjang = computed(() => panjangTeks(props.teks))
const lewat = computed(() => panjang.value > props.batas)
const tampil = computed(() => props.selaluTampil || panjang.value >= props.batas * 0.8)
</script>

<template>
  <p
    v-if="tampil"
    class="text-right text-[13px] leading-5 tabular-nums"
    :class="lewat ? 'font-semibold text-wf-no' : 'text-wf-muted'"
  >
    <template v-if="lewat">Lebih {{ formatAngka(panjang - batas) }} karakter · </template>{{ formatAngka(panjang) }}/{{ formatAngka(batas) }}
  </p>
</template>
