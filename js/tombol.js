/* Sorotan sidebar desktop lewat pointer (kursor atau jari), tidak hanya mengandalkan :hover. */
(() => {
  let kini = null, jeda;
  const sorot = (b) => {
    clearTimeout(jeda);
    if (b === kini) return;
    kini?.classList.remove('sorot');
    (kini = b)?.classList.add('sorot');
  };
  ['pointerover', 'pointermove', 'pointerdown'].forEach(t => addEventListener(t, (e) =>
    sorot(e.target.closest?.('.dsb .d-item, .dsb .d-sub, .dsb .d-toggle') || null), { passive: true }));
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, (e) => {
    if (e.pointerType !== 'mouse') jeda = setTimeout(() => sorot(null), 500);
  }));
  document.documentElement.addEventListener('mouseleave', () => sorot(null));
})();
