# Kontrak API Soal (untuk tim backend)

> **Status (1 Okt 2026):** nomor 1–3 dan `jumlahSoal` sudah diimplementasikan di `develop`
> (commit `e962697`, "endpoint soal per kuis sesuai kontrak FE"). Tabel `Kuis` juga sudah punya
> `durasi` (menit), dan editor sekarang ikut mengirimkannya. Yang masih terbuka: `status`
> Terbit/Draf (opsional) dan unggah dokumen (nomor 5).

Halaman **Kelola Kuis** dan **Tambah Kuis / Edit Soal** di frontend sudah jadi.
Bab dan Kuis memakai endpoint yang sudah ada. Yang **belum ada** di backend:

1. Endpoint soal per kuis (`GET` dan `PUT /api/kuis/:idKuis/soal`)
2. Kolom `ringkasan` dan `targetTime` di tabel `Soal`
3. (Opsional) `jumlahSoal` dan `status` di respons `GET /api/kuis`
4. (Nanti) Endpoint unggah dokumen untuk tab "Dokumen"

Selama nomor 1 belum ada, frontend tetap bisa membuat kuis. Saat menyimpan soal,
frontend menampilkan pesan "endpoint soal belum tersedia di backend".

Semua respons memakai format `apiResponse.js` yang sudah ada:
`{ status: 'success' | 'error', message, data? }`.

---

## 1. `GET /api/kuis/:idKuis/soal`

- Middleware: `verifyLoggedIn`
- Urutan: sesuai urutan soal saat disimpan. Opsi diurutkan sesuai labelnya (A, B, C, ...).

```json
{
  "status": "success",
  "message": "Berhasil mengambil soal.",
  "data": [
    {
      "idSoal": 12,
      "pertanyaan": "Huruf kapital dipakai sebagai huruf pertama pada...",
      "difficulty": "Mudah",
      "targetTime": 60,
      "pembahasan": "Huruf kapital dipakai untuk nama hari dan bulan...",
      "ringkasan": "Nama hari dan bulan diawali huruf kapital.",
      "opsi": [
        { "idOpsi": 40, "opsi": "A. Kata penghubung \"dan\"", "isCorrect": false },
        { "idOpsi": 41, "opsi": "B. Nama hari dan bulan", "isCorrect": true }
      ]
    }
  ]
}
```

Bentuk ini hanya contoh. Yang dibaca frontend: `pertanyaan`, `difficulty`, `targetTime`,
`pembahasan`, `ringkasan`, `opsi[].opsi`, dan `opsi[].isCorrect`.

## 2. `PUT /api/kuis/:idKuis/soal`

- Middleware: `verifyAdmin`, dengan aturan pemilik yang sama seperti `updateKuis`
  (`idUser` kuis NULL atau sama dengan `req.currentUser.id`).
- Fungsinya **mengganti seluruh soal kuis**: soal lama dan opsinya dihapus, lalu yang
  dikirim dimasukkan ulang sesuai urutan array. Editor selalu mengirim daftar lengkap.

Body:

```json
{
  "soal": [
    {
      "pertanyaan": "Huruf kapital dipakai sebagai huruf pertama pada...",
      "difficulty": "Mudah",
      "targetTime": 60,
      "pembahasan": "Huruf kapital dipakai untuk ...",
      "ringkasan": null,
      "opsi": [
        { "opsi": "A. Kata penghubung \"dan\"", "isCorrect": false },
        { "opsi": "B. Nama hari dan bulan", "isCorrect": true }
      ]
    }
  ]
}
```

Yang sudah divalidasi di frontend, tapi tetap sebaiknya dicek ulang di backend:

| Field | Aturan |
|---|---|
| `pertanyaan` | wajib, tidak kosong |
| `difficulty` | `Mudah` / `Sedang` / `Sulit` (sama dengan `DIFFICULTY_LEVELS` di `services/fuzzy/membership.js`) |
| `targetTime` | bilangan > 0, **dalam detik**; dipakai `fuzzifyResponseTime` |
| `opsi` | minimal 2, maksimal 6, tepat **satu** yang `isCorrect: true` |
| `opsi[].opsi` | sudah berisi label (`"A. ..."`), sama seperti data hasil `Ekstrak Soal/extract_soal.js` |
| `pembahasan`, `ringkasan` | boleh `null` |

