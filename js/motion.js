/* Sistem motion komponen (GSAP). Jika GSAP gagal dimuat atau animasi dikurangi,
   semua konten tetap tampil tanpa animasi. */
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('gs');
  gsap.defaults({ duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
  const view = document.getElementById('appView');
  const clear = 'transform,opacity,visibility';

  // Reveal saat digulir (mengikuti scroll Lenis): selector -> gerakan masuk
  const MOTION = [
    ['.page-head, .section', { x: -24 }],
    ['.card, .empty-box, .list-item, .room-card, .day', { y: 36, scale: 0.96 }],
    ['.art, .type-ic', { scale: 0.4, rotation: -12, ease: 'back.out(2)', delay: 0.12 }]
  ];
  const asal = new WeakMap(), seen = new WeakSet();
  const pengamat = new IntersectionObserver((daftar) => {
    daftar.filter((d) => d.isIntersecting).forEach(({ target }, i) => {
      pengamat.unobserve(target);
      const { ease = 'expo.out', delay = 0 } = asal.get(target);
      gsap.to(target, { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, ease, duration: 0.7, delay: delay + Math.min(i * 0.07, 0.42), clearProps: clear });
    });
  });
  const enter = () => MOTION.forEach(([selector, from]) => {
    view.querySelectorAll(selector).forEach((el) => {
      if (seen.has(el) || el.closest('.rangka')) return;
      seen.add(el);
      asal.set(el, from);
      const { ease, delay, ...awal } = from;
      gsap.set(el, { autoAlpha: 0, ...awal });
      pengamat.observe(el);
    });
  });
  new MutationObserver(enter).observe(view, { childList: true, subtree: true });
  enter();

  // Header dan navigasi saat pertama dibuka
  gsap.from('.topbar .brand, .topbar-right > *', { autoAlpha: 0, y: -10, stagger: 0.07, clearProps: clear });
  gsap.from('.bn, .dsb .d-item', { autoAlpha: 0, stagger: 0.03, clearProps: 'opacity,visibility' });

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
