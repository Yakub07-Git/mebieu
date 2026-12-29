/* Sistem motion komponen (GSAP). Jika GSAP gagal dimuat atau animasi dikurangi,
   semua konten tetap tampil tanpa animasi. */
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('gs');
  gsap.defaults({ duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
  const clear = 'transform,opacity,visibility';

  // Dialog: panel naik, isi muncul berurutan
  const backdrop = document.getElementById('modalBackdrop');
  let wasOpen = false;
  new MutationObserver(() => {
    const open = backdrop.classList.contains('open');
    if (open && !wasOpen) {
      const lembar = matchMedia('(max-width: 768px)').matches; // HP: naik penuh dari bawah
      gsap.from(backdrop.querySelector('.modal'), { ...(lembar ? { yPercent: 100, duration: 0.5, ease: 'expo.out' } : { y: 40, scale: 0.92, autoAlpha: 0, duration: 0.4, ease: 'back.out(1.6)' }), clearProps: clear });
      gsap.from(backdrop.querySelectorAll('#modalBody .field, #modalBody .modal-foot, .logout-icon'), { autoAlpha: 0, y: 10, stagger: 0.05, delay: 0.08, clearProps: clear });
    }
    wasOpen = open;
  }).observe(backdrop, { attributes: true, attributeFilter: ['class'] });
})();

/* Layar sentuh: card Ruang/Kelas naik saat disentuh */
(() => {
  let kartu, jeda;
  const turun = () => { jeda = setTimeout(() => kartu?.classList.remove('angkat'), 250); };
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(jeda);
    kartu?.classList.remove('angkat');
    kartu = e.target.closest?.('.room-card');
    kartu?.classList.add('angkat');
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, turun, { passive: true }));
})();
