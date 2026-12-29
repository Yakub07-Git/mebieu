    /* =====================================================================
       DATABASE TERPUSAT (KOSONG AWAL - SIAP DISAMBUNGKAN KE REAL-TIME DB)
       Contoh integrasi: Firebase Firestore onSnapshot / REST API + WebSocket
    ===================================================================== */
    const db = {
      profile: {
        name: "Pengguna",
        email: "",
        workspace: "Semua Kalangan",
        photo: ""
      },
      settings: {
        theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
        accent: "navy"
      },
      rooms: [],         // { id, name, category, subject, code, items: { absen:[], jadwal:[], tugas:[], materi:[], soal:[], kuis:[] } }
      announcements: []  // { id, title, body, createdAt }
    };

    const ROOM_TABS = [
      { key: "absen", label: "Absen" },
      { key: "jadwal", label: "Jadwal" },
      { key: "tugas", label: "Tugas" },
      { key: "materi", label: "Materi" },
      { key: "soal", label: "Soal" },
      { key: "kuis", label: "Kuis" }
    ];

    const TYPE_COLORS = { absen: "#0d9488", jadwal: "#2563eb", tugas: "#ea580c", materi: "#7c3aed", soal: "#64748b", kuis: "#d97706", announcements: "#db2777", home: "#2563eb", progres: "#16a34a", kalender: "#2563eb", tenggat: "#dc2626" };
    const ROOM_COLORS = ["#1d4ed8", "#0f766e", "#7e22ce", "#be123c", "#9a3412", "#166534"];

    const NO_FILE = ["absen", "jadwal", "kuis"];

    let state = {
      view: "home",
      activeRoomId: null,
      activeTab: "absen"
    };

    const $ = (id) => document.getElementById(id);
    const ICONS = {"absen": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"8\" r=\"4\"/><path d=\"M2 21a7 7 0 0 1 14 0M16 11l2 2 4-4\"/></svg>", "jadwal": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18\"/></svg>", "tugas": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"4\" width=\"14\" height=\"18\" rx=\"2\"/><path d=\"M9 2h6v4H9zM9 14l2 2 4-4\"/></svg>", "materi": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z\"/></svg>", "soal": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h6\"/></svg>", "kuis": "<svg width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13 2L4 14h7l-1 8 10-12h-7z\"/></svg>"};
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
    let skTimer;

    // Lenis smooth scrolling untuk semua perangkat (mouse, trackpad, sentuh).
    // Jika library gagal dimuat atau pengguna mengurangi animasi, scroll bawaan dipakai.
    const lenis = window.Lenis && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? new Lenis({
          autoRaf: true,
          lerp: 0.085,
          syncTouch: true,
          virtualScroll: ({ event }) => !(event.touches && event.touches.length > 1),
          syncTouchLerp: 0.08,
          // area dengan scroll sendiri tetap memakai scroll bawaan
          prevent: (node) => node.matches(".modal-backdrop, .dsb, .sidebar, textarea")
        })
      : null;

    function jumpTo(y) {
      if (!lenis) return window.scrollTo(0, y);
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    }

    const tint = (r) => `color:#fff;background:radial-gradient(circle at 92% 0,#ffffff38 0 48px,transparent 49px),radial-gradient(circle at 74% 115%,#ffffff24 0 40px,transparent 41px),${ROOM_COLORS[r.color]};`;
    const icon = (k) => ICONS[k] || document.querySelector(`.nav-item[data-view="${k}"] svg`).outerHTML;
    const badge = (k) => `<span class="type-ic" style="--c:${TYPE_COLORS[k]}">${icon(k)}</span>`;
    const emptyState = (k, title, text, action, onclick) => `<div class="empty-box"><div class="art" style="--c:${TYPE_COLORS[k]}">${icon(k)}</div><h3>${title}</h3><p>${text}</p>${!action ? "" : `<button class="btn btn-primary" onclick="${onclick}">${action}</button>`}</div>`;

    function greeting() {
      const h = new Date().getHours();
      return "Selamat " + (h >= 4 && h < 11 ? "pagi" : h >= 11 && h < 15 ? "siang" : h >= 15 && h < 18 ? "sore" : "malam");
    }

    // Item berbatas waktu mulai hari ini, urut dari yang terdekat
    function agendaHtml() {
      const day = (d) => new Date(d).setHours(0, 0, 0, 0);
      const today = day(Date.now());
      const list = db.rooms.flatMap(r => ROOM_TABS.flatMap(t => r.items[t.key].map(it => ({ r, t, it }))))
        .filter(a => a.it.deadline && day(a.it.deadline.replace(" ", "T")) >= today)
        .sort((a, b) => a.it.deadline.localeCompare(b.it.deadline))
        .slice(0, 5);
      if (!list.length) return emptyState("jadwal", "Tidak ada agenda", "Tugas, kuis, dan jadwal yang punya batas waktu akan muncul di sini.", "", "");
      return list.map(({ r, t, it }) => {
        const n = Math.round((day(it.deadline.replace(" ", "T")) - today) / 864e5);
        return `<div class="list-item" style="cursor:pointer" onclick="bukaTab('${r.id}','${t.key}')"><div class="li-main">${badge(t.key)}<div><div style="font-weight:600">${esc(it.title)}</div><div class="meta">${t.label} &middot; ${esc(r.name)} </div>${label(it, t.key)}</div></div><span class="due ${n < 2 ? "soon" : ""}">${n === 0 ? "Hari ini" : n === 1 ? "Besok" : n + " hari lagi"}</span></div>`;
      }).join("");
    }
    // Transisi halaman (semua perangkat). Memakai `translate` agar tidak bentrok dengan GSAP
    function fadeIn() {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      $("appView").animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
    }

    function go() {
      rangka();
      clearTimeout(skTimer);
      fadeIn();
      Jaringan.mulai("menu");
      skTimer = setTimeout(() => { render(); Jaringan.selesai("menu"); }, Jaringan.jeda());
    }

    function showToast(msg) {
      if (!simpan()) msg = "Data gagal disimpan di perangkat ini";
      const t = $("toast");
      t.textContent = msg;
      t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 2400);
    }

    function genCode() {
      return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    function nowStr() {
      return new Date().toLocaleString("id-ID", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit"
      });
    }

    function applyTheme() {
      document.documentElement.setAttribute("data-theme", db.settings.theme);
      tandaiTema();
      document.documentElement.setAttribute("data-accent", db.settings.accent);
      const av = $("headerAvatar");
      if (db.profile.photo) {
        av.innerHTML = `<img src="${db.profile.photo}" alt="Profil">`;
      } else {
        av.textContent = (db.profile.name || "P").charAt(0).toUpperCase();
      }
    }

    function toggleSidebar(force) {
      const sb = $("sidebar");
      const open = typeof force === "boolean" ? force : !sb.classList.contains("open");
      sb.classList.toggle("open", open);
      syncTabs();
      syncScrollLock();
    }

    // Tab bar HP: hanya satu tab yang aktif
    function syncTabs() {
      const menuOpen = $("sidebar").classList.contains("open");
      const view = state.view === "room" ? "home" : state.view;
      let found = false;
      document.querySelectorAll(".bn[data-view]").forEach(btn => {
        const on = !menuOpen && btn.dataset.view === view;
        found = found || on;
        btn.classList.toggle("active", on);
      });
      $("moreBtn").classList.toggle("active", !found);
    }

    // Kunci halaman di belakang dialog / Menu agar tidak bisa di-scroll
    function syncScrollLock() {
      const body = document.body;
      const lock = $("modalBackdrop").classList.contains("open") || $("sidebar").classList.contains("open");
      if (lock === body.classList.contains("locked")) return;
      const y = lock ? window.scrollY : -parseFloat(body.style.top) || 0;
      body.style.top = lock ? -y + "px" : "";
      body.classList.toggle("locked", lock);
      document.documentElement.classList.toggle("locked", lock);
      if (lock) lenis?.stop();
      else { lenis?.start(); jumpTo(y); }
    }

    function openModal(title, html, type = "") {
      $("modalTitle").textContent = title;
      $("modalBody").innerHTML = html;
      $("modalBackdrop").className = "modal-backdrop open " + type;
      syncScrollLock();
    }

    function closeModal() {
      $("modalBackdrop").classList.remove("open");
      syncScrollLock();
    }

    function renderSidebarRooms() {
      applyCategory();
      renderSideTools();
      const wrap = $("sidebarRooms");
      wrap.innerHTML = db.rooms.map(r => `
        <button class="nav-item ${(state.view === "room" ? state.activeRoomId : state.view === "home" && state.picked) === r.id ? "active" : ""}" onclick="openRoom('${r.id}')">
           <span class="room-ini" style="background:${ROOM_COLORS[r.color]};color:#fff">${esc(r.name.charAt(0).toUpperCase())}</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.name)}</span>
        </button>
      `).join("");
    }

    // Menu Kelas di sidebar langsung membuka fitur di ruang terakhir
    const KELAS = ["tenggat", "tugas", "soal", "materi", "kuis", "absen", "jadwal"];
    const currentKey = () => state.view === "room" && KELAS.includes(state.activeTab) ? state.activeTab : state.view;

    // Menu kelas mengikuti kategori ruang aktif. Urutan di sini = urutan di sidebar.
    const MENU = {
      "Sekolah / Kampus": { group: "Kelas", items: { tenggat: "Batas Tugas", tugas: "Tugas", soal: "Soal", materi: "Materi", kuis: "Kuis Interaktif", absen: "Absen", jadwal: "Jadwal" } },
      "Tim Kerja / Kantor": { group: "Tim Kerja", items: { tenggat: "Deadline", tugas: "Pekerjaan", materi: "Dokumen", jadwal: "Rapat", absen: "Kehadiran" } },
      "Komunitas / Umum": { group: "Komunitas", items: { tenggat: "Pengingat", jadwal: "Acara", tugas: "Kegiatan", materi: "Arsip", absen: "Daftar Hadir" } },
      "Kursus / Pelatihan": { group: "Kursus", items: { tenggat: "Batas Latihan", materi: "Modul", tugas: "Latihan", kuis: "Kuis Interaktif", soal: "Ujian", jadwal: "Sesi", absen: "Presensi" } },
      "Organisasi / Kepanitiaan": { group: "Organisasi", items: { tenggat: "Timeline", tugas: "Program", jadwal: "Rapat", materi: "Notulen", absen: "Kehadiran" } },
      "Olahraga / Kebugaran": { group: "Tim Olahraga", items: { tenggat: "Batas Target", jadwal: "Latihan", tugas: "Target", materi: "Panduan", absen: "Presensi" } },
      "Keagamaan / Majelis": { group: "Majelis", items: { tenggat: "Waktu Amalan", jadwal: "Kajian", materi: "Materi", tugas: "Amalan", kuis: "Kuis Interaktif", absen: "Daftar Hadir" } },
      "Keluarga / Rumah Tangga": { group: "Keluarga", items: { tenggat: "Jatuh Tempo", tugas: "Tugas Rumah", jadwal: "Agenda", materi: "Dokumen" } }
    };
    // Kategori menu kelas: ruang yang sedang dibuka, atau ruang terakhir yang dipakai.
    // Hanya kategori yang punya ruang yang bisa tampil (Kategori Penggunaan tidak ikut menentukan).
    const menuCategory = () => (db.rooms.find(r => r.id === (state.activeRoomId || state.lastRoomId)) || db.rooms[0])?.category || "Sekolah / Kampus";
    const menuFor = (cat = menuCategory()) => MENU[cat] || MENU["Sekolah / Kampus"];
    const labelFor = (key, cat = menuCategory()) => menuFor(cat).items[key] || ROOM_TABS.find(t => t.key === key).label;

    function applyCategory() {
      const hasRooms = db.rooms.length > 0;
      document.documentElement.classList.toggle("no-rooms", !hasRooms);
      if (!hasRooms) {
        setKelas(false);
        return;
      }
      const menu = menuFor();
      document.querySelector("#kelasBtn span").textContent = menu.group;
      document.getElementById("kelasBtn").title = menu.group;
      document.querySelectorAll(".d-sub[data-view], .bn[data-view], .sidebar .nav-item[data-view]").forEach(btn => {
        const key = btn.dataset.view;
        if (!KELAS.includes(key)) return;
        btn.hidden = !menu.items[key];
        (btn.querySelector("span") || btn).textContent = labelFor(key);
      });
      const group = document.querySelector("#kelasGroup > div");
      Object.keys(menu.items).forEach(key => group.insertBefore(group.querySelector(`[data-view="${key}"]`), $("sideTools")));
    }

    function pickRoom(id) {
      state.lastRoomId = state.activeRoomId = id;
      const items = menuFor().items;
      if (!items[state.activeTab]) state.activeTab = Object.keys(items)[0];
      setActiveNav();
      go();
    }

    const roomSelect = (cls) => `<select class="${cls}" aria-label="Pilih ruang" onchange="pickRoom(this.value)">${db.rooms.map(r => `<option value="${r.id}" ${r.id === state.activeRoomId ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>`;

    function renderSideTools() {
      const box = $("sideTools"), key = currentKey();
      box.innerHTML = db.rooms.length > 1 && state.view === "room" && KELAS.includes(key) ? roomSelect("d-room") : "";
      const dipilih = state.view === "home" && db.rooms.find(r => r.id === state.picked);
      if (dipilih) box.innerHTML = `<div class="d-name">Ruang: ${esc(dipilih.name)}</div>`;
      trackPill();
    }

    function setActiveNav() {
      if (state.activeRoomId) state.lastRoomId = state.activeRoomId;
      document.querySelectorAll("[data-view]").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.view === currentKey());
      });
      renderSidebarRooms();
      syncTabs();
      syncKelas();
    }

    function navigate(view) {
      state.view = view;
      if (KELAS.includes(view) && db.rooms.length) {
        state.view = "room";
        state.activeTab = view;
        state.activeRoomId = (db.rooms.find(r => r.id === state.lastRoomId) || db.rooms[0]).id;
      } else if (view !== "room") state.activeRoomId = null;
      toggleSidebar(false);
      jumpTo(0);
      setActiveNav();
      go();
    }

    function openRoom(id) {
      const pindah = state.view !== "home";
      state.view = "home";
      state.activeRoomId = null;
      state.lastRoomId = state.picked = id;
      toggleSidebar(false);
      setActiveNav();
      if (pindah) { jumpTo(0); go(); }
      document.querySelectorAll(".room-card").forEach(c => c.classList.toggle("picked", c.dataset.id === id));
      document.documentElement.classList.remove("sb-mini");
      setKelas(true);
      if (matchMedia("(max-width: 768px)").matches) toggleSidebar(true);
    }

    const bannerRuang = (room) => `<div class="room-banner" style="border-radius:var(--radius-md);margin-bottom:0.75rem;${tint(room)}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">
              <div>
                <h1 style="font-size:1.25rem;font-weight:700;">${esc(room.name)}</h1>
                <p>${esc(room.category)} &middot; ${esc(room.subject || "Umum")} &middot; Kode: <strong>${room.code}</strong></p>
                <div class="acts"><button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" onclick="salinKode('${room.code}')">Salin kode</button><button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" onclick="bagikanKode('${room.id}')">Bagikan</button></div>
              </div>
            </div>
          </div>`;

    function render() {
      const el = $("appView");
      if (renderFitur(el)) return;
      const feat = ROOM_TABS.find(t => t.key === state.view);
      if (feat) {
        const list = db.rooms.flatMap(r => r.items[feat.key].map(it => ({ r, it })));
        el.innerHTML = `<div class="page-head"><div><h1 class="page-title">${feat.label}</h1><p class="page-sub">Dari semua ruang</p></div></div>` + (list.length
          ? list.map(({ r, it }) => `<div class="list-item"><div class="li-main">${badge(feat.key)}<div><div style="font-weight:600">${esc(it.title)}</div><div class="meta">${esc(r.name)}</div>${label(it, feat.key)}</div></div><button class="btn btn-sm" onclick="bukaTab('${r.id}','${feat.key}')">Buka</button></div>`).join("")
          : emptyState(feat.key, `Belum ada ${feat.label.toLowerCase()}`, db.rooms.length ? "Buka sebuah ruang untuk menambahkannya." : "Buat ruang di Beranda terlebih dahulu.", db.rooms.length ? "Pilih Ruang" : "", "navigate('home')"));
      } else if (state.view === "home") {
        el.innerHTML = `
          <div class="page-head">
            <div>
              <h1 class="page-title">${greeting()}, ${esc(db.profile.name)}</h1>
              <p class="page-sub">${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
            <div class="actions-row">
              <button class="btn btn-primary" onclick="openCreateRoomModal()">Buat Ruang</button>
              <button class="btn" onclick="openJoinRoomModal()">Gabung Kode</button>
            </div>
          </div>

          <h2 class="section">Hari Ini &amp; Terdekat</h2>
          <div id="agenda" style="margin-bottom:1.25rem">${agendaHtml()}</div>

          <h2 id="judulRuang" style="font-size:0.9375rem;font-weight:700;margin-bottom:0.625rem;">Ruang Aktif (${db.rooms.length})</h2>
          ${db.rooms.length === 0 ? `
            ${emptyState("home", "Belum ada ruang", "Buat ruang baru atau gabung dengan kode ruang.", "", "")}
          ` : `
            <div class="grid-3">
              ${db.rooms.map(r => `
                <div class="room-card ${r.id === state.picked ? "picked" : ""}" data-id="${r.id}">
                  <div class="room-banner" style="${tint(r)}" onclick="openRoom('${r.id}')">
                    <button class="hapus" title="Hapus ruang" aria-label="Hapus ruang ${esc(r.name)}" onclick="event.stopPropagation(); tanyaHapus('${r.id}')">${IKON_HAPUS}</button>
                    <h3>${esc(r.name)}</h3>
                    <p>${esc(r.category)} &middot; ${esc(r.subject || "Umum")}</p>
                  </div>
                  <div class="room-body" style="flex-wrap:wrap;gap:0.5rem">
                    <span>Kode: <span class="code-badge">${r.code}</span></span>
                    <button class="btn btn-sm" onclick="salinKode('${r.code}')">Salin</button>
                    <button class="btn btn-sm" onclick="bagikanKode('${r.id}')">Bagikan</button>
                    <button class="btn btn-sm" onclick="openRoom('${r.id}')">Buka</button>
                  </div>
                </div>
              `).join("")}
            </div>
          `}
        `;
      } else if (state.view === "room") {
        const room = db.rooms.find(r => r.id === state.activeRoomId);
        if (!room) return navigate("home");
        const items = room.items[state.activeTab] || [];
        const tabLabel = labelFor(state.activeTab, room.category);
        el.innerHTML = `
          ${bannerRuang(room)}

          ${db.rooms.length > 1 ? roomSelect("select m-room") : ""}

          <div class="page-head" style="margin-bottom:0.75rem;">
            <h2 style="font-size:1rem;font-weight:700;">${tabLabel}</h2>
            ${items.length ? `<button class="btn btn-primary btn-sm" onclick="openAddItemModal('${room.id}','${state.activeTab}')">Tambah ${tabLabel}</button>` : ""}
          </div>

          ${state.activeTab === "tugas" && items.length ? barProgres(room) : ""}
          ${state.activeTab === "jadwal" ? kalender([room]) : ""}

          ${items.length === 0 ? `
            ${emptyState(state.activeTab, `Belum ada ${tabLabel.toLowerCase()}`, state.activeTab === "materi" ? "Mendukung lampiran PDF/Word." : NO_FILE.includes(state.activeTab) ? "Mendukung batas waktu." : "Mendukung batas waktu dan lampiran PDF/Word.", `Tambah ${tabLabel}`, `openAddItemModal('${room.id}','${state.activeTab}')`)}
          ` : items.map(it => `
            <div class="list-item">
              <div class="li-main">${badge(state.activeTab)}<div>
                <div style="font-weight:600;">${esc(it.title)}</div>
                ${it.desc ? `<div style="font-size:0.8125rem;margin-top:2px;">${esc(it.desc)}</div>` : ""}
                <div class="meta">
                  Upload: ${it.uploadedAt}
                  ${it.fileName ? ` &middot; Lampiran: ${esc(it.fileName)}` : ""}
                </div>
                ${label(it, state.activeTab)}
                <div class="acts">${tombolSelesai(room, state.activeTab, it)}${state.activeTab === "kuis" ? tombolKuis(room, it) : ""}</div>
              </div></div>
              <button class="btn btn-sm" onclick="deleteItem('${room.id}','${state.activeTab}','${it.id}')">Hapus</button>
            </div>
          `).join("")}
        `;
      } else if (state.view === "announcements") {
        el.innerHTML = `
          <div class="page-head">
            <div>
              <h1 class="page-title">Informasi</h1>
              <p class="page-sub">Informasi terbaru untuk seluruh anggota</p>
            </div>
          </div>
          <div class="card" style="margin-bottom:1rem;">
            <div class="field"><label>Judul</label><input class="input" id="annTitle" placeholder="Judul pengumuman"></div>
            <div class="field"><label>Isi Pengumuman</label><textarea class="textarea" id="annBody" placeholder="Tulis pesan..."></textarea></div>
            <button class="btn btn-primary" onclick="postAnnouncement()">Kirim</button>
          </div>
          ${db.announcements.length === 0 ? `
            ${emptyState("announcements", "Belum ada pengumuman", "Pengumuman yang dikirim akan tampil di sini.", "", "")}
          ` : db.announcements.map(a => `
            <div class="list-item">
              <div>
                <div style="font-weight:600;">${esc(a.title)}</div>
                <div style="font-size:0.8125rem;margin-top:2px;">${esc(a.body)}</div>
                <div class="meta">${a.createdAt}</div>
              </div>
              <button class="btn btn-sm" onclick="deleteAnnouncement('${a.id}')">Hapus</button>
            </div>
          `).join("")}
        `;
      } else if (state.view === "help") {
        el.innerHTML = `
          <div class="page-head">
            <div>
              <h1 class="page-title">Bantuan & Cara Kerja</h1>
              <p class="page-sub">Panduan singkat penggunaan MEBIEU untuk semua kalangan</p>
            </div>
          </div>
          <div class="grid-2">
            <div class="card"><h3 style="font-size:0.9375rem;margin-bottom:0.375rem;">1. Buat atau Gabung Ruang</h3><p style="font-size:0.8125rem;color:var(--text-muted);">Gunakan tombol Buat Ruang di Beranda untuk sekolah, kantor, komunitas, kursus, organisasi, olahraga, keagamaan, atau keluarga. Bagikan kode ruang agar anggota bisa bergabung.</p></div>
            <div class="card"><h3 style="font-size:0.9375rem;margin-bottom:0.375rem;">2. Kelola Aktivitas</h3><p style="font-size:0.8125rem;color:var(--text-muted);">Di dalam ruang tersedia 6 tab: Absen, Jadwal, Tugas, Materi, Soal, dan Kuis dengan dukungan lampiran file PDF/Word.</p></div>
            <div class="card"><h3 style="font-size:0.9375rem;margin-bottom:0.375rem;">3. Database Real-Time</h3><p style="font-size:0.8125rem;color:var(--text-muted);">Seluruh data awal sengaja dikosongkan pada objek JavaScript <code>db</code> agar mudah dihubungkan ke Firebase atau REST API.</p></div>
            <div class="card"><h3 style="font-size:0.9375rem;margin-bottom:0.375rem;">4. Responsif & Tema</h3><p style="font-size:0.8125rem;color:var(--text-muted);">Tampilan otomatis menyesuaikan layar PC, laptop, tablet, dan HP. Ganti mode terang/gelap dan warna aksen di Pengaturan.</p></div>
          </div>
        `;
      } else if (state.view === "settings") {
        const colors = [{"id": "navy", "hex": "linear-gradient(135deg,#0D1B36 50%,#90B5E3 50%)"}, {"id": "noir", "hex": "linear-gradient(135deg,#0E0E10 50%,#C9A24B 50%)"}, {"id": "mocha", "hex": "linear-gradient(135deg,#1E130D 50%,#D38E63 50%)"}, {"id": "forest", "hex": "linear-gradient(135deg,#102A23 50%,#D9C38B 50%)"}, {"id": "burgundy", "hex": "linear-gradient(135deg,#1B1517 50%,#E08A9D 50%)"}];
        el.innerHTML = `
          <div class="page-head">
            <div>
              <h1 class="page-title">Pengaturan</h1>
              <p class="page-sub">Kelola profil, tema, dan warna aplikasi</p>
            </div>
          </div>
          <div class="grid-2">
            <div class="card">
              <h3 style="font-size:0.9375rem;margin-bottom:0.75rem;">Profil</h3>
              <div class="field"><label>Nama Lengkap</label><input class="input" id="setName" value="${esc(db.profile.name)}"></div>
              <div class="field"><label>Email</label><input class="input" id="setEmail" type="email" value="${esc(db.profile.email)}" placeholder="nama@email.com"></div>
              <div class="field">
                <label>Kategori Penggunaan</label>
                <select class="select" id="setWorkspace">
                  ${["Semua Kalangan", ...Object.keys(MENU)].map(w =>
                    `<option ${db.profile.workspace === w ? "selected" : ""}>${w}</option>`
                  ).join("")}
                </select>
              </div>
              <div class="field"><label>Foto Profil</label><input class="input" id="setPhoto" type="file" accept="image/*"></div>
              <button class="btn btn-primary" onclick="saveProfile()">Simpan</button>
            </div>
            <div class="card">
              <h3 style="font-size:0.9375rem;margin-bottom:0.75rem;">Tampilan</h3>
              <div class="field">
                <button class="tema-baris" type="button" role="switch" data-tema data-tema-anim aria-checked="${db.settings.theme === "dark"}">
                  <span class="tema-kotak"><svg class="t-ikon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="t-surya"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/></g><path class="t-bulan" d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg></span>
                  <span class="tema-teks">Mode Gelap</span>
                  <span class="sakelar" aria-hidden="true"><i></i></span>
                </button>
              </div>
              <div class="field" style="margin-top:1rem;">
                <label>Warna Aksen</label>
                <div class="swatch-row">
                  ${colors.map(c => `<button class="swatch ${db.settings.accent === c.id ? "active" : ""}" style="background:${c.hex}" onclick="setAccent('${c.id}')" title="${c.id}"></button>`).join("")}
                </div>
              </div>
              <div class="hp-akun">
                <button class="btn" onclick="navigate('help')">Bantuan</button>
                <button class="btn btn-danger" onclick="$('logoutBtn').click()">Keluar</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    function bukaTab(id, tab) {
      clearTimeout(skTimer);
      state.view = "room";
      state.activeRoomId = id;
      state.activeTab = tab;
      toggleSidebar(false);
      jumpTo(0);
      setActiveNav();
      go();
    }

    function openCreateRoomModal() {
      const code = genCode();
      openModal("Buat Ruang Baru", `
        <div class="field"><label>Nama Ruang</label><input class="input" id="rName" placeholder="Misal: Kelas 10A / Tim Proyek"></div>
        <div class="field"><label>Kategori</label>
          <select class="select" id="rCat">${Object.keys(MENU).map(c => `<option>${c}</option>`).join("")}</select>
        </div>
        <div class="field"><label>Mata Pelajaran / Topik</label><input class="input" id="rSub" placeholder="Misal: Matematika / Pemasaran"></div>
        <div class="field"><label>Kode Ruang</label><input class="input" id="rCode" value="${code}" readonly></div>
        <div class="modal-foot">
          <button class="btn" onclick="closeModal()">Batal</button>
          <button class="btn btn-primary" onclick="createRoom()">Simpan</button>
        </div>
      `);
    }

    function createRoom() {
      const name = $("rName").value.trim();
      if (!name) return showToast("Nama ruang wajib diisi");
      db.rooms.unshift({
        id: "r_" + Date.now(),
        name,
        category: $("rCat").value,
        subject: $("rSub").value.trim(),
        code: $("rCode").value,
        color: db.rooms.length % ROOM_COLORS.length,
        items: { absen: [], jadwal: [], tugas: [], materi: [], soal: [], kuis: [] }
      });
      state.lastRoomId = db.rooms[0].id;
      closeModal();
      if (KELAS.includes(state.view)) navigate(state.view);
      else { renderSidebarRooms(); render(); }
      showToast("Ruang berhasil dibuat");
    }

    function openJoinRoomModal() {
      openModal("Gabung dengan Kode", `
        <div class="field"><label>Masukkan Kode Ruang</label><input class="input" id="joinCode" placeholder="Contoh: AB12CD"></div>
        <div class="modal-foot">
          <button class="btn" onclick="closeModal()">Batal</button>
          <button class="btn btn-primary" onclick="joinRoom()">Gabung</button>
        </div>
      `);
    }

    function joinRoom() {
      const code = $("joinCode").value.trim().toUpperCase();
      const found = db.rooms.find(r => r.code === code);
      if (!found) return showToast("Kode ruang tidak ditemukan di sesi ini");
      closeModal();
      openRoom(found.id);
    }

    const IKON_HAPUS = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
    function tanyaHapus(id) {
      const r = db.rooms.find(x => x.id === id);
      openModal("Hapus Ruang", `<p>Ruang <strong>${esc(r.name)}</strong> beserta semua isinya akan dihapus permanen.</p>
        <div class="modal-foot"><button class="btn" onclick="closeModal()">Batal</button><button class="btn btn-danger" onclick="closeModal(); deleteRoom('${r.id}')">Ya, Hapus</button></div>`);
    }

    // Elemen yang berpindah tempat digeser halus dari posisi lamanya (teknik FLIP)
    function geser(pilih, ubah, durasi) {
      const lama = [...document.querySelectorAll(pilih)].map(e => [e, e.getBoundingClientRect()]);
      ubah();
      lama.forEach(([e, a]) => {
        if (!e.isConnected) return;
        const b = e.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top;
        if (x || y) e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], { duration: durasi, easing: "cubic-bezier(.2,.8,.2,1)" });
      });
    }

    async function deleteRoom(id) {
      const room = db.rooms.find(r => r.id === id);
      if (!room) return;
      const adaAgenda = ROOM_TABS.some(t => room.items[t.key].some(it => it.deadline));
      db.rooms = db.rooms.filter(r => r.id !== id);
      if (state.picked === id) state.picked = null;
      if (state.lastRoomId === id) state.lastRoomId = null;
      showToast("Ruang dihapus");
      const card = document.querySelector(`.room-card[data-id="${id}"]`);
      if (!card) return navigate("home");

      const durasi = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350;
      card.style.pointerEvents = "none";
      await card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.8)" }], { duration: durasi * .7, easing: "ease-in", fill: "forwards" }).finished;
      if (!card.isConnected) return setActiveNav();

      geser("#appView .room-card, #judulRuang", () => {
        const grid = card.parentElement;
        card.remove();
        $("judulRuang").textContent = `Ruang Aktif (${db.rooms.length})`;
        if (!db.rooms.length) grid.outerHTML = emptyState("home", "Belum ada ruang", "Buat ruang baru atau gabung dengan kode ruang.", "", "");
        const agenda = $("agenda");
        if (adaAgenda || !db.rooms.length) agenda.innerHTML = agendaHtml();
      }, durasi);
      setActiveNav();
    }

    function openAddItemModal(roomId, tab) {
      const label = labelFor(tab, db.rooms.find(r => r.id === roomId)?.category);
      openModal("Tambah " + label, `
        <div class="field"><label>Judul</label><input class="input" id="iTitle" placeholder="Judul ${label.toLowerCase()}"></div>
        <div class="field"><label>Keterangan</label><textarea class="textarea" id="iDesc" placeholder="Detail atau instruksi..."></textarea></div>
        ${tab === "materi" ? "" : `<div class="field"><label>${tab === "jadwal" ? "Tanggal & Waktu" : "Batas Waktu (Opsional)"}</label><input class="input" id="iDeadline" type="datetime-local"></div>`}
        ${NO_FILE.includes(tab) ? "" : `<div class="field"><label>Lampiran PDF / Word (Opsional)</label><label class="drop"><input id="iFile" type="file" accept=".pdf,.doc,.docx" onchange="this.nextElementSibling.textContent = this.files[0] ? this.files[0].name : 'Ketuk untuk memilih file'"><span>Ketuk untuk memilih file</span></label></div>`}
        ${tab === "kuis" ? formKuis() : ""}
        <div class="modal-foot">
          <button class="btn" onclick="closeModal()">Batal</button>
          <button class="btn btn-primary" onclick="addItem('${roomId}','${tab}')">Simpan</button>
        </div>
      `);
      $("modalTitle").innerHTML = badge(tab) + "Tambah " + label;
    }

    function addItem(roomId, tab) {
      const room = db.rooms.find(r => r.id === roomId);
      const title = $("iTitle").value.trim();
      if (!room || !title) return showToast("Judul wajib diisi");
      const questions = tab === "kuis" ? bacaSoal() : undefined;
      if (questions === null) return;
      const file = $("iFile")?.files[0];
      if (file && file.size > 700 * 1024) return showToast("Lampiran maksimal 700 KB");
      const item = {
        id: "i_" + Date.now(), title,
        desc: $("iDesc").value.trim(),
        uploadedAt: nowStr(),
        deadline: $("iDeadline")?.value.replace("T", " ") || "",
        fileName: file ? file.name : "",
        questions
      };
      const save = () => { room.items[tab].unshift(item); closeModal(); render(); showToast("Data berhasil ditambahkan"); };
      if (!file) return save();
      const btn = document.querySelector("#modalBody .btn-primary");
      btn.disabled = true;
      btn.parentElement.insertAdjacentHTML("beforebegin", '<div class="meta" id="upText">Mengirim 0%</div><div class="prog"><i id="upBar"></i></div>');
      const bar = $("upBar"), text = $("upText");
      let real = 0, shown = 0;
      const reader = new FileReader();
      reader.onprogress = (e) => { if (e.lengthComputable) real = e.loaded / e.total * 100; };
      reader.onload = () => { item.fileData = reader.result; real = 100; };
      const timer = setInterval(() => {
        if (!bar.isConnected || !$("modalBackdrop").classList.contains("open")) return clearInterval(timer);
        shown = Math.min(real, shown + 4);
        bar.style.width = shown + "%";
        text.textContent = "Mengirim " + Math.round(shown) + "%";
        if (shown >= 100) { clearInterval(timer); save(); }
      }, 40);
      reader.onerror = () => { clearInterval(timer); btn.disabled = false; showToast("File gagal dibaca, pilih ulang filenya"); };
      reader.readAsDataURL(file);
    }

    function deleteItem(roomId, tab, itemId) {
      const room = db.rooms.find(r => r.id === roomId);
      if (!room) return;
      room.items[tab] = room.items[tab].filter(i => i.id !== itemId);
      render();
      showToast("Data dihapus");
    }

    function postAnnouncement() {
      const title = $("annTitle").value.trim();
      const body = $("annBody").value.trim();
      if (!title || !body) return showToast("Lengkapi judul dan isi pengumuman");
      db.announcements.unshift({ id: "a_" + Date.now(), title, body, createdAt: nowStr() });
      render();
      showToast("Pengumuman terkirim");
    }

    function deleteAnnouncement(id) {
      db.announcements = db.announcements.filter(a => a.id !== id);
      render();
      showToast("Pengumuman dihapus");
    }

    function saveProfile() {
      db.profile.name = $("setName").value.trim() || "Pengguna";
      db.profile.email = $("setEmail").value.trim();
      db.profile.workspace = $("setWorkspace").value;
      const f = $("setPhoto").files && $("setPhoto").files[0];
      if (f) {
        const reader = new FileReader();
        reader.onload = (e) => {
          db.profile.photo = e.target.result;
          applyTheme();
          showToast("Profil disimpan");
        };
        reader.readAsDataURL(f);
      } else {
        applyTheme();
        showToast("Profil disimpan");
      }
    }

    function syncAppearance() {
      simpan();
      applyTheme();
      document.querySelectorAll(".swatch").forEach(b => b.classList.toggle("active", b.title === db.settings.accent));
    }
    function setTheme(t) { db.settings.theme = t; syncAppearance(); }
    function setAccent(a) { db.settings.accent = a; syncAppearance(); }

    // Posisi halaman bertahan saat refresh (per tab browser)
    const KUNCI_POSISI = "mebieu-posisi";
    function simpanPosisi() {
      try { sessionStorage.setItem(KUNCI_POSISI, JSON.stringify(state)); } catch (e) {}
    }
    function muatPosisi() {
      try { Object.assign(state, JSON.parse(sessionStorage.getItem(KUNCI_POSISI))); } catch (e) {}
      const ada = (id) => db.rooms.some(r => r.id === id);
      if (state.view === "room" && !ada(state.activeRoomId)) { state.view = "home"; state.activeRoomId = null; }
      if (!ada(state.lastRoomId)) state.lastRoomId = null;
      if (!ada(state.picked)) state.picked = null;
    }
    addEventListener("pagehide", simpanPosisi);
    document.addEventListener("visibilitychange", () => { if (document.hidden) simpanPosisi(); });

    document.addEventListener("DOMContentLoaded", () => {
      try {
        $("moreBtn").addEventListener("click", () => toggleSidebar());
        matchMedia("(max-width: 768px)").addEventListener("change", () => toggleSidebar(false));
        $("modalCloseBtn").addEventListener("click", closeModal);
        $("modalBackdrop").addEventListener("click", (e) => { if (e.target === $("modalBackdrop")) closeModal(); });
        document.querySelectorAll("[data-view]").forEach(btn => {
          btn.addEventListener("click", () => navigate(btn.dataset.view));
        });
        $("logoutBtn").addEventListener("click", () => {
          openModal("Keluar", `
            <div class="logout-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H4V3h5M16 17l5-5-5-5M21 12H9"/></svg></div>
            <h2>Keluar dari MEBIEU?</h2>
            <p>Anda akan keluar dari sesi <strong>${esc(db.profile.name)}</strong>.</p>
            <div class="modal-foot">
              <button class="btn btn-danger" onclick="closeModal(); Masuk.keluar()">Ya, Keluar</button>
              <button class="btn" onclick="closeModal()">Batal</button>
            </div>
          `, "logout");
        });

        setInterval(() => {
          $("liveClock").textContent = new Date().toLocaleTimeString("id-ID", { hour12: false });
        }, 1000);
        $("liveClock").textContent = new Date().toLocaleTimeString("id-ID", { hour12: false });

        muatPosisi();
        applyTheme();
        setActiveNav();
        // Sudah masuk: tampilan digambar sekali setelah data datang (js/awan.js)
        if (!localStorage.getItem("mebieu-sesi")) render();
      } catch (err) {
        console.error(err);
      }
    });

