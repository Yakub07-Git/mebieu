// Sinkron data dengan Firebase: perubahan pada db dikirim, perubahan server dipasang ke db
(() => {
  if (firebaseConfig.apiKey === 'ISI_DI_SINI') return;
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth(), fs = firebase.firestore(), FV = firebase.firestore.FieldValue;
  fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  let uid, saya, S = {}, lalu = {}, mau = [], selesai = [], siap = false, tuju, lepasUser, terakhir = '';
  const tunda = new Set(); // ruang baru yang belum dikonfirmasi server
  const cap = () => JSON.stringify([db.rooms, db.announcements], (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
  const salin = (o) => JSON.parse(JSON.stringify(o));
  const polos = (s) => String(s ?? '').replace(/[<>"]/g, '');
  const data = (s) => typeof s === 'string' && s.startsWith('data:') ? s : '';
  const nilai = (n) => Number.isFinite(n) ? n : undefined;

  function petakan() {
    const m = {}, done = [];
    db.rooms.forEach(r => {
      const p = `rooms/${r.id}`, milik = r.peran !== 'anggota';
      if (milik) {
        m[p] = { name: r.name, category: r.category, subject: r.subject || '', code: r.code, color: r.color, pembuatUid: uid };
        m[`codes/${r.code}`] = { roomId: r.id };
        db.announcements.forEach(a => m[`${p}/announcements/${a.id}`] = a);
      }
      ROOM_TABS.forEach(({ key }) => r.items[key].forEach(i => {
        const { done: d, kumpul, score, hasil, ...isi } = i;
        if (d) done.push(i.id);
        if (milik) m[`${p}/items/${i.id}`] = { ...isi, tab: key };
        else if (kumpul || score != null) m[`${p}/items/${i.id}/submissions/${uid}`] = { uid, nama: db.profile.name, kumpul, score };
      }));
    });
    m[`users/${uid}`] = { selesai: done };
    return salin(m);
  }

  function dorong() {
    if (!siap) return;
    const baru = petakan(), batch = fs.batch();
    let n = 0;
    const dibuat = [];
    const ada = new Set(db.rooms.map(r => r.id));
    const pergi = mau.filter(id => S[id]?.siap && !ada.has(id));
    for (const [p, d] of Object.entries(baru)) {
      if (JSON.stringify(d) === JSON.stringify(lalu[p])) continue;
      batch.set(fs.doc(p), d, { merge: p.startsWith('users/') }); n++;
      const [a, id, lain] = p.split('/');
      if (a === 'rooms' && !lain && !mau.includes(id) && !tunda.has(id)) { batch.set(fs.doc(`users/${uid}`), { ruang: FV.arrayUnion(id) }, { merge: true }); tunda.add(id); dibuat.push(id); }
    }
    Object.keys(lalu).filter(p => !baru[p] && !p.includes('/submissions/')).forEach(p => { batch.delete(fs.doc(p)); n++; });
    pergi.forEach(id => {
      if (S[id].room.pembuatUid !== uid) batch.delete(fs.doc(`rooms/${id}/members/${uid}`));
      batch.set(fs.doc(`users/${uid}`), { ruang: FV.arrayRemove(id) }, { merge: true }); n++;
      lepas(id);
    });
    lalu = baru;
    if (!n) return;
    // Ruang baru baru dipantau setelah server menerimanya; sebelum itu aturan keamanan menolak membacanya
    batch.commit().then(() => dibuat.forEach(id => {
      tunda.delete(id);
      if (db.rooms.some(r => r.id === id)) { mau.push(id); pantau(id); }
      else fs.doc(`users/${uid}`).set({ ruang: FV.arrayRemove(id) }, { merge: true });
    })).catch(e => {
      dibuat.forEach(id => tunda.delete(id));
      if (dibuat.length) { db.rooms = db.rooms.filter(r => !dibuat.includes(r.id)); lalu = petakan(); renderSidebarRooms(); render(); }
      showToast('Gagal menyimpan: ' + e.code);
    });
  }

  function lepas(id) { S[id]?.un.forEach(f => f()); delete S[id]; mau = mau.filter(x => x !== id); }

  function susun() {
    if (!mau.every(id => S[id]?.siap)) return;
    dorong();
    const lama = db.rooms.filter(r => !mau.includes(r.id) && (!siap || tunda.has(r.id))), ann = {};
    db.rooms = mau.map(id => {
      const s = S[id], d = s.room, milik = d.pembuatUid === uid;
      const items = Object.fromEntries(ROOM_TABS.map(t => [t.key, []]));
      Object.entries(s.items).sort(([a], [b]) => b.localeCompare(a)).forEach(([iid, { tab, ...i }]) => {
        if (!items[tab] || !/^[\w-]+$/.test(iid)) return;
        const subs = Object.values(s.subs[iid] || {}), mine = subs.find(x => x.uid === uid);
        const it = { ...i, id: iid, uploadedAt: polos(i.uploadedAt), deadline: polos(i.deadline), fileData: data(i.fileData), done: selesai.includes(iid) };
        if (milik) it.hasil = subs.map(h => ({ ...h.kumpul, waktu: polos(h.kumpul?.waktu), fileData: data(h.kumpul?.fileData), nama: h.nama, score: nilai(h.score) }));
        else if (mine) Object.assign(it, { kumpul: mine.kumpul, score: nilai(mine.score) });
        items[tab].push(it);
      });
      Object.assign(ann, s.ann);
      return { id, name: d.name, category: MENU[d.category] ? d.category : 'Sekolah / Kampus', subject: d.subject, code: polos(d.code), color: Math.abs(d.color | 0) % ROOM_COLORS.length, peran: milik ? 'pembuat' : 'anggota', items };
    }).concat(lama).sort((a, b) => b.id.localeCompare(a.id));
    db.announcements = Object.values(ann).filter(a => /^[\w-]+$/.test(a.id)).map(a => ({ ...a, createdAt: polos(a.createdAt) })).sort((a, b) => b.id.localeCompare(a.id));
    siap = true;
    lalu = petakan();
    // Gambar ulang hanya bila datanya benar-benar berubah, agar layar tidak berkedip
    const baru = cap();
    if (baru !== terakhir) { terakhir = baru; renderSidebarRooms(); render(); }
    window.tutupLoader?.();
    if (tuju && S[tuju]) { openRoom(tuju); tuju = null; }
  }

  function pantau(id) {
    if (S[id]) return;
    const s = S[id] = { items: {}, ann: {}, subs: {}, un: [] }, ref = fs.doc(`rooms/${id}`);
    let a, b;
    const cek = () => { s.siap = s.room && a && b; susun(); };
    const gagal = () => { lepas(id); susun(); };
    s.un.push(ref.onSnapshot(d => {
      if (!d.exists) { if (d.metadata.fromCache) return; db.rooms = db.rooms.filter(r => r.id !== id); Object.keys(lalu).filter(p => p.includes(id)).forEach(p => delete lalu[p]); return gagal(); }
      const awal = !s.room;
      s.room = d.data();
      if (awal) isi(); else cek();
    }, gagal));
    function isi() {
      const milik = s.room.pembuatUid === uid;
      s.un.push(ref.collection('announcements').onSnapshot(q => { s.ann = Object.fromEntries(q.docs.map(x => [x.id, x.data()])); b = true; cek(); }, gagal));
      s.un.push(ref.collection('items').onSnapshot(q => {
        s.items = Object.fromEntries(q.docs.map(x => [x.id, x.data()]));
        q.docChanges().filter(c => c.type === 'added').forEach(c => {
          const k = c.doc.id, sub = c.doc.ref.collection('submissions');
          const pasang = (docs) => { s.subs[k] = Object.fromEntries(docs.filter(x => x.exists).map(x => [x.id, x.data()])); cek(); };
          s.un.push(milik ? sub.onSnapshot(z => pasang(z.docs), () => {}) : sub.doc(uid).onSnapshot(z => pasang([z]), () => {}));
        });
        a = true; cek();
      }, gagal));
    }
  }

  window.joinRoom = async () => {
    const code = $('joinCode').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return showToast('Kode ruang tidak valid');
    try {
      const c = await fs.doc(`codes/${code}`).get();
      if (!c.exists) return showToast('Kode ruang tidak ditemukan');
      const id = c.data().roomId;
      closeModal();
      if (mau.includes(id)) return openRoom(id);
      const batch = fs.batch();
      batch.set(fs.doc(`rooms/${id}/members/${uid}`), { uid, nama: db.profile.name, peran: 'anggota', bergabungAt: nowStr() });
      batch.set(fs.doc(`users/${uid}`), { ruang: FV.arrayUnion(id) }, { merge: true });
      tuju = id;
      tunda.add(id);
      try { await batch.commit(); } finally { tunda.delete(id); }
      if (!mau.includes(id)) mau.push(id);
      pantau(id);
    } catch (e) { showToast('Gagal bergabung: ' + e.code); }
  };

  auth.onAuthStateChanged(u => {
    if (!u) {
      if (uid) { uid = null; location.reload(); return; }
      try { localStorage.removeItem('mebieu-sesi'); } catch (e) {}
      window.tutupLoader?.(); Masuk.buka(); return;
    }
    uid = u.uid; saya = u;
    db.profile.email = saya.email;
    db.profile.name = saya.displayName || Masuk.nama() || saya.email.split('@')[0];
    Masuk.selesai();
    simpan(); applyTheme();
    lepasUser?.();
    lepasUser = fs.doc(`users/${uid}`).onSnapshot(d => {
      const x = d.data() || {};
      selesai = x.selesai || [];
      (x.ruang || []).forEach(id => { if (tunda.has(id)) return; if (!mau.includes(id)) mau.push(id); pantau(id); });
      if (!siap) susun();
    });
    setInterval(dorong, 1000);
  });
})();
