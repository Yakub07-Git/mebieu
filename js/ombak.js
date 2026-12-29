/* Latar ombak halaman masuk. Kanvas mengikuti bentuk layar:
   tegak = lembar formulir di bawah (tepi atas bergelombang), lebar = panel di kanan (tepi kiri bergelombang). */
const Ombak = (() => {
  // Palet diambil dari Pengaturan (tema gelap dan terang). Urutan:
  // [aksen terang, dasar, gelap 1, gelap 2, gelap 3, tengah, aksen gelap, teks terang]
  const PALET = {
    navy:     ['#172a4a', '#0d1b36', '#12223f', '#172a4a', '#2a3d61', '#5d79a2', '#90b5e3', '#eef2f9'],
    noir:     ['#7d5f1b', '#0e0e10', '#151517', '#1c1c1f', '#333237', '#866c43', '#c9a24b', '#f5eee8'],
    mocha:    ['#91512f', '#1e130d', '#251810', '#2c1d15', '#463327', '#8e6045', '#d38e63', '#f6eee5'],
    forest:   ['#193c32', '#102a23', '#143028', '#193c32', '#2d554a', '#838e6a', '#d9c38b', '#f2ede2'],
    burgundy: ['#701d31', '#1b1517', '#221a1c', '#271e21', '#40333a', '#905e68', '#e08a9d', '#f9f6f1'],
  };
  // Lapisan: [tinggi, kemiringan, ayunan, fase, warna]
  const ADEGAN = {
    masuk: { dasar: 1, lapis: [[.58, -.05, .075, 0, 7], [.51, -.06, .07, .35, 6], [.44, -.07, .065, .7, 5], [.36, -.07, .06, 1.05, 4], [.28, -.06, .055, 1.4, 3], [.19, -.05, .05, 1.75, 2]] },
    lain:  { dasar: 0, lapis: [[.34, .46, .05, .2, 7], [.27, .44, .05, .5, 6], [.20, .42, .05, .8, 5], [.13, .40, .05, 1.1, 7], [.07, .38, .05, 1.4, 6], [0, .36, .05, 1.7, 0]] },
  };
  const diam = matchMedia('(prefers-reduced-motion: reduce)');
  const jepit = (t) => Math.min(1, Math.max(0, t));
  const halus = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
  const antara = (a, b, t) => a + (b - a) * t;
  const campur = (a, b, t) => {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    return `rgb(${[16, 8, 0].map(s => Math.round(antara(x >> s & 255, y >> s & 255, t))).join(',')})`;
  };

  let el, kartu, kanvas, g, raf, pengamat, warna, lembar;
  let asal = 'masuk', tujuan = 'masuk', tGanti = -1e9, mode = 'jalan', tSapu = 0;

  function baca() {
    const akar = document.documentElement;
    warna = PALET[akar.dataset.accent] || PALET.navy;
    // Tombol dan tautan memakai aksen yang terbaca di tema yang sedang tampil
    const gelap = akar.dataset.theme === 'dark';
    el.style.setProperty('--dasar', warna[1]);
    el.style.setProperty('--a1', gelap ? warna[5] : warna[0]);
    el.style.setProperty('--a2', gelap ? warna[4] : warna[5]);
    el.style.setProperty('--a3', warna[6]);
  }

  // Isi daerah di atas sebuah garis lengkung
  function isi(lebar, y, cat) {
    g.beginPath();
    g.moveTo(0, -2000);
    for (let i = 0; i <= 40; i++) g.lineTo(lebar * i / 40, y(i / 40));
    g.lineTo(lebar, -2000);
    g.fillStyle = cat;
    g.fill();
  }

  function gambar(kini = performance.now()) {
    const w = kanvas.clientWidth, h = kanvas.clientHeight, rasio = Math.min(devicePixelRatio || 1, 2);
    if (kanvas.width !== Math.round(w * rasio) || kanvas.height !== Math.round(h * rasio)) { kanvas.width = Math.round(w * rasio); kanvas.height = Math.round(h * rasio); }
    g.setTransform(rasio, 0, 0, rasio, 0, 0);
    if (mode === 'splash') { g.fillStyle = warna[0]; g.fillRect(0, 0, w, h); return; }

    const samping = kartu.offsetLeft > 40;
    const W = samping ? kartu.offsetLeft : w;
    const H = samping ? h : Math.max(170, Math.min(kartu.offsetTop - el.scrollTop, innerHeight));
    const t = diam.matches ? 0 : kini / 1000;
    const p = diam.matches ? 1 : jepit((kini - tGanti) / 1000), e = halus(p), gelombang = Math.sin(Math.PI * p);
    const a = ADEGAN[asal], b = ADEGAN[tujuan];

    g.fillStyle = campur(warna[a.dasar], warna[b.dasar], e);
    g.fillRect(0, 0, w, h);
    b.lapis.forEach((lb, i) => {
      const la = a.lapis[i];
      const tinggi = antara(la[0], lb[0], e) + gelombang * (.46 - i * .025);
      const miring = antara(la[1], lb[1], e) - gelombang * .55;
      const ayun = antara(la[2], lb[2], e), fase = antara(la[3], lb[3], e);
      isi(W + 80, (x) => {
        const u = x * (W + 80) / W;
        return H * (tinggi + miring * (u - .5) + ayun * Math.sin(u * 4.4 + fase + t * .6));
      }, campur(warna[la[4]], warna[lb[4]], e));
    });

    // Sapuan diagonal dari kiri bawah (setelah splash)
    if (mode === 'sapu') {
      const q = (kini - tSapu) / 1150;
      if (q >= 1) mode = 'jalan';
      else [7, 6, 3, 1, 0].forEach((c, n) => {
        const k = 4 - n, d = halus(jepit((q - k * .09) / .64)) * 1.6 - .25;
        isi(w, (x) => h * (1 + x - 2 * d + .07 * Math.sin(x * 5 + k + q * 5)), warna[c]);
      });
    }

    // Tepi lembar formulir: warna diambil dari kartu setiap frame agar ikut transisi mode
    lembar = getComputedStyle(kartu).backgroundColor || '#ffffff';
    const c0 = kanvas.getBoundingClientRect(), r = kartu.getBoundingClientRect(), goyang = Math.sin(t * .9) * 4;
    // Posisi lembar relatif terhadap kanvas (kanvas bisa lebih kecil dari layar di layar lebar)
    const kiri = r.left - c0.left, atas = r.top - c0.top;
    const tepi = (geser, cat) => {
      g.beginPath();
      if (samping) {
        const s = Math.max(28, Math.min(64, w * .04)), x = kiri - geser;
        g.moveTo(kiri + 2, -4);
        g.lineTo(x - s * .15, -4);
        g.bezierCurveTo(x - s * 1.2 - goyang, h * .3, x + s * .2 + goyang, h * .66, x - s * .8, h + 4);
        g.lineTo(kiri + 2, h + 4);
      } else {
        const s = Math.max(22, Math.min(64, w * .1)), y = atas - geser;
        g.moveTo(0, atas + 2);
        g.lineTo(0, y - s * .2);
        g.bezierCurveTo(w * .3, y + s * .2 + goyang, w * .62, y - s * .9 - goyang, w, y - s);
        g.lineTo(w, atas + 2);
      }
      g.fillStyle = cat;
      g.fill();
    };
    g.globalAlpha = .85; tepi(10, warna[7]); tepi(5, warna[6]);
    g.globalAlpha = 1; tepi(0, lembar);
  }

  const putar = (kini) => { gambar(kini); raf = requestAnimationFrame(putar); };

  return {
    pasang(akar, lembarForm) {
      el = akar; kartu = lembarForm;
      kanvas = document.createElement('canvas');
      kanvas.className = 'au-ombak';
      kanvas.setAttribute('aria-hidden', 'true');
      el.appendChild(kanvas);
      g = kanvas.getContext('2d');
      asal = tujuan = 'masuk'; tGanti = -1e9; mode = 'jalan';
      baca();
      // warna langsung digambar ulang saat mode atau palet diganti
      pengamat = new MutationObserver(() => { baca(); gambar(); });
      pengamat.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(putar);
    },
    splash() { mode = 'splash'; gambar(); },
    sapu() { mode = 'sapu'; tSapu = performance.now(); },
    tuntas() { mode = 'jalan'; },
    ganti(hal, animasi = true) {
      const baru = hal === 'masuk' ? 'masuk' : 'lain';
      if (baru === tujuan && !animasi) return;
      asal = tujuan; tujuan = baru;
      tGanti = animasi ? performance.now() : -1e9;
    },
    lepas() { cancelAnimationFrame(raf); pengamat?.disconnect(); },
  };
})();
