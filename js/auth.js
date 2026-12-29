/* Masuk, daftar, dan atur ulang sandi lewat Firebase Authentication. */
const Masuk = (() => {
  const KUNCI = 'mebieu-sesi', HALAMAN = 'mebieu-hal';
  const diam = matchMedia('(prefers-reduced-motion: reduce)');
  const ikon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MATA = '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  const G = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.500c0-1.600-.1-2.700-.4-4H24v7.500h12c-.5 3-2.300 5.200-4.600 6.800l7 5.400C42.600 36.400 45 31 45 24.500z"/><path fill="#34A853" d="M24 46c6 0 11-2 14.500-5.800l-7-5.400c-2 1.400-4.500 2.200-7.500 2.200-5.800 0-10.600-3.8-12.4-9.100l-7.2 5.600C8 40.800 15.400 46 24 46z"/><path fill="#FBBC05" d="M11.600 27.900a13 13 0 010-7.800l-7.2-5.6a22 22 0 000 19z"/><path fill="#EA4335" d="M24 11c3.3 0 6.200 1.1 8.500 3.3l6.200-6.200C35 4.600 30 2 24 2 15.4 2 8 7.200 4.4 14.500l7.200 5.600C13.4 14.8 18.200 11 24 11z"/></svg>';

  const isian = (nama, tipe, teks, auto, d) => `<div class="au-field">${ikon(d)}<input name="${nama}" type="${tipe}" placeholder="${teks}" aria-label="${teks}" autocomplete="${auto}">${tipe === 'password' ? `<button type="button" class="au-eye" aria-label="Tampilkan sandi">${ikon(MATA + '<path class="coret" d="M3 3l18 18"/>')}</button>` : ''}</div>`;
  const surel = () => isian('email', 'email', 'Alamat email', 'email', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>');
  const sandi = (teks = 'Kata sandi', auto = 'new-password', nama = 'sandi') => isian(nama, 'password', teks, auto, '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>');
  const tombol = (t) => `<p class="au-msg" role="alert"></p><button class="au-main">${t}</button>`;
  const tautan = (ke, t) => `<button type="button" class="au-link" data-ke="${ke}">${t}</button>`;
  const google = (t) => `<div class="au-or">atau lanjut dengan</div><button type="button" class="au-google">${G}${t}</button>`;

  const GAGAL = 'mebieu-gagal', MAKS = 5, JEDA = 5 * 60e3;
  const SALAH_SANDI = ['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'];
  let gagal = { n: 0, sampai: 0 }, jam = 0, kode = '';
  try { gagal = JSON.parse(localStorage.getItem(GAGAL)) || gagal; } catch (e) {}
  const catat = () => { try { localStorage.setItem(GAGAL, JSON.stringify(gagal)); } catch (e) {} };
  const bebas = () => { gagal = { n: 0, sampai: 0 }; catat(); };
  const kotak = () => `<div class="au-otp">${'<span></span>'.repeat(6)}<input name="kode" inputmode="numeric" autocomplete="one-time-code" aria-label="Kode OTP 6 angka"></div>`;
  let el, kini, gulir, email = '', nama = '', ingat = true, sibuk = false;
  const HAL = {
    masuk: [1, 'Selamat datang lagi.', () => 'Yuk lanjut belajar, ruangmu sudah menunggu.', () => `${surel()}${sandi('Kata sandi', 'current-password')}
      <div class="au-row"><label><input type="checkbox" name="ingat" checked>Ingat aku</label>${tautan('lupa', 'Lupa kata sandi?')}</div>${tombol('Masuk')}${google('Masuk dengan Google')}<p class="au-foot">Baru di MEBIEU? ${tautan('daftar', 'Buat akun')}</p>`],
    daftar: [2, 'Mulai belajar bareng.', () => 'Buat akun, lalu buka ruang pertamamu.', () => `${isian('nama', 'text', 'Nama lengkap', 'name', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')}${surel()}${sandi('Kata sandi (min. 8 karakter)')}${tombol('Daftar')}${google('Daftar dengan Google')}<p class="au-foot">Sudah punya akun? ${tautan('masuk', 'Masuk')}</p>`],
    lupa: [2, 'Lupa sandi?', () => 'Tenang, kita kirim kode 6 angka ke emailmu.', () => `<h2>Atur ulang sandi</h2>${surel()}${tombol('Kirim kode')}<p class="au-foot">${tautan('masuk', 'Kembali ke Masuk')}</p>`],
    otp: [2, 'Cek emailmu.', () => `Jika ${email} terdaftar, kodenya sudah dikirim.`, () => `<h2>Masukkan kode OTP</h2>${kotak()}${tombol('Verifikasi')}<p class="au-foot">Belum dapat kode? <button type="button" class="au-link au-ulang">Kirim ulang</button></p>`],
    baru: [2, 'Sandi baru.', () => 'Buat sandi yang belum pernah kamu pakai.', () => `<h2>Ganti sandi</h2>${sandi('Sandi baru (min. 8 karakter)')}${sandi('Ulangi sandi baru', 'new-password', 'ulang')}${tombol('Simpan sandi')}`],
  };
  const $ = (s) => el.querySelector(s);
  const gerak = (node, frames, ms = 220) => diam.matches ? Promise.resolve() : node.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished;
  const pesan = (t, ok) => {
    const m = $('.au-msg'); m.textContent = t; m.classList.toggle('ok', !!ok);
    if (t && !diam.matches) m.animate([{ opacity: 0, translate: '0 -6px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  };

  const KELUAR = 'cubic-bezier(.22,1,.36,1)';
  const tunggu = (ms) => new Promise(r => setTimeout(r, ms));
  const masukkan = (node, frames, duration, delay = 0, easing = KELUAR) => node.animate(frames, { duration, delay, easing, fill: 'backwards' });
  // Judul tersingkap dari kiri ke kanan, isian muncul satu per satu
  function singkap(jeda) {
    el.querySelectorAll('.au-teks>*').forEach((n, i) => masukkan(n, [{ clipPath: 'inset(-20% 100% -20% 0)', opacity: 0 }, { clipPath: 'inset(-20% -5% -20% 0)', opacity: 1 }], 650, jeda + i * 160, 'cubic-bezier(.45,0,.2,1)'));
  }
  function berurutan(jeda) {
    el.querySelectorAll('form>*,.au-box>.au-foot').forEach((n, i) => masukkan(n, [{ opacity: 0, translate: '0 14px', filter: 'blur(5px)' }, { opacity: 1, translate: '0 0', filter: 'blur(0px)' }], 560, jeda + i * 50));
  }

  /* Pembuka: dua potong logo menyatu, nama muncul, lalu ombak menyapu dan formulir naik */
  async function pembuka() {
    const merek = $('.au-brand'), kartu = $('.au-card'), kembali = $('.au-back');
    document.getElementById('pageLoader')?.remove();
    Ombak.splash();
    const tampil = !merek.hidden;
    merek.hidden = false;
    const r = merek.getBoundingClientRect(), l = $('.au-logo').getBoundingClientRect();
    const skala = Math.min(1.8, innerWidth * .7 / r.width);
    const x = innerWidth / 2 - (r.left + r.width / 2), y = innerHeight / 2 - (r.top + r.height / 2);
    const xLogo = x + (r.left + r.width / 2 - (l.left + l.width / 2)) * skala;
    const di = (dx) => `translate(${dx}px,${y}px) scale(${skala})`;
    const anim = [merek.animate([
      { transform: di(xLogo), offset: 0 }, { transform: di(xLogo), offset: .34, easing: KELUAR }, { transform: di(x), offset: .55 },
      { transform: di(x), offset: .62, easing: 'cubic-bezier(.65,0,.25,1)' }, { transform: 'none', offset: 1 }], { duration: 2600, fill: 'backwards' })];
    const [atas, bawah] = el.querySelectorAll('.au-logo img');
    anim.push(masukkan(atas, [{ opacity: 0, translate: '130% -110%', rotate: '50deg' }, { opacity: 1, translate: '0 0', rotate: '0deg' }], 720, 120));
    anim.push(masukkan(bawah, [{ opacity: 0, translate: '-130% 110%', rotate: '50deg' }, { opacity: 1, translate: '0 0', rotate: '0deg' }], 720, 120));
    anim.push(masukkan($('.au-nama'), [{ clipPath: 'inset(0 100% 0 0)', opacity: 0 }, { clipPath: 'inset(0 -5% 0 0)', opacity: 1 }], 520, 900));
    const samping = kartu.offsetLeft > 40;
    anim.push(masukkan(kartu, [{ translate: samping ? '115% 0' : '0 115%' }, { translate: '0 0' }], 900, 2050));
    anim.push(masukkan($('.au-mode'), [{ opacity: 0 }, { opacity: 1 }], 400, 2600));
    singkap(2250); berurutan(2400);
    el.querySelectorAll('.au-teks>*,form>*,.au-box>.au-foot').forEach(n => anim.push(...n.getAnimations()));
    if (!tampil) { anim.push(masukkan(kembali, [{ opacity: 0 }, { opacity: 1 }], 300, 2600)); }
    let lewati;
    const dilewati = new Promise(res => { lewati = () => { anim.forEach(n => n.finish()); Ombak.tuntas(); res(); }; });
    el.addEventListener('pointerdown', lewati, { once: true });
    const sapu = setTimeout(() => Ombak.sapu(), 1600);
    await Promise.race([dilewati, tunggu(3100)]);
    clearTimeout(sapu);
    el.removeEventListener('pointerdown', lewati);
    Ombak.tuntas();
    merek.hidden = !tampil;
  }

  async function ke(hal) {
    if (sibuk || hal === kini) return;
    sibuk = true;
    const [, judul, sub, isi] = HAL[hal];
    const form = $('form'), atas = $('.au-teks'), kartu = $('.au-card'), pertama = !kini;
    let pudar = [];
    if (!pertama && !diam.matches) {
      pudar = [form, atas].map(n => n.animate([{ opacity: 1, translate: '0 0', filter: 'blur(0px)' }, { opacity: 0, translate: '0 -10px', filter: 'blur(5px)' }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }));
      await pudar[0].finished;
    }
    kini = hal;
    const tinggiLama = kartu.offsetTop;
    if (gulir) gulir.scrollTo(0, { immediate: true, force: true }); else el.scrollTop = 0;
    if (['masuk', 'daftar', 'lupa'].includes(hal)) try { sessionStorage.setItem(HALAMAN, hal); } catch (e) {} // bertahan saat dimuat ulang
    el.classList.toggle('tanpa-gulir', hal === 'daftar');
    $('.au-brand').hidden = hal !== 'masuk';
    $('.au-back').hidden = hal === 'masuk';
    atas.innerHTML = '<h1></h1><p></p>';
    atas.children[0].textContent = judul;
    atas.children[1].textContent = sub();
    form.innerHTML = isi();
    if (hal === 'masuk') hitungMundur();
    if (email && form.elements.email) form.elements.email.value = email;
    pudar.forEach(n => n.cancel());
    Ombak.ganti(hal, !pertama);
    if (!diam.matches) {
      if (pertama) await pembuka();
      else {
        // lembar formulir bergeser halus saat tingginya berubah
        const beda = tinggiLama - kartu.offsetTop;
        if (beda) masukkan(kartu, [{ translate: `0 ${beda}px` }, { translate: '0 0' }], 700);
        singkap(90); berurutan(40);
        await tunggu(560);
      }
    }
    if (!el) return;
    sibuk = false;
  }

  const gelap = () => document.documentElement.dataset.theme === 'dark';
  let tutupTema = 0;
  /* Tombol matahari/bulan: warna berubah halus lewat transisi CSS (berjalan juga di browser tanpa View Transition),
     dan tersimpan di Pengaturan */
  function gantiMode(b) {
    const baru = gelap() ? 'light' : 'dark';
    const akar = b.closest('#auth');
    b.setAttribute('aria-pressed', baru === 'dark');
    if (!akar || matchMedia('(prefers-reduced-motion: reduce)').matches) { setTheme(baru); return; }
    clearTimeout(tutupTema);
    akar.classList.add('au-ganti');
    void akar.offsetWidth; // transisi siap sebelum warna berubah
    setTheme(baru);
    tutupTema = setTimeout(() => akar.classList.remove('au-ganti'), 760);
  }

  function selesai() {
    if (!el) return;
    try { localStorage.setItem(KUNCI, '1'); sessionStorage.removeItem(HALAMAN); } catch (e) {}
    if (typeof db !== 'undefined') {
      if (typeof simpan === 'function') simpan();
      if (typeof applyTheme === 'function') applyTheme();
      if (typeof navigate === 'function') navigate('home');
    }
    const lama = el;
    gulir?.destroy();
    gulir = null;
    el = kini = null;
    sibuk = false;
    lama.style.pointerEvents = 'none';
    kunci(false);
    gerak(lama, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.04)' }], 380).then(() => { Ombak.lepas(); lama.remove(); });
  }

  // Hitung mundur selama tombol Masuk terkunci
  function hitungMundur() {
    clearInterval(jam);
    if (!gagal.sampai) return;
    const tik = () => {
      if (!el || kini !== 'masuk') return clearInterval(jam);
      const s = Math.ceil((gagal.sampai - Date.now()) / 1000);
      $('.au-main').disabled = s > 0;
      if (s > 0) {
        $('.au-msg').classList.remove('ok');
        $('.au-msg').textContent = `Terlalu banyak percobaan. Coba lagi dalam ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.`;
      } else { clearInterval(jam); bebas(); pesan('Silakan coba masuk lagi.', true); }
    };
    jam = setInterval(tik, 1000);
    tik();
  }

  async function server(aksi, data) {
    if (typeof OTP_URL === 'undefined' || !OTP_URL) throw { pesan: 'OTP belum aktif: isi OTP_URL di js/config.js' };
    let j;
    try { j = await (await fetch(OTP_URL, { method: 'POST', body: JSON.stringify({ aksi, email, ...data }) })).json(); }
    catch (e) { throw { pesan: 'Server OTP tidak bisa dihubungi.' }; }
    if (!j.ok) throw { pesan: j.pesan };
  }

  function kirim(e) {
    e.preventDefault();
    const f = e.target, v = (n) => f.elements[n]?.value.trim() ?? '', tbl = f.querySelector('.au-main');
    const salah = (t) => { pesan(t); gerak(f, [0, -8, 8, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 320); };
    if (sibuk || tbl.classList.contains('muat')) return;
    if (kini === 'masuk' && gagal.sampai > Date.now()) return;
    if (kini === 'otp' && !/^\d{6}$/.test(v('kode'))) return salah('Isi 6 angka kode OTP.');
    if (kini === 'baru' && v('sandi').length < 8) return salah('Sandi minimal 8 karakter.');
    if (kini === 'baru' && v('sandi') !== v('ulang')) return salah('Kedua sandi belum sama.');
    if (f.elements.nama && !v('nama')) return salah('Isi nama lengkapmu.');
    if (f.elements.email && !/^\S+@\S+\.\S+$/.test(v('email'))) return salah('Tulis email yang benar, contoh: nama@email.com');
    if (kini === 'masuk' && !v('sandi')) return salah('Isi kata sandimu.');
    if (kini === 'daftar' && v('sandi').length < 8) return salah('Sandi minimal 8 karakter.');
    if (f.elements.email) email = v('email');
    if (f.elements.nama) nama = v('nama');
    if (f.elements.ingat) ingat = f.elements.ingat.checked;
    pesan('');
    tbl.classList.add('muat');
    const asal = kini;
    jalankan(v).then(() => { tbl.classList.remove('muat'); if (asal === 'masuk') bebas(); }, (x) => {
      tbl.classList.remove('muat');
      if (asal === 'masuk' && SALAH_SANDI.includes(x.code)) {
        gagal.n++;
        if (gagal.n >= MAKS) gagal.sampai = Date.now() + JEDA;
        catat();
        if (gagal.sampai) return hitungMundur();
        return salah(`Email atau sandi salah. Sisa ${MAKS - gagal.n} percobaan.`);
      }
      salah(x.pesan || PESAN[x.code] || 'Gagal: ' + (x.code || x.message));
    });
  }

  const PESAN = { 'auth/invalid-credential': 'Email atau sandi salah.', 'auth/email-already-in-use': 'Email sudah terdaftar.', 'auth/popup-closed-by-user': 'Login Google dibatalkan.', 'auth/network-request-failed': 'Periksa koneksi internet.', 'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.' };
  const siapkan = () => {
    if (!window.firebase?.apps.length) throw { message: 'isi js/config.js dulu' };
    return firebase.auth();
  };
  const simpanSesi = (a) => a.setPersistence(ingat ? 'local' : 'session');
  async function jalankan(v) {
    const asal = kini, pindah = (hal) => (el && kini === asal ? ke(hal) : null);
    if (asal === 'lupa') { await server('minta'); return pindah('otp'); }
    if (asal === 'otp') { const k = v('kode'); await server('cek', { kode: k }); kode = k; return pindah('baru'); }
    if (asal === 'baru') {
      await server('ganti', { kode, sandi: v('sandi') });
      kode = ''; bebas();
      await pindah('masuk');
      return pesan('Sandi berhasil diganti. Silakan masuk.', true);
    }
    const a = siapkan();
    await simpanSesi(a);
    if (kini === 'masuk') return a.signInWithEmailAndPassword(email, v('sandi'));
    const { user } = await a.createUserWithEmailAndPassword(email, v('sandi'));
    await user.updateProfile({ displayName: nama });
    db.profile.name = nama; simpan();
  }
  async function lewatGoogle() {
    try { const a = siapkan(); await a.signInWithPopup(new firebase.auth.GoogleAuthProvider()); }
    catch (x) { pesan(PESAN[x.code] || 'Gagal: ' + (x.code || x.message)); }
  }

  /* Kunci aplikasi di belakang agar tidak bisa difokus atau diklik */
  function kunci(ya) {
    [...document.body.children].forEach(n => { if (n.id !== 'auth' && n.id !== 'pageLoader') n.inert = ya; });
  }

  function buka() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'auth';
    el.setAttribute('data-lenis-prevent', '');
    el.innerHTML = `<main class="au-wrap"><button type="button" class="au-mode" data-tema-anim aria-label="Mode gelap"><svg class="t-ikon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="t-surya"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/></g><path class="t-bulan" d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg></button><div class="au-brand"><span class="au-logo"><img src="assets/logo.svg" alt=""><img src="assets/logo.svg" alt=""></span><span class="au-nama">MEBIEU</span></div><button type="button" class="au-back" data-ke="masuk" hidden>${ikon('<path d="M19 12H5M11 6l-6 6 6 6"/>')}Kembali</button><header class="au-hero"><div class="au-teks"></div></header>
      <section class="au-card"><div class="au-box"><form novalidate></form></div></section></main>`;
    document.body.appendChild(el);
    kunci(true);
    Ombak.pasang(el, $('.au-card'));
    // Scroll halus yang sama dengan halaman lain, untuk area gulir halaman login
    if (window.Lenis && !diam.matches) gulir = new Lenis({
      wrapper: el, content: $('.au-wrap'), autoRaf: true, lerp: 0.085, syncTouch: true, syncTouchLerp: 0.08,
      virtualScroll: ({ event }) => kini !== 'daftar' && !(event.touches && event.touches.length > 1)
    });
    $('.au-mode').setAttribute('aria-pressed', gelap());
    el.addEventListener('submit', kirim);
    const isiKotak = (i) => {
      i.value = i.value.replace(/\D/g, '').slice(0, 6);
      i.parentNode.querySelectorAll('span').forEach((n, x) => { n.textContent = i.value[x] || ''; n.classList.toggle('aktif', x === Math.min(i.value.length, 5)); });
    };
    el.addEventListener('input', (e) => { if (e.target.name === 'kode') isiKotak(e.target); });
    el.addEventListener('focusin', (e) => { if (e.target.name === 'kode') isiKotak(e.target); });
    // Setelah keyboard ditutup, halaman Daftar kembali ke posisi semula
    el.addEventListener('focusout', () => setTimeout(() => {
      if (el && kini === 'daftar' && getComputedStyle(el).overflowY === 'hidden') el.scrollTop = 0;
    }, 300));
    let tekan = null;
    const lepas = () => {
      if (!tekan) return;
      const b = tekan; tekan = null;
      b.classList.remove('tekan');
      if (!diam.matches) b.animate([{ transform: 'scale(.93)' }, { transform: 'scale(1.025)', offset: .6 }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || e.button > 0) return;
      tekan = b; b.classList.add('tekan');
    });
    addEventListener('pointerup', lepas);
    addEventListener('pointercancel', lepas);
    // Mikro: ikon mata berputar saat sandi ditampilkan atau disembunyikan, kotak centang memantul
    el.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox' && !diam.matches) e.target.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.14)', offset: .5 }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('au-main')) { e.preventDefault(); kirim({ preventDefault() {}, target: $('form') }); }
      else if (b.dataset.ke) ke(b.dataset.ke);
      else if (b.classList.contains('au-ulang')) server('minta').then(() => pesan('Kode baru sudah dikirim.', true), (x) => pesan(x.pesan));
      else if (b.classList.contains('au-eye')) {
        const i = b.previousElementSibling, lihat = i.type === 'password';
        i.type = lihat ? 'text' : 'password';
        b.querySelector('.coret').style.display = lihat ? 'none' : '';
        b.setAttribute('aria-label', lihat ? 'Sembunyikan sandi' : 'Tampilkan sandi');
        if (!diam.matches) b.querySelector('svg').animate([{ transform: 'rotate(-18deg) scale(.7)', opacity: .4 }, { transform: 'rotate(0) scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      } else if (b.classList.contains('au-mode')) gantiMode(b);
      else if (b.classList.contains('au-google')) lewatGoogle();
    });
    let awal;
    try { awal = sessionStorage.getItem(HALAMAN); } catch (e) {}
    ke(HAL[awal] ? awal : 'masuk');
  }


  return {
    buka, selesai, nama: () => nama,
    keluar() {
      try { localStorage.removeItem(KUNCI); sessionStorage.removeItem(KUNCI); } catch (e) {}
      window.firebase?.apps.length ? firebase.auth().signOut() : buka();
    },
  };
})();
// Sudah pernah masuk: tunggu Firebase memulihkan sesi, jangan tampilkan layar login dulu
let adaSesi; try { adaSesi = localStorage.getItem('mebieu-sesi'); } catch (e) {}
if (!window.firebase || !adaSesi) Masuk.buka();
