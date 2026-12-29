# MEBIEU

Media Belajar Interaktif Edukasi Universal: website responsif untuk semua kalangan (Sekolah/Kampus, Tim Kerja/Kantor, Komunitas/Umum, Kursus/Pelatihan, Organisasi/Kepanitiaan, Olahraga/Kebugaran, Keagamaan/Majelis, Keluarga/Rumah Tangga).

## Cara Menggunakan
1. Ekstrak file `MEBIEU_v1.62.26.zip`.
2. Buka `index.html` langsung di browser (Chrome, Edge, Firefox, Safari) pada PC, laptop, tablet, maupun HP.

## Fitur Utama
- **Beranda**: Sapaan, agenda terdekat, Buat Ruang baru, dan Gabung dengan Kode.
- **Ruang (Kelas)**: 6 tab (Absen, Jadwal, Tugas, Materi, Soal, Kuis) dengan input batas waktu dan lampiran PDF/Word.
- **Pengumuman**: Kirim dan kelola pengumuman real-time.
- **Bantuan**: Panduan cara kerja aplikasi.
- **Pengaturan**: Edit profil, foto, email, kategori penggunaan, tema Terang/Gelap, dan 5 palet warna.
- **Database Kosong**: Semua data awal disimpan di objek `db` pada `js/script.js` agar mudah dihubungkan ke Firebase Firestore atau REST API + WebSocket.
- **Tampilan**: Sticky header.
- **Sidebar desktop**: panel kaca yang bisa diciutkan, dengan menu dropdown Kelas. Menu Kelas dan Ruang Aktif baru muncul setelah ada ruang, dan mengikuti kategori ruang yang sedang aktif.
- **Skeleton loading**: bentuknya berbeda sesuai tampilan tiap halaman.
- **Ikon skeleton**: tiap bagian konten punya ikon sendiri saat memuat.
- **Desktop**: animasi sidebar, transisi halaman, dan warna sidebar yang berubah langsung.
- **Scroll**: Lenis smooth scrolling di semua perangkat (dimuat dari CDN, perlu internet).
- **Motion komponen (GSAP)**: animasi masuk, ikon menu, dan dialog di `js/motion.js` (GSAP dari CDN, perlu internet).
- **Tarik untuk memuat ulang**: di layar sentuh, tarik ke bawah dari paling atas (`js/refresh.js`).
- **Baru v1.25**: progres per ruang, label tenggat, kalender mingguan, salin/bagikan kode, kuis interaktif (`js/fitur.js`).
- **v1.26**: ruang, isi ruang, pengumuman, profil, dan tema tersimpan di perangkat (localStorage).
- **v1.27**: skeleton loading mengikuti bentuk tiap halaman (Progres, Kalender, Tenggat, Jadwal, Tugas, Kuis, dan lainnya).
- **v1.29**: klik ruang tetap di Beranda, hanya sidebar yang mengikuti ruang tersebut.
- **v1.31**: nama menu tenggat menyesuaikan kategori ruang.
- **v1.32**: skeleton tiap menu punya bentuk sendiri; tombol hapus pindah ke banner kartu ruang (dengan konfirmasi).
- **v1.33**: hapus ruang dengan animasi, kartu lain bergeser halus tanpa memuat ulang halaman.
- **v1.34**: loader saat halaman dimuat/di-refresh, warnanya mengikuti tema.
- **v1.35**: loading bar dan durasi skeleton mengikuti kualitas koneksi (`js/jaringan.js`).
- **v1.36**: refresh tetap di halaman yang sama, tidak kembali ke Beranda.
- **v1.37**: peran pembuat dan anggota, gabung lewat file undangan, kumpul tugas dan absen, hasil dikirim balik lewat file (`js/anggota.js`). Belum ada server.
- **v1.38**: Materi tidak lagi memakai batas waktu.
- **v1.39**: di HP, ketuk ruang masuk ke halaman ruang dengan tab menu di dalamnya (`js/ruang-hp.js`).
- **v1.40**: bar bawah HP berisi Beranda, Progres, Kalender, Info, Pengaturan; Keluar dan Bantuan pindah ke halaman Pengaturan.
- **v1.41**: di HP, tombol Bantuan pindah ke sebelah kanan pilihan Tema.
- **v1.42**: di HP, pilihan ruang di dalam halaman ruang dihapus; ganti ruang lewat Beranda.
- **v1.43**: tombol "Ke Beranda" di halaman Progres dihapus.
- **v1.44**: sidebar per ruang di tata letak desktop kembali seperti semula, termasuk mode "Situs desktop".
- **v1.45**: skeleton loading dibentuk langsung dari UI tiap halaman di semua perangkat (`js/rangka.js`).
- **v1.46**: HP: tombol kembali, geser antar tab, tab menempel, tombol "+" melayang, lembar bawah bisa ditarik tutup (`js/hp.js`).
- **v1.47**: HP: tombol kembali ditahan di Beranda, geser tab juga di area kosong, form naik penuh dari bawah.
- **v1.48**: HP: tombol "Tambah" di halaman kosong dihapus; menambah isi lewat tombol "+".
- **v1.49**: GSAP ScrollTrigger tersambung dengan Lenis; animasi tombol baru di semua perangkat (`js/tombol.js`).
- **v1.50**: GSAP ScrollTrigger dihapus; animasi GSAP lain, Lenis, dan animasi tombol tetap.
- **v1.51**: animasi semua tombol diganti menjadi efek 3D tekan (mengikuti warna tema).
- **v1.52**: sidebar desktop memakai hover highlight, bukan efek 3D.
- **v1.53**: sorotan sidebar desktop juga muncul saat menu diketuk dengan jari.
- **v1.54**: tombol "Buka Ruang" di kotak agenda Beranda dihapus.
- **v1.55**: Spotlight Card dan pilihan kursor kustom di Pengaturan, desktop dan HP (`js/kursor.js`).
- **v1.56**: perbaikan kursor kustom yang diam tertinggal di titik klik.
- **v1.57**: kursor kustom langsung mengikuti di laptop/PC tanpa perlu klik berulang; HP tetap memakai kursor asli (`js/kursor.js`).
- **v1.58**: kode yang tidak dipakai dihapus (variabel `calm` di `js/script.js`, kelas `.dsk-only`, dan keyframes `sh` serta `pulse` di CSS).
- **v1.59**: sistem kursor kustom dihapus (pilihan Kursor di Pengaturan dan `js/kursor.js` juga). Spotlight Card tetap, dipindah ke `js/spotlight.js`.
- **v1.60**: efek Spotlight Card (cahaya yang mengikuti kursor di atas kartu) dihapus bersama `js/spotlight.js` dan CSS-nya.
- **v1.61**: foto profil di header bukan lagi tombol; klik, efek hover/tekan, dan efek 3D dihapus.
- **v1.62**: teks yang digulir tidak lagi tembus ke celah di atas header (layar lebar) dan tidak tampak samar di belakang header saat digulir.
- **v1.62.9**: semua tombol kembali normal; efek 3D, efek terangkat/mengecil, dan pantulan ikon menu dihapus.
- **v1.62.10**: di HP, tombol Bantuan pindah ke bawah pilihan Warna Aksen, di atas tombol Keluar.
- **v1.62.11**: logo diganti dengan versi kode SVG (`assets/logo.svg`); `logo.png` dihapus.
- **v1.62.12**: tarik untuk memuat ulang di HP dan tablet diperbaiki (gerakan kecil jari tidak lagi membatalkan tarikan, jarak tarik lebih pendek), termasuk di halaman login setelah Keluar atau sesudah dimuat ulang.
- **v1.62.13**: tombol tab Masuk/Daftar dihapus, halaman Daftar tidak digulir, skeleton halaman masuk diperbarui.
- **v1.62.14**: halaman masuk di desktop memakai tata letak dua panel dengan tab Masuk/Daftar.
- **v1.62.15**: tombol tab Masuk/Daftar dihapus di semua perangkat, tampilan login dirapikan, animasi masuk dan skeleton loading diperhalus.
- **v1.62.16**: animasi ganti mode di halaman login diperbaiki (halus dan menutup sampai pojok layar).
- **v1.62.17**: mode terang/gelap selalu berganti; ikon header, sakelar Pengaturan, dan tombol halaman login kini satu status.
- **v1.62.18**: huruf, ikon, dan tata letak menyesuaikan ukuran serta rasio layar (HP, tablet, laptop, monitor besar).
- **v1.62.19**: animasi login baru (logo menyatu, sapuan ombak, lembar formulir bergelombang) yang mengikuti bentuk layar (`js/ombak.js`).
- **v1.62.20**: warna animasi halaman login (`js/ombak.js`) disamakan dengan palet Pengaturan; tombol dan tautan login mengikuti warna aksen dan mode terang/gelap.
- **v1.62.21**: pembersihan kode yang tidak dipakai: variabel `x`, `y`, `scale`, dan `rotation` yang tidak terbaca di `js/motion.js` dihapus tanpa mengubah tampilan.
- **v1.62.22**: halaman masuk/daftar tampil sebagai kartu di tengah dengan panel gelombang di kiri dan formulir di kanan, mulai dari layar 640px (laptop, tablet, dan HP mendatar). HP potret tetap susunan atas-bawah. Ukuran dan bentuk kartu berubah, komponen UI tetap.
- **v1.62.23**: pemindahan mode terang/gelap di halaman masuk dan daftar dibuat halus: warna kartu, teks, tombol, dan tepi gelombang bergerak bersama selama 0,7 detik. Tidak lagi bergantung pada View Transition, sehingga sama di semua perangkat dan browser.
- **v1.62.24**: halaman masuk/daftar di semua perangkat: tombol mengecil saat ditekan dan memantul saat dilepas; pergantian halaman lebih halus (isian keluar dan masuk dengan blur, klik tidak lagi tertahan hampir 1 detik); pesan kesalahan meluncur masuk; ikon mata berputar; kotak centang memantul; tulisan Kembali lebih terbaca di HP.
- **v1.62.25**: di HP potret, judul dan teks sambutan di halaman masuk/daftar dinaikkan sedikit (padding bawah hero ditambah 1,5 rem; di layar pendek ditambah 1,5 rem juga).
- **v1.62.26**: perbaikan glitch mode terang/gelap di halaman masuk: area di bawah kartu dan warna kartu, teks, tombol, serta garis kini berubah bersamaan dan halus (sebelumnya ada yang langsung berganti atau tertinggal). Pergantian halaman tidak lagi menyisakan jeda kosong yang panjang.
- **Animasi menu HP**: menu di HP dibuka dan ditutup dengan geser dan memudar (`css/style.css`); sidebar desktop tidak berubah.
- **Logo dan lebar sidebar desktop**: logo pindah dari kepala sidebar ke header, di sebelah kiri teks; teks MEBIEU di kepala sidebar dihapus; lebar sidebar dipersempit menjadi 152px, dan label yang panjang dipotong dengan titik-titik.
- **Tombol sidebar**: tombol ≡ di kepala sidebar dipindah ke kiri agar sejajar dengan ikon menu; perpindahannya kini halus mengikuti animasi sidebar (sebelumnya langsung melompat).
- **Header**: teks MEBIEU dibesarkan menjadi ukuran h1 (26 px) di desktop, 22 px di HP, dan 20 px di layar sangat kecil.
- **Informasi**: tombol Tulis Pengumuman di kotak kosong dihapus di semua perangkat; formulir di atas tetap ada.
- **Pembersihan**: tiga deklarasi CSS yang tidak berpengaruh dihapus (tinggi dasar `.topbar`, overflow-x ganda pada `.dsb`, dan display default pada `.d-head`) tanpa mengubah tampilan; aturan CSS yang tidak terpakai dihapus (selector `.hp-ruang .bottom-nav .kelas-only` dan deklarasi `.d-head` yang selalu ditimpa), serta ukuran huruf `.brand-text small` yang selalu ditimpa.
- **v1.62.27**: lupa sandi memakai kode OTP 6 angka (bukan tautan), perlu server di `otp-server/` (lihat PANDUAN.md); 5 kali gagal masuk mengunci tombol Masuk selama 5 menit.
