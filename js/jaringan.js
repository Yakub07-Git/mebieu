/* Kualitas koneksi + loading bar. Dimuat paling awal di <body>. */
const Jaringan = (() => {
  const UJI = 'https://cdn.jsdelivr.net/npm/lenis@1.3.1/package.json'; // file kecil untuk mengukur respons
  const JEDA = { cepat: 380, sedang: 700, lambat: 1600, offline: 300 };   // lama skeleton (ms)
  const root = document.documentElement;
  let ukur = null, mutu = '';

  const bar = document.createElement('div');
  bar.className = 'loadbar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  // Gabungan info browser (tidak ada di Safari/Firefox) dan hasil pengukuran sendiri
  function nilai() {
    if (!navigator.onLine) return 'offline';
    const tipe = navigator.connection && navigator.connection.effectiveType;
    if (/2g/.test(tipe) || ukur > 1000) return 'lambat';
    if (tipe === '3g' || ukur > 300) return 'sedang';
    return ukur === null ? 'sedang' : 'cepat';
  }
  function perbarui() {
    const baru = nilai();
    if (baru === mutu) return;
    const lama = mutu;
    root.dataset.net = mutu = baru;
    if (typeof showToast !== 'function') return;
    if (baru === 'offline') showToast('Koneksi terputus');
    else if (lama === 'offline') showToast('Koneksi kembali tersambung');
    else if (baru === 'lambat') showToast('Koneksi lambat');
  }
  async function periksa() {
    if (navigator.onLine && !document.hidden) {
      const batas = new AbortController(), t = setTimeout(() => batas.abort(), 5000), awal = performance.now();
      try {
        await fetch(UJI, { cache: 'no-store', signal: batas.signal });
        ukur = performance.now() - awal;
      } catch (e) {
        if (e.name === 'AbortError') ukur = 5000; // galat lain (mis. CDN diblokir): pakai hasil terakhir
      }
      clearTimeout(t);
    }
    perbarui();
  }

  // Loading bar: merayap selama masih ada tugas, penuh saat semua selesai
  const tugas = new Set();
  let p = 0, timer = 0, sembunyi = 0;
  const gambar = () => { bar.style.transform = `scaleX(${p})`; };
  function mulai(nama) {
    clearTimeout(sembunyi);
    if (!tugas.size) {
      p = 0;
      bar.style.transition = 'none'; gambar(); bar.offsetWidth; bar.style.transition = '';
    }
    tugas.add(nama);
    bar.classList.add('on');
    p = Math.max(p, 0.15); gambar();
    if (!timer) timer = setInterval(() => {
      p += (0.9 - p) * ({ cepat: 0.25, sedang: 0.12, lambat: 0.05, offline: 0.12 })[mutu];
      gambar();
    }, 200);
  }
  function selesai(nama) {
    if (!tugas.delete(nama) || tugas.size) return;
    clearInterval(timer); timer = 0;
    p = 1; gambar();
    sembunyi = setTimeout(() => bar.classList.remove('on'), 300);
  }

  addEventListener('online', () => { ukur = null; perbarui(); periksa(); });
  addEventListener('offline', perbarui);
  navigator.connection?.addEventListener?.('change', periksa);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) periksa(); });
  setInterval(periksa, 20000);

  perbarui();
  periksa();
  mulai('halaman');
  document.addEventListener('DOMContentLoaded', () => { p = Math.max(p, 0.6); gambar(); });
  addEventListener('load', () => selesai('halaman'));

  return { mulai, selesai, jeda: () => JEDA[mutu] };
})();
