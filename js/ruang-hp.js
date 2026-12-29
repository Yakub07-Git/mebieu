/* Khusus HP: ketuk ruang masuk ke halaman ruang, menu kelas menjadi tab di dalamnya. */
(() => {
  const root = document.documentElement;
  // Hanya tata letak HP; tata letak desktop (termasuk "Situs desktop") memakai sidebar
  const cekHp = () => matchMedia('(max-width: 768px)').matches;
  const pasang = () => root.classList.toggle('hp-ruang', cekHp());
  const URUT = ['absen', 'jadwal', 'tugas', 'materi', 'soal', 'kuis', 'tenggat'];
  const tabRuang = (r) => URUT.filter(k => menuFor(r.category).items[k]);
  pasang();

  const bukaAsli = window.openRoom;
  window.openRoom = (id) => {
    const r = db.rooms.find(x => x.id === id);
    if (!cekHp() || !r) return bukaAsli(id);
    const tab = tabRuang(r);
    state.picked = id;
    bukaTab(id, tab.includes(state.activeTab) ? state.activeTab : tab[0]);
  };

  const gambarAsli = window.render;
  window.render = () => {
    gambarAsli();
    const r = state.view === 'room' && db.rooms.find(x => x.id === state.activeRoomId);
    if (!r || !cekHp()) return;
    const el = $('appView');
    if (state.activeTab === 'tenggat') el.insertAdjacentHTML('afterbegin', bannerRuang(r));
    el.firstElementChild.insertAdjacentHTML('afterend', `<div class="rtabs" role="tablist" data-lenis-prevent>${tabRuang(r).map(k => {
      const ikon = document.querySelector(`.sidebar [data-view="${k}"] svg`)?.outerHTML || '';
      const aktif = k === state.activeTab;
      return `<button class="rtab${aktif ? ' on' : ''}" role="tab" aria-selected="${aktif}" onclick="bukaTab('${r.id}','${k}')">${ikon}<span>${esc(labelFor(k, r.category))}</span></button>`;
    }).join('')}</div>`);
    const baris = el.querySelector('.rtabs'), on = baris.querySelector('.on');
    if (on) baris.scrollLeft = on.offsetLeft - (baris.clientWidth - on.offsetWidth) / 2;
  };

  addEventListener('resize', () => {
    const dulu = root.classList.contains('hp-ruang');
    pasang();
    if (dulu !== cekHp() && state.view === 'room') render();
  });
})();
