/* Kenyamanan HP: tombol kembali, geser tab, tombol tambah melayang, lembar bawah. */
(() => {
  const hp = () => matchMedia('(max-width: 768px)').matches;
  const latar = $('modalBackdrop');
  const terbuka = () => latar.classList.contains('open');
  const posisi = () => ({ view: state.view, activeTab: state.activeTab, activeRoomId: state.activeRoomId });
  const kunci = (s) => s.view === 'room' ? `room/${s.activeRoomId}/${s.activeTab}` : s.view;

  /* ---------- Tombol "+" ---------- */
  const fab = document.createElement('button');
  fab.className = 'fab';
  fab.hidden = true;
  fab.textContent = '+';
  fab.onclick = () => openAddItemModal(state.activeRoomId, state.activeTab);
  document.body.appendChild(fab);
  function aturFab() {
    const r = state.view === 'room' && db.rooms.find(x => x.id === state.activeRoomId);
    fab.hidden = !(hp() && r && r.peran !== 'anggota' && r.items[state.activeTab]);
    if (!fab.hidden) fab.setAttribute('aria-label', 'Tambah ' + labelFor(state.activeTab, r.category));
    document.documentElement.classList.toggle('ada-fab', !fab.hidden);
  }

  /* ---------- Riwayat untuk tombol kembali ---------- */
  let dariRiwayat = false;
  function catat() {
    if (dariRiwayat || !hp()) return;
    const h = history.state, s = posisi();
    if (!h?.view) history.replaceState({ ...s, akar: true }, '');
    else if (h.dialog) history.replaceState(s, '');
    else if (kunci(h) !== kunci(s)) history.pushState(s, '');
  }
  const gambarAsli = window.render;
  window.render = () => { gambarAsli(); aturFab(); catat(); };

  const bukaDialog = window.openModal;
  window.openModal = (...a) => {
    bukaDialog(...a);
    if (hp() && history.state?.view && !history.state.dialog) history.pushState({ ...history.state, akar: false, dialog: true }, '');
  };

  // Entri cadangan di atas entri pertama. Dipasang saat diketuk, karena browser HP
  // mengabaikan riwayat yang dibuat tanpa sentuhan pengguna.
  addEventListener('click', () => {
    if (hp() && history.state?.akar) history.pushState(posisi(), '');
  }, true);

  function tampilkan(s) {
    const hilang = s.view === 'room' && !db.rooms.some(r => r.id === s.activeRoomId);
    Object.assign(state, hilang || s.view === 'home' ? { view: 'home', activeRoomId: null } : { view: s.view, activeTab: s.activeTab, activeRoomId: s.activeRoomId });
    dariRiwayat = true;
    setActiveNav();
    go();
    dariRiwayat = false;
  }

  addEventListener('popstate', (e) => {
    const s = e.state;
    if (!s?.view) return;
    const sama = kunci(s) === kunci(posisi());
    if (terbuka()) { // kembali pertama hanya menutup dialog
      closeModal();
      if (s.akar) history.pushState(posisi(), '');
      return;
    }
    if (s.akar) { // sudah di ujung riwayat: tahan agar tidak keluar
      if (!sama) tampilkan(s);
      else if (state.view !== 'home') tampilkan({ view: 'home' });
      else showToast('Kamu sudah di Beranda');
      history.pushState(posisi(), '');
      return;
    }
    if (sama) return history.back(); // entri sisa dialog: lewati
    tampilkan(s);
  });

  /* ---------- Geser antar tab ---------- */
  let x = 0, y = 0, sah = false;
  const view = $('appView'), area = document.querySelector('.main'); // termasuk area kosong
  area.addEventListener('touchstart', (e) => {
    sah = e.touches.length === 1 && state.view === 'room' && !e.target.closest('.rtabs,.week,input,textarea,select');
    x = e.touches[0].clientX; y = e.touches[0].clientY;
  }, { passive: true });
  area.addEventListener('touchend', (e) => {
    if (!sah) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const tab = [...view.querySelectorAll('.rtab')];
    tab[tab.findIndex(t => t.classList.contains('on')) + (dx < 0 ? 1 : -1)]?.click();
  }, { passive: true });

  /* ---------- Tarik lembar bawah untuk menutup ---------- */
  const lembar = latar.querySelector('.modal'), kepala = latar.querySelector('.modal-head');
  let awal = null, geser = 0;
  kepala.addEventListener('touchstart', (e) => {
    awal = hp() && !latar.classList.contains('quiz') ? e.touches[0].clientY : null;
    geser = 0;
  }, { passive: true });
  kepala.addEventListener('touchmove', (e) => {
    if (awal === null) return;
    geser = Math.max(0, e.touches[0].clientY - awal);
    lembar.style.transform = `translateY(${geser}px)`;
  }, { passive: true });
  kepala.addEventListener('touchend', () => {
    lembar.style.transform = '';
    if (awal !== null && geser > 90) closeModal();
    awal = null;
  });

  addEventListener('resize', aturFab);
})();
