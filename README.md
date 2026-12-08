# feed — @efdeyeee

Web statis minimalis untuk membuat desain quote bergaya **@efdeyeee** (*Quotes & Catatan Harian*) sekaligus galeri preview feed lokal, siap deploy di **GitHub Pages** (`https://accfd.github.io/feed/`).

## Fitur
- **Presisi 1:1 Template Canva `@efdeyeee`:** Ukuran default `1080 × 1350 px` (`4:5 Feed`), background putih polos (`#FFFFFF`), font `Arial Nova — Cetak Ringan`, rata kiri, dan watermark asli **Creative Post by FDY**.
- **Auto-Size Typography:** Ukuran font otomatis menyesuaikan panjang teks (`70px` untuk quote pendek, mengecil rapi untuk paragraf panjang), bisa juga diatur manual.
- **Galeri Lokal + Preview Grid IG 3 Kolom:** Semua feed yang disimpan / di-download / di-share otomatis masuk galeri lokal (`IndexedDB`), bisa dilihat dalam grid 3 kolom ala profil Instagram, ditandai **Draft / Sudah Post**, dan diedit ulang kapan saja.
- **Multi-Slide Carousel:** Tambah hingga 10 slide untuk postingan carousel Instagram.
- **Rasio Lengkap:** `4:5 Feed`, `3:4 Grid`, `1:1 Square`, dan `9:16 Story`.
- **Langsung Share ke Instagram (di HP):** Tombol **Share ke IG** memakai *Web Share API* agar langsung membuka menu Share HP ke Instagram Feed/Story (tetap bisa pilih lagu/musik di aplikasi Instagram) sambil otomatis menyalin caption.

## Aktifkan GitHub Pages
1. Buka repository `https://github.com/accfd/feed` → **Settings** → **Pages**.
2. Pada **Build and deployment → Source**, pilih **Deploy from a branch**.
3. Pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
4. Tunggu ~1 menit, aplikasi langsung aktif di **`https://accfd.github.io/feed/`**.
