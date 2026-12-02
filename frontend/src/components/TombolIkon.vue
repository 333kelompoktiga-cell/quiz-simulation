<script setup>
// Tombol aksi ringkas di baris daftar admin: hanya ikon, labelnya muncul
// sebagai tooltip saat disorot atau difokus, dan tetap dibaca screen reader
// lewat aria-label. Ikon dari Lucide (ISC), digambar dengan currentColor
// supaya ikut warna tombol.
import { RouterLink } from 'vue-router'

defineProps({
  label: { type: String, required: true },
  ikon: { type: String, required: true },
  // Diisi kalau tombol berpindah halaman; kosong berarti <button> biasa.
  to: { type: [String, Object], default: null },
  bahaya: { type: Boolean, default: false },
})
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    :to="to || undefined"
    :type="to ? undefined : 'button'"
    :aria-label="label"
    class="group/tombol relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl border bg-wf-card transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wf-brand"
    :class="bahaya ? 'border-wf-no-border text-wf-no hover:bg-red-50' : 'border-wf-brand-border text-wf-brand hover:bg-wf-brand-soft'"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <template v-if="ikon === 'akses'">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </template>
      <template v-else-if="ikon === 'password'">
        <path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" />
        <path d="m21 2-9.6 9.6" />
        <circle cx="7.5" cy="15.5" r="5.5" />
      </template>
      <template v-else-if="ikon === 'soal'">
        <path d="m3 17 2 2 4-4" />
        <path d="m3 7 2 2 4-4" />
        <path d="M13 6h8" />
        <path d="M13 12h8" />
        <path d="M13 18h8" />
      </template>
      <template v-else-if="ikon === 'edit'">
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
        <path d="m15 5 4 4" />
      </template>
      <template v-else-if="ikon === 'hapus'">
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
      </template>
      <template v-else-if="ikon === 'lihat'">
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </template>
    </svg>
    <span
      aria-hidden="true"
      class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-wf-text px-2 py-1 text-[13px] font-semibold text-white opacity-0 transition group-hover/tombol:opacity-100 group-focus-visible/tombol:opacity-100"
    >
      {{ label }}
    </span>
  </component>
</template>
