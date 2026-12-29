/* Peran ruang: pembuat (kelola isi) dan anggota (lihat, kerjakan, kumpulkan). */
(() => {
  const BATAS = 700 * 1024;
  const KUMPUL = ['tugas', 'soal'], HASIL = ['tugas', 'soal', 'kuis', 'absen'];
  const ruang = (id) => db.rooms.find(r => r.id === id);
  const anggota = (r) => r?.peran === 'anggota';

  /* ---------- Kumpul tugas dan absen ---------- */
  const item = (rid, t, id) => ruang(rid)?.items[t].find(i => i.id === id);
  const selesaiKumpul = (i, isi) => { i.kumpul = { ...isi, waktu: nowStr() }; i.done = true; simpan(); closeModal(); render(); showToast('Tersimpan'); };
  window.formKumpul = (rid, t, id) => openModal('Kumpulkan', `
    <div class="field"><label>Jawaban</label><textarea class="textarea" id="kJawab">${esc(item(rid, t, id).kumpul?.jawab)}</textarea></div>
    <div class="field"><label>Lampiran (maks. 700 KB)</label><input class="input" type="file" id="kFile"></div>
    <div class="modal-foot"><button class="btn" onclick="closeModal()">Batal</button><button class="btn btn-primary" onclick="kumpulkan('${rid}','${t}','${id}')">Kumpulkan</button></div>`);
  window.kumpulkan = (rid, t, id) => {
    const i = item(rid, t, id), jawab = $('kJawab').value.trim(), f = $('kFile').files[0];
    if (!jawab && !f) return showToast('Isi jawaban atau pilih file');
    if (!f) return selesaiKumpul(i, { jawab });
    if (f.size > BATAS) return showToast('File lebih dari 700 KB');
    const b = new FileReader();
    b.onload = () => selesaiKumpul(i, { jawab, fileName: f.name, fileData: b.result });
    b.readAsDataURL(f);
  };
  window.hadir = (rid, id) => selesaiKumpul(item(rid, 'absen', id), { hadir: true });
  const tautan = (d) => d.fileData ? `<a class="btn btn-sm" href="${esc(d.fileData)}" download="${esc(d.fileName)}">Unduh ${esc(d.fileName)}</a>` : '';
  window.lihatHasil = (rid, t, id) => openModal('Hasil anggota', item(rid, t, id).hasil.map(h => `<div class="list-item"><div><b>${esc(h.nama)}</b>
    <div class="meta">${h.waktu || ''}${h.hadir ? ' · Hadir' : ''}${h.score != null ? ' · Skor ' + h.score : ''}</div><div>${esc(h.jawab)}</div>${tautan(h)}</div></div>`).join(''));

  /* ---------- Batasi aksi anggota ---------- */
  const jaga = (nama) => { const asli = window[nama]; window[nama] = (rid, ...a) => anggota(ruang(rid)) ? showToast('Hanya pembuat ruang yang bisa mengubah isi') : asli(rid, ...a); };
  ['openAddItemModal', 'addItem', 'deleteItem'].forEach(jaga);

  const gambarAsli = window.render;
  window.render = () => {
    gambarAsli();
    const el = $('appView');
    el.querySelectorAll('.room-card').forEach(c => {
      if (!anggota(ruang(c.dataset.id))) return;
      c.querySelectorAll('[onclick^="salinKode"],[onclick^="bagikanKode"]').forEach(b => b.remove());
      c.querySelector('.hapus').title = 'Keluar dari ruang';
      c.querySelector('.room-body').insertAdjacentHTML('beforeend', '<span class="lbl">Anggota</span>');
    });
    const r = state.view === 'room' && ruang(state.activeRoomId), t = state.activeTab;
    if (!r || !r.items[t]) return;
    const saya = anggota(r);
    if (saya) el.querySelectorAll('[onclick^="salinKode"],[onclick^="bagikanKode"],[onclick^="openAddItemModal"],[onclick^="deleteItem"]').forEach(b => b.remove());
    el.querySelectorAll('.list-item .acts').forEach((a, n) => {
      const i = r.items[t][n], arg = `'${r.id}','${t}','${i.id}'`;
      let h = tautan(i);
      if (saya && KUMPUL.includes(t)) h += `<button class="btn btn-primary btn-sm" onclick="formKumpul(${arg})">${i.kumpul ? 'Ubah jawaban' : 'Kumpul tugas'}</button>`;
      if (saya && t === 'absen') h += i.kumpul ? '<span class="lbl hijau">Hadir tercatat</span>' : `<button class="btn btn-primary btn-sm" onclick="hadir('${r.id}','${i.id}')">Saya hadir</button>`;
      if (!saya && i.hasil?.length) h += `<button class="btn btn-sm" onclick="lihatHasil(${arg})">Hasil (${i.hasil.length})</button>`;
      a.insertAdjacentHTML('beforeend', h);
    });
  };
})();
