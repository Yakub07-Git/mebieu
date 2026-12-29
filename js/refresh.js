/* Tarik ke bawah dari paling atas untuk memuat ulang halaman (HP dan tablet). */
(() => {
  const LIMIT = 70; // jarak tarik (px, setelah diredam) untuk memuat ulang
  const GESER = 8;  // gerakan kecil jari diabaikan sebelum arah ditentukan
  const el = document.createElement('div');
  el.className = 'ptr';
  el.setAttribute('role', 'status');
  el.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Muat ulang"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>';
  document.body.appendChild(el);
  let x = 0, y = 0, pull = 0, asal = null, active = false, tarik = false, busy = false;

  // Di halaman login, posisi gulir aplikasi di belakangnya tidak dihitung.
  // Toleransi 1px karena scroll halus bisa berhenti di angka pecahan.
  const diAtas = (t) => {
    if (!document.getElementById('auth') && window.scrollY > 1) return false;
    for (let n = t; n && n !== document.body && n !== document.documentElement; n = n.parentElement)
      if (n.scrollTop > 1) return false;
    return true;
  };
  const draw = (d) => {
    el.style.transform = `translate(-50%, ${d}px)`;
    el.style.opacity = Math.min(d / LIMIT, 1);
    el.firstChild.style.transform = `rotate(${d * 3}deg)`;
    el.classList.toggle('ready', d >= LIMIT);
  };
  const reset = () => { active = tarik = false; pull = 0; el.classList.add('back'); draw(0); };

  addEventListener('touchstart', (e) => {
    if (busy) return;
    reset();
    const t = e.target;
    if (e.touches.length !== 1 || (window.visualViewport?.scale || 1) > 1.01 ||
      document.body.classList.contains('locked') ||
      t.closest('.modal-backdrop, .dsb, .sidebar') ||
      // kolom isian yang sedang diketik tidak memicu muat ulang
      (t === document.activeElement && t.matches('input, textarea, select')) ||
      !diAtas(t)) return;
    active = true; asal = t;
    x = e.touches[0].clientX; y = e.touches[0].clientY;
  }, { passive: true });

  addEventListener('touchmove', (e) => {
    if (!active) return;
    const dy = e.touches[0].clientY - y, dx = Math.abs(e.touches[0].clientX - x);
    if (e.touches.length > 1) return reset();
    if (!tarik) {
      if (Math.max(dx, Math.abs(dy)) < GESER) return;
      if (dy <= dx || !diAtas(asal)) return reset();
      tarik = true;
      el.classList.remove('back');
    }
    if (e.cancelable) e.preventDefault(); // browser tidak mengambil alih gerakan tarik
    pull = Math.max(0, Math.min((dy - GESER) * 0.5, 120));
    draw(pull);
  }, { passive: false });

  addEventListener('touchend', () => {
    if (!active) return;
    if (pull < LIMIT) return reset();
    active = false; busy = true;
    el.classList.add('back', 'spin'); draw(LIMIT);
    setTimeout(() => location.reload(), 500);
    // Cadangan bila browser gagal memuat ulang: bisa dicoba lagi
    setTimeout(() => { busy = false; el.classList.remove('spin'); reset(); }, 8000);
  });
  addEventListener('touchcancel', () => { if (!busy) reset(); });
})();
