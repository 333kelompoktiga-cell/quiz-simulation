<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import HakAksesKuis from '../components/HakAksesKuis.vue'
import AdminHeader from '../components/AdminHeader.vue'
import TombolKembali from '../components/TombolKembali.vue'
import TombolIkon from '../components/TombolIkon.vue'
import PopupPesan from '../components/PopupPesan.vue'
import NavigasiHalaman from '../components/NavigasiHalaman.vue'
import { usePaginasi } from '../composables/paginasi'
import { takeNotice, SessionExpiredError } from '../services/auth'
import { ambilBab } from '../services/bab'
import { ambilDaftarKuis, hapusKuis, ubahKuis } from '../services/kuis'

// Figma "HA1 Admin — kelola kuiz": kuis milik SATU bab. Dibuka dari Kelola Bab
// dengan klik nama bab (/bab/:id/kuis).
const props = defineProps({ id: { type: String, required: true } })

const router = useRouter()

const bab = ref(null)
const daftarKuis = ref([])
const memuat = ref(true)
const gagalMuat = ref(false)
const errorMsg = ref('')
const infoMsg = ref('')
const kuisAkses = ref(null)
function aksesTersimpan(hasil) {
  daftarKuis.value = daftarKuis.value.map((k) => k.idKuis === hasil.idKuis ? { ...k, ...hasil } : k)
  kuisAkses.value = null
  infoMsg.value = 'Hak akses kuis berhasil disimpan.'
}
const cari = ref('')
const filterStatus = ref('semua')

// Kolom status (terbit/draf) belum ada di tabel Kuis. Chip filternya baru
// muncul kalau backend sudah mengirimkannya.
const adaStatus = computed(() => daftarKuis.value.some((k) => k.status))

const kuisTersaring = computed(() => {
  const kata = cari.value.trim().toLowerCase()
  return daftarKuis.value.filter(
    (k) =>
      (!kata || k.judul.toLowerCase().includes(kata)) &&
      (filterStatus.value === 'semua' || k.status === filterStatus.value),
  )
})

const { halaman, isiHalaman: kuisHalamanIni } = usePaginasi(kuisTersaring, [cari, filterStatus])