(() => {
  // Sticky header: efek kaca dan bayangan saat digulir
  const bar = document.querySelector('.topbar');
  const onScroll = () => { if (!document.body.classList.contains('locked')) bar.classList.toggle('scrolled', window.scrollY > 8); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// Sidebar desktop: dropdown Kelas dan mode ciut
function setKelas(open) {
  document.getElementById("kelasGroup").classList.toggle("open", open);
  const b = document.getElementById("kelasBtn");
  b.classList.toggle("open", open);
  b.setAttribute("aria-expanded", open);
}
function syncKelas() {
  const child = db.rooms.length > 0 && KELAS.includes(currentKey());
  if (child) setKelas(true);
  document.getElementById("kelasBtn").classList.toggle("has-active", child);
}
document.getElementById("sbToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("sb-mini");
});
document.getElementById("kelasBtn").addEventListener("click", () => {
  const root = document.documentElement;
  if (root.classList.contains("sb-mini")) { root.classList.remove("sb-mini"); return setKelas(true); }
  setKelas(!document.getElementById("kelasGroup").classList.contains("open"));
});

// Penanda menu aktif yang meluncur
const dsb = document.querySelector(".dsb");
const pill = document.createElement("i");
pill.className = "d-pill";
dsb.appendChild(pill);
let pillUntil = 0, pillFrame = 0, pillTarget = null, slideUntil = 0;
function placePill() {
  const mini = document.documentElement.classList.contains("sb-mini");
  const open = document.getElementById("kelasGroup").classList.contains("open");
  const el = (!mini && open && dsb.querySelector(".d-sub.active")) || dsb.querySelector(".d-item.active, .d-item.has-active");
  // Meluncur hanya saat menu aktif berganti; selain itu menempel pada posisinya
  if (el !== pillTarget) { pillTarget = el; slideUntil = performance.now() + 350; }
  pill.classList.toggle("follow", performance.now() > slideUntil);
  pill.style.opacity = el ? 1 : 0;
  if (el) {
    pill.style.transform = `translateY(${el.offsetTop}px)`;
    pill.style.height = el.offsetHeight + "px";
  }
  pillFrame = performance.now() < pillUntil ? requestAnimationFrame(placePill) : 0;
}
function trackPill() {
  pillUntil = performance.now() + 450;
  if (!pillFrame) pillFrame = requestAnimationFrame(placePill);
}
new MutationObserver(trackPill).observe(dsb, { subtree: true, attributes: true, attributeFilter: ["class"] });
new MutationObserver(trackPill).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
addEventListener("resize", trackPill);

trackPill();
