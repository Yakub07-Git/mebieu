/* Skeleton dibuat dari halaman aslinya, jadi bentuknya selalu sama dengan UI tiap halaman dan perangkat. */
(() => {
  const BENTUK = 'button:not(.rtab),input,select,textarea,label.drop,img,svg,.lbl,.code-badge,.ring,.swatch,.art,.type-ic,.prog,.pbar .prog';
  const gambarAsli = window.render;

  // Gambar halaman asli, termasuk saat dipanggil di tengah skeleton
  window.render = () => {
    const el = $('appView');
    const dariRangka = el.classList.contains('rangka');
    el.classList.remove('rangka');
    el.inert = false;
    el.removeAttribute('aria-busy');
    gambarAsli();
    // Peralihan halus dari skeleton ke isi asli
    if (dariRangka && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  };

  window.rangka = () => {
    window.render();
    const el = $('appView');
    el.classList.add('rangka');
    el.inert = true; // tidak bisa diketuk selama memuat
    el.setAttribute('aria-busy', 'true');
    el.querySelectorAll(BENTUK).forEach(e => e.classList.add('rk', 'rk-kotak'));
    // Tiap potongan teks menjadi garis selebar teksnya
    const jalan = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), teks = [];
    while (jalan.nextNode()) {
      const n = jalan.currentNode;
      if (n.textContent.trim() && !n.parentElement.closest('.rk-kotak,option')) teks.push(n);
    }
    teks.forEach(n => {
      const s = document.createElement('i');
      s.className = 'rk rk-teks';
      n.replaceWith(s);
      s.appendChild(n);
    });
    // Satu gelombang kilau dari atas ke bawah
    el.querySelectorAll('.rk').forEach(e => { e.style.animationDelay = `${e.getBoundingClientRect().top - 1500}ms`; });
  };
})();