function formatTanggal(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Bab dipakai bersama, jadi satu bab bisa berisi kuis dari beberapa dosen.
// bisaDikelola dari backend: false = kuis dosen lain, hanya bisa dilihat.
const bolehKelola = (kuis) => kuis.bisaDikelola === true

function keteranganKuis(kuis) {
  const bagian = [`Dibuat ${formatTanggal(kuis.tanggalDibuat)}`]
  if (kuis.namaPembuat) bagian.push(`oleh ${kuis.bisaAturAkses ? 'Anda' : kuis.namaPembuat}`)
  if (kuis.jumlahSoal != null) bagian.push(`${kuis.jumlahSoal} soal`)
  if (kuis.jumlahSoalTampil != null && kuis.jumlahSoalTampil < kuis.jumlahSoal) {
    bagian.push(`${kuis.jumlahSoalTampil} ditampilkan acak`)
  }
  if (kuis.durasi) bagian.push(`${kuis.durasi} menit`)
  return bagian.join(' · ')
}

function tanganiError(err) {
  if (err instanceof SessionExpiredError) {
    router.push('/')
    return
  }
  errorMsg.value = err.message
}

onMounted(async () => {
  window.addEventListener('keydown', saatTekanTombol)
  // Pesan sukses titipan halaman Tambah Kuis / Edit Kuis / Edit Soal.
  infoMsg.value = takeNotice() || ''
  try {
    const [dataBab, kuis] = await Promise.all([ambilBab(props.id), ambilDaftarKuis(props.id)])
    bab.value = dataBab
    daftarKuis.value = kuis
  } catch (err) {
    gagalMuat.value = true
    tanganiError(err)
  } finally {
    memuat.value = false
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', saatTekanTombol)
  clearTimeout(timerSalin)
})

async function handleHapus(kuis) {
  if (!window.confirm(`Hapus kuis "${kuis.judul}" beserta seluruh soal dan riwayat pengerjaannya? Tindakan ini tidak bisa dibatalkan.`)) return

  errorMsg.value = ''
  infoMsg.value = ''
  try {
    infoMsg.value = await hapusKuis(kuis.idKuis)
    daftarKuis.value = daftarKuis.value.filter((k) => k.idKuis !== kuis.idKuis)
  } catch (err) {
    tanganiError(err)
  }
}

// ── Password kuis ──
// Password dibuat otomatis sekali oleh backend saat kuis dibuat. Menyimpan atau
// mengedit kuis tidak mengubahnya. Pengelola dapat mengganti lewat generate atau isi manual.

const idKuisPassword = ref(null)
const membuatPassword = ref(false)
const tersalin = ref(false)
const errorPassword = ref('')
const passwordManual = ref('')
const infoPassword = ref('')
const passwordManualValid = computed(() => /^[\x21-\x7E]{8}$/.test(passwordManual.value))
let timerSalin = null

const kuisPassword = computed(() => daftarKuis.value.find((k) => k.idKuis === idKuisPassword.value) ?? null)

function bukaPassword(kuis) {
  errorPassword.value = ''
  infoPassword.value = ''
  passwordManual.value = ''
  tersalin.value = false
  idKuisPassword.value = kuis.idKuis
}

function tutupPassword() {
  if (membuatPassword.value) return
  idKuisPassword.value = null
}

function saatTekanTombol(e) {
  if (e.key === 'Escape' && idKuisPassword.value !== null) tutupPassword()
}

async function salinPassword() {
  const pin = kuisPassword.value?.pin
  if (!pin) return
  try {
    await navigator.clipboard.writeText(pin)
    tersalin.value = true
    clearTimeout(timerSalin)
    timerSalin = setTimeout(() => (tersalin.value = false), 2000)
  } catch {
    errorPassword.value = 'Gagal menyalin. Salin password secara manual.'
  }
}

async function simpanPassword(manual = false) {
  const kuis = kuisPassword.value
  if (!kuis || membuatPassword.value) return
  errorPassword.value = ''
  infoPassword.value = ''
  if (manual && !passwordManualValid.value) {
    errorPassword.value = 'Password harus tepat 8 karakter: huruf, angka, atau simbol tanpa spasi.'
    return
  }
  if (manual && passwordManual.value === kuis.pin) {
    errorPassword.value = 'Password baru masih sama dengan password saat ini.'
    return
  }
  if (kuis.pin && !window.confirm('Password lama tidak akan berlaku lagi. Ganti password kuis?')) return

  membuatPassword.value = true
  try {
    const hasil = await ubahKuis(kuis.idKuis, manual ? { pin: passwordManual.value } : { generatePin: true })
    daftarKuis.value = daftarKuis.value.map((k) =>
      k.idKuis === kuis.idKuis
        ? { ...k, pin: hasil.pin, adaPin: true, status: (k.jumlahSoal ?? 0) > 0 ? 'terbit' : k.status }
        : k,
    )
    tersalin.value = false
    clearTimeout(timerSalin)
    passwordManual.value = ''
    infoPassword.value = 'Password kuis berhasil diperbarui.'
  } catch (err) {
    if (err instanceof SessionExpiredError) {
      router.push('/')
      return
    }
    errorPassword.value = err.message
  } finally {
    membuatPassword.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-wf-page text-wf-text">
    <AdminHeader />
    <HakAksesKuis v-if="kuisAkses" :key="kuisAkses.idKuis" :kuis="kuisAkses" @tutup="kuisAkses = null" @tersimpan="aksesTersimpan" />

    <main class="px-4 sm:px-10 lg:px-20 py-10 flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <TombolKembali to="/bab" class="mb-2" />
        <p class="font-mono text-[18px] leading-7 tracking-[1px] text-wf-text uppercase teks-rata">
          <RouterLink to="/bab" class="hover:underline normal-case">Bab</RouterLink>
          <template v-if="bab"> / {{ bab.namaBab }}</template> / KELOLA KUIS
        </p>
        <h1 class="text-[28px] leading-9 font-semibold">Kelola Kuis</h1>
        <p class="text-[17px] lg:text-[19px] leading-[26px] text-wf-secondary teks-rata">
          Tambah, ubah, dan hapus kuis beserta soalnya<template v-if="bab"> di bab {{ bab.namaBab }}</template>.
        </p>
      </div>

      <p v-if="memuat" class="text-wf-muted">Memuat daftar kuis...</p>

      <p
        v-else-if="gagalMuat"
        role="alert"
        class="rounded-md bg-red-50 border border-wf-no-border px-4 py-3 text-[15px] text-wf-no-text"
      >
        {{ errorMsg }} <RouterLink to="/bab" class="underline font-semibold">Kembali ke daftar bab</RouterLink>
      </p>

      <template v-else>
        <div class="flex flex-wrap items-center gap-4 lg:gap-6">
          <input
            v-model="cari"
            type="search"
            placeholder="Cari judul kuis"
            aria-label="Cari judul kuis"
            class="flex-1 min-w-[240px] bg-wf-card border border-wf-border rounded-md p-4 text-[17px] lg:text-[19px] leading-[26px] placeholder:text-wf-muted focus:outline-none focus:ring-2 focus:ring-wf-brand"
          />

          <div v-if="adaStatus" class="flex items-center gap-3" role="group" aria-label="Filter status">
            <button
              v-for="opsi in [
                { nilai: 'semua', label: 'Semua kuis' },
                { nilai: 'terbit', label: 'Terbit' },
                { nilai: 'draf', label: 'Draf' },
              ]"
              :key="opsi.nilai"
              type="button"
              @click="filterStatus = opsi.nilai"
              :aria-pressed="filterStatus === opsi.nilai"
              class="px-2 py-1 rounded-md border text-[17px] font-semibold tracking-[0.5px]"
              :class="
                filterStatus === opsi.nilai
                  ? 'bg-wf-ok border-wf-brand-border text-white'
                  : 'bg-wf-brand-soft border-wf-brand-border text-wf-text'
              "
            >
              {{ opsi.label }}
            </button>
          </div>

          <RouterLink
            :to="`/kuis/tambah?idBab=${id}`"
            class="ml-auto rounded-xl bg-wf-accent hover:bg-wf-accent-hover px-6 py-4 text-[20px] lg:text-[22px] leading-7 font-semibold tracking-[0.2px] text-white transition"
          >
            + TAMBAH KUIS
          </RouterLink>
        </div>

        <p v-if="infoMsg" role="status" class="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-[15px] text-green-800">
          {{ infoMsg }}
        </p>

        <div
          v-if="daftarKuis.length === 0"
          class="bg-wf-card border border-dashed border-wf-border rounded-md px-6 py-10 text-center text-wf-secondary"
        >
          <p class="text-[19px] font-semibold text-wf-text">Belum ada kuis di bab ini</p>
          <p class="mt-1 text-[15px]">Klik <b>+ TAMBAH KUIS</b> untuk membuat kuis pertama.</p>
        </div>

        <p v-else-if="kuisTersaring.length === 0" class="text-wf-muted">
          Tidak ada kuis yang cocok dengan pencarian.
        </p>

        <section v-else class="flex flex-col gap-4">
          <div class="flex items-center justify-between font-mono">
            <h2 class="text-[17px] leading-6 tracking-[0.6px] text-wf-secondary">KUIS</h2>
            <p class="text-[15px] leading-5 tracking-[1px] text-wf-muted">{{ daftarKuis.length }} kuis</p>
          </div>

          <article
            v-for="kuis in kuisHalamanIni"
            :key="kuis.idKuis"
            class="bg-wf-card border border-wf-border-subtle rounded-md px-6 py-5 flex flex-wrap items-center gap-x-6 gap-y-3"
          >
            <div class="flex-1 min-w-[240px] flex flex-col gap-2">
              <h3 class="text-[19px] leading-[26px] font-semibold teks-rata">{{ kuis.judul }}</h3>
              <p v-if="kuis.deskripsi" class="text-[15px] leading-6 text-wf-secondary teks-rata">{{ kuis.deskripsi }}</p>
              <p class="font-mono text-[14px] lg:text-[15px] leading-5 tracking-[1px] text-wf-muted">
                {{ keteranganKuis(kuis) }}
                <span v-if="kuis.bisaDikelola"> &middot; {{ kuis.aksesKelola === 'semua' ? 'Dikelola semua dosen' : kuis.aksesKelola === 'tertentu' ? 'Dikelola dosen tertentu' : 'Pribadi' }}</span>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span
                v-if="kuis.status"
                class="px-2 py-1 rounded-md border text-[17px] font-semibold tracking-[0.5px]"
                :class="kuis.status === 'terbit' ? 'bg-wf-accent-light border-wf-accent-hover' : 'bg-wf-brand-soft border-wf-brand-border'"
              >
                {{ kuis.status === 'terbit' ? 'Terbit' : 'Draf' }}
              </span>
              <!-- Ikon dikelompokkan supaya di layar sempit turun bersama, tidak satu-satu. -->
              <div class="flex items-center gap-2">
                <TombolIkon v-if="kuis.bisaAturAkses" ikon="akses" label="Hak Akses" @click="kuisAkses = kuis" />
                <template v-if="bolehKelola(kuis)">
                  <TombolIkon ikon="password" label="Password" @click="bukaPassword(kuis)" />
                  <TombolIkon ikon="soal" label="Edit Soal" :to="`/kuis/${kuis.idKuis}/soal`" />
                  <TombolIkon ikon="edit" label="Edit Kuis" :to="`/kuis/${kuis.idKuis}/edit`" />
                  <TombolIkon v-if="kuis.bisaAturAkses" ikon="hapus" label="Hapus" bahaya @click="handleHapus(kuis)" />
                </template>
                <TombolIkon v-else ikon="lihat" label="Lihat Soal" :to="`/kuis/${kuis.idKuis}/soal`" />
              </div>
            </div>
          </article>

          <NavigasiHalaman v-model="halaman" :total-data="kuisTersaring.length" satuan="kuis" />
        </section>
      </template>
    </main>

    <!-- ════════ POP-UP PASSWORD ════════ -->
    <div
      v-if="kuisPassword"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="tutupPassword"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-password"
        class="w-full max-w-[460px] max-h-[90vh] overflow-y-auto bg-wf-card border border-wf-border-subtle rounded-xl p-6 flex flex-col gap-5 shadow-lg"
      >
        <div class="flex flex-col gap-1">
          <p class="font-mono text-[15px] leading-5 tracking-[1px] text-wf-secondary">PASSWORD KUIS</p>
          <h2 id="judul-password" class="text-[22px] leading-[30px] font-semibold">{{ kuisPassword.judul }}</h2>
        </div>

        <template v-if="kuisPassword.pin">
          <div class="flex items-center gap-3">
            <p
              class="flex-1 min-w-0 break-all select-all bg-wf-muted-surface border border-wf-border rounded-md px-4 py-4 text-center font-mono text-[26px] leading-8 font-bold tracking-[3px]"
            >
              {{ kuisPassword.pin }}
            </p>
            <button type="button" @click="salinPassword" class="tombol-aksi shrink-0">
              {{ tersalin ? 'Tersalin ✓' : 'Salin' }}
            </button>
          </div>
          <p class="text-[15px] leading-6 text-wf-secondary">
            Bagikan password ini ke mahasiswa untuk memulai kuis. Password tidak berubah saat kuis disimpan atau
            diedit.
          </p>
        </template>
        <p v-else class="text-[15px] leading-6 text-wf-secondary">
          Kuis ini belum punya password, jadi belum bisa dikerjakan mahasiswa. Klik tombol di bawah untuk membuatnya.
        </p>

        <form class="flex flex-col gap-3" @submit.prevent="simpanPassword(true)">
          <label for="password-manual" class="font-semibold text-[17px]">Isi password manual</label>
          <input
            id="password-manual"
            v-model="passwordManual"
            type="text"
            minlength="8"
            maxlength="8"
            required
            pattern="[!-~]{8}"
            autocomplete="off"
            autocapitalize="off"
            :spellcheck="false"
            :disabled="membuatPassword"
            aria-describedby="petunjuk-password-manual"
            class="w-full rounded-md border border-wf-border bg-wf-muted-surface px-4 py-3 font-mono text-[20px] focus:outline-none focus:ring-2 focus:ring-wf-brand"
          />
          <p id="petunjuk-password-manual" class="text-[15px] text-wf-secondary">
            Tepat 8 karakter, boleh huruf, angka, atau simbol tanpa spasi. Huruf besar dan kecil dibedakan.
            {{ passwordManual.length }}/8 karakter.
          </p>
          <button type="submit" :disabled="membuatPassword || !passwordManualValid || passwordManual === kuisPassword.pin" class="tombol-aksi disabled:opacity-60">
            {{ membuatPassword ? 'Menyimpan...' : 'Simpan password manual' }}
          </button>
        </form>

        <p v-if="infoPassword" role="status" class="text-[15px] text-green-800">{{ infoPassword }}</p>
        <p v-if="errorPassword" role="alert" class="rounded-md bg-red-50 border border-wf-no-border px-4 py-3 text-[15px] text-wf-no-text">
          {{ errorPassword }}
        </p>

        <div class="flex flex-wrap justify-end gap-3">
          <button type="button" @click="tutupPassword" :disabled="membuatPassword" class="tombol-aksi">Tutup</button>
          <button
            type="button"
            @click="simpanPassword(false)"
            :disabled="membuatPassword"
            class="rounded-xl bg-wf-accent hover:bg-wf-accent-hover px-5 py-3 text-[17px] leading-6 font-semibold tracking-[0.2px] text-white disabled:opacity-60"
          >
            {{ membuatPassword ? 'MEMBUAT...' : kuisPassword.pin ? 'GENERATE PASSWORD BARU' : 'GENERATE PASSWORD' }}
          </button>
        </div>
      </div>
    </div>

    <PopupPesan v-if="errorMsg && !gagalMuat" :pesan="errorMsg" @tutup="errorMsg = ''" />
  </div>
</template>