Respons sukses: `200` dengan `data` berupa daftar soal yang tersimpan (bentuknya sama dengan GET).
Frontend hanya memakai `message`.

Catatan: supaya kuis tidak tertinggal dalam keadaan setengah tersimpan (soal lama sudah
terhapus tapi soal baru gagal masuk), sebaiknya proses hapus dan simpan ini dijalankan
dalam satu transaksi, misalnya lewat fungsi RPC Postgres.

## 3. Kolom baru di tabel `Soal`

```sql
ALTER TABLE public."Soal" ADD COLUMN IF NOT EXISTS "ringkasan"  text;
ALTER TABLE public."Soal" ADD COLUMN IF NOT EXISTS "targetTime" integer NOT NULL DEFAULT 60;
```

`materi` dan `poin` di tabel `Soal` belum dipakai editor. Kalau `materi` perlu diisi,
frontend bisa mengirim nama bab.

## 4. (Opsional) Tambahan di `GET /api/kuis`

- `jumlahSoal` (number): kalau ada, akan tampil di baris kuis ("Dibuat 3 Sep 2026 · 10 soal").
- `status` (`'terbit'` | `'draf'`): kalau ada, chip filter Terbit/Draf otomatis muncul
  di halaman Kelola Kuis. Kalau tidak ada, chip-nya disembunyikan.

## 5. (Nanti) Unggah dokumen

Tab "Dokumen" sudah bisa memilih berkas PDF/DOC/DOCX (maksimal 10 MB), tapi tombol simpannya
masih nonaktif. Usulan: `POST /api/kuis/:idKuis/soal/dokumen` (multipart, field `berkas`),
yang mengembalikan hasil ekstraksi dengan bentuk yang sama seperti `GET` di atas. Hasil itu
lalu dibuka di editor supaya guru bisa memeriksanya sebelum menyimpan dengan `PUT`.

## 6. Batas karakter isian

> **Status (28 Nov 2026):** frontend sudah menegakkan batas ini (editor soal, Edit Kuis,
> Tambah/Edit Bab). Backend **belum**, jadi batasnya masih bisa dilewati lewat impor PDF
> atau panggilan API langsung.

Sumber angka di frontend: `frontend/src/services/batasTeks.js`. Kalau salah satu angka
diubah, ubah di kedua sisi supaya pesannya sama. Panjang dihitung setelah `trim()`, sama
seperti nilai yang disimpan.

| Kolom | Tabel / field | Maks karakter |
|---|---|---|
| Nama kuis | `Kuis.judul` | 100 |
| Deskripsi kuis | `Kuis.deskripsi` | 500 |
| Judul bab | `Bab.namaBab` | 100 |
| Ringkasan bab | `Bab.deskripsi` | 500 |
| Pertanyaan (termasuk stimulus) | `Soal.pertanyaan` | 1000 |
| Opsi jawaban (per opsi) | `OpsiJawaban.opsi` | 200 |
| Pembahasan | `Soal.pembahasan` | 2000 |

Yang perlu ditambahkan:

1. `SoalController` (validasi body soal): cek `pertanyaan`, setiap `opsi[].opsi`, dan `pembahasan`.
2. `SoalImportController` (impor PDF): soal yang melewati batas sebaiknya dilaporkan per
   nomor soal, seperti soal yang gagal diekstrak, bukan dipotong diam-diam.
3. `KuisController` (`judul`, `deskripsi`) dan `BabController` (`namaBab`, `deskripsi`).

Kalau melewati batas, balas `400`, misalnya
`{ "status": "error", "message": "pertanyaan terlalu panjang (1.240 karakter, maksimal 1.000)" }`.
Frontend menampilkan `message` itu apa adanya di pop-up error.

Data lama yang sudah melebihi batas tidak perlu diubah; batasnya baru berlaku saat data itu
disimpan ulang.
