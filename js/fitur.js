// Data tersimpan di perangkat agar tidak hilang saat refresh
const KUNCI = "mebieu-db";
try {
  const d = JSON.parse(localStorage.getItem(KUNCI));
  if (d) {
    Object.assign(db.profile, d.profile);
    Object.assign(db.settings, d.settings);
  }
} catch (e) { console.warn("Data tersimpan tidak terbaca", e); }
function simpan() {
  try { localStorage.setItem(KUNCI, JSON.stringify({ profile: db.profile, settings: db.settings })); return true; }
  catch { return false; }
}

// Progres belajar, label tenggat, kalender mingguan, salin/bagikan kode, kuis interaktif
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const TUGASAN = ["tugas", "soal", "kuis"];
const parseWaktu = (s) => new Date(s.replace(" ", "T"));
const jam = (d) => String(d.getHours()).padStart(2, "0") + "." + String(d.getMinutes()).padStart(2, "0");
function fmtWaktu(s) {
  const d = parseWaktu(s), y = d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "";
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]}${y}, ${jam(d)}`;
}
function statusItem(it, tab) {
  if (it.done) return ["hijau", "Selesai"];
  if (!it.deadline) return ["", ""];
  const sisa = parseWaktu(it.deadline) - Date.now(), tugas = TUGASAN.includes(tab);
  if (sisa < 0) return tugas ? ["merah", "Terlambat"] : ["", "Sudah lewat"];
  return sisa < 1728e5 ? ["kuning", "Mendekati batas"] : ["", ""];
}
function label(it, tab) {
  const [c, t] = statusItem(it, tab);
  const teks = [t, it.deadline ? fmtWaktu(it.deadline) : ""].filter(Boolean).join(": ");
  return teks ? `<span class="lbl ${c}">${teks}</span>` : "";
}
const semuaItem = (rooms, tabs) => rooms.flatMap(r => tabs.flatMap(t => r.items[t].map(it => ({ r, t, it }))))
  .filter(a => a.it.deadline).sort((a, b) => a.it.deadline.localeCompare(b.it.deadline));

function tombolSelesai(r, t, it) {
  if (!TUGASAN.includes(t)) return "";
  return `<button class="btn btn-sm cek ${it.done ? "on" : ""}" aria-pressed="${!!it.done}" onclick="toggleDone('${r.id}','${t}','${it.id}')">✓ Selesai</button>`;
}
function toggleDone(rid, tab, id) {
  const it = db.rooms.find(r => r.id === rid)?.items[tab].find(i => i.id === id);
  if (!it) return;
  it.done = !it.done;
  simpan();
  render();
}
function progres(r) {
  const n = r.items.tugas.length, s = r.items.tugas.filter(i => i.done).length;
  return { n, s, p: n ? Math.round(s / n * 100) : 0 };
}
const cincin = (p) => `<span class="ring" style="--p:${p}" role="img" aria-label="${p}% selesai"><b>${p}%</b></span>`;
const barProgres = (r) => { const g = progres(r); return `<div class="pbar"><div class="meta">${g.s} dari ${g.n} selesai (${g.p}%)</div><div class="prog"><i style="width:${g.p}%"></i></div></div>`; };

const kepala = (t, s) => `<div class="page-head"><div><h1 class="page-title">${t}</h1><p class="page-sub">${s}</p></div></div>`;
const buka = (a) => `bukaTab('${a.r.id}','${a.t}')`;

function halamanProgres() {
  return kepala("Progres Belajar", "Persentase tugas selesai per ruang") + (db.rooms.length
    ? `<div class="grid-3">${db.rooms.map(r => { const g = progres(r); return `<button class="card pcard" onclick="bukaTab('${r.id}','tugas')">${cincin(g.p)}<span><strong>${esc(r.name)}</strong><span class="meta">${g.n ? `${g.s} dari ${g.n} tugas selesai` : "Belum ada tugas"}</span></span></button>`; }).join("")}</div>`
    : emptyState("progres", "Belum ada ruang", "Buat ruang dan tambahkan tugas untuk melihat progres.", "", ""));
}
function halamanTenggat(rooms) {
  const list = semuaItem(rooms, TUGASAN);
  const cat = rooms.length === 1 ? rooms[0].category : null;
  const judul = cat ? labelFor("tenggat", cat) : "Tenggat";
  const jenis = cat ? TUGASAN.map(k => menuFor(cat).items[k]).filter(Boolean).join(", ") : "Tugas, soal, dan kuis";
  return list.length ? list.map(a => `<div class="list-item"><div class="li-main">${badge(a.t)}<div><button class="link" onclick="${buka(a)}">${esc(a.it.title)}</button><div class="meta">${labelFor(a.t, a.r.category)}, ${esc(a.r.name)}</div>${label(a.it, a.t)}</div></div>${tombolSelesai(a.r, a.t, a.it)}</div>`).join("")
    : emptyState("tenggat", `Belum ada ${judul.toLowerCase()}`, `${jenis} yang punya batas waktu akan muncul di sini.`, "", "");
}
function kalender(rooms) {
  const awal = new Date(); awal.setHours(0, 0, 0, 0);
  awal.setDate(awal.getDate() - (awal.getDay() + 6) % 7 + (state.week || 0) * 7);
  const list = semuaItem(rooms, ROOM_TABS.map(t => t.key));
  const hari = Array.from({ length: 7 }, (_, i) => { const d = new Date(awal); d.setDate(d.getDate() + i); return d; });
  const pendek = (d) => `${d.getDate()} ${BLN[d.getMonth()]}`;
  return `<div class="cal-nav"><button class="btn btn-sm" onclick="geserMinggu(-1)">Sebelumnya</button><button class="btn btn-sm" onclick="geserMinggu(0)">Minggu ini</button><button class="btn btn-sm" onclick="geserMinggu(1)">Berikutnya</button></div>
  <p class="meta">${pendek(hari[0])} sampai ${pendek(hari[6])} ${hari[6].getFullYear()}</p>
  <div class="week">${hari.map(d => { const ev = list.filter(a => parseWaktu(a.it.deadline).toDateString() === d.toDateString());
    return `<div class="day ${d.toDateString() === new Date().toDateString() ? "today" : ""}"><h3>${HARI[d.getDay()]} <span>${pendek(d)}</span></h3>${ev.map(a => `<button class="ev ${statusItem(a.it, a.t)[0]}" onclick="${buka(a)}"><b>${jam(parseWaktu(a.it.deadline))}</b> ${esc(a.it.title)}<small>${esc(a.r.name)}</small></button>`).join("") || `<p class="meta">Kosong</p>`}</div>`; }).join("")}</div>`;
}
function geserMinggu(n) { state.week = n ? (state.week || 0) + n : 0; render(); }

// Mengembalikan true jika halaman sudah digambar di sini
function renderFitur(el) {
  const room = db.rooms.find(r => r.id === state.activeRoomId);
  if (state.view === "progres") el.innerHTML = halamanProgres();
  else if (state.view === "kalender") el.innerHTML = kepala("Kalender", "Agenda mingguan dari semua ruang") + kalender(db.rooms);
  else if (state.view === "tenggat") el.innerHTML = kepala("Tenggat", "Dari semua ruang") + halamanTenggat(db.rooms);
  else if (state.view === "room" && state.activeTab === "tenggat" && room)
    el.innerHTML = kepala(labelFor("tenggat", room.category), esc(room.name)) + (db.rooms.length > 1 ? roomSelect("select m-room") : "") + halamanTenggat([room]);
  else return false;
  return true;
}

async function salinTeks(teks, pesan) {
  try { await navigator.clipboard.writeText(teks); }
  catch {
    const t = document.createElement("textarea");
    t.value = teks; document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy"); t.remove();
    if (!ok) return showToast("Gagal menyalin, salin kodenya manual");
  }
  showToast(pesan);
}
const salinKode = (kode) => salinTeks(kode, "Kode disalin");
async function bagikanKode(id) {
  const r = db.rooms.find(x => x.id === id);
  const text = `Gabung ke ruang "${r.name}" di MEBIEU dengan kode: ${r.code}`;
  if (navigator.share) {
    try { return await navigator.share({ text }); }
    catch (e) { if (e.name === "AbortError") return; }
  }
  salinTeks(text, "Undangan disalin, tinggal tempel di chat");
}

/* ---------- Kuis ---------- */
let nomorSoal = 0;
function blokSoal() {
  const n = ++nomorSoal;
  return `<fieldset class="qblock"><legend>Soal</legend><textarea class="textarea qtext" placeholder="Tulis pertanyaan"></textarea>
  <p class="meta">Isi minimal 2 pilihan, lalu tandai jawaban benar.</p>${[0, 1, 2, 3].map(i => `<div class="qopt"><input type="radio" name="benar${n}" value="${i}" ${i ? "" : "checked"} aria-label="Jawaban benar ${"ABCD"[i]}"><input class="input" placeholder="Pilihan ${"ABCD"[i]}"></div>`).join("")}</fieldset>`;
}
const formKuis = () => `<div id="qList">${blokSoal()}</div><button class="btn btn-sm" onclick="$('qList').insertAdjacentHTML('beforeend', blokSoal())">Tambah soal</button>`;
function bacaSoal() {
  const hasil = [];
  for (const b of document.querySelectorAll(".qblock")) {
    const q = b.querySelector(".qtext").value.trim();
    const isi = [...b.querySelectorAll(".qopt .input")].map(i => i.value.trim());
    const benar = +b.querySelector("input[type=radio]:checked").value;
    if (!q && !isi.some(Boolean)) continue;
    if (!q || isi.filter(Boolean).length < 2 || !isi[benar]) return showToast("Lengkapi pertanyaan, 2 pilihan, dan jawaban benar"), null;
    hasil.push({ q, opts: isi.filter(Boolean), ans: isi.slice(0, benar).filter(Boolean).length });
  }
  return hasil.length ? hasil : (showToast("Tambahkan minimal 1 soal"), null);
}
let main_ = null;
function mulaiKuis(rid, id) {
  const it = db.rooms.find(r => r.id === rid).items.kuis.find(i => i.id === id);
  main_ = { it, i: 0, pilih: -1, benar: 0 };
  tampilSoal();
}
function tampilSoal() {
  const { it, i, pilih, benar } = main_, total = it.questions.length;
  if (i >= total) {
    it.done = true; it.score = Math.round(benar / total * 100);
    simpan();
    openModal(it.title, `<div class="hasil">${cincin(it.score)}<h2>Skor ${it.score}</h2><p>${benar} dari ${total} jawaban benar</p></div>
      <div class="modal-foot"><button class="btn" onclick="main_.i=0;main_.benar=0;tampilSoal()">Ulangi</button><button class="btn btn-primary" onclick="closeModal();render()">Selesai</button></div>`, "quiz");
    return;
  }
  const s = it.questions[i];
  openModal(it.title, `<div class="meta">Soal ${i + 1} dari ${total}</div><div class="prog"><i style="width:${i / total * 100}%"></i></div>
    <p class="tanya">${esc(s.q)}</p>${s.opts.map((o, n) => `<button class="opsi ${pilih === n ? "on" : ""}" aria-pressed="${pilih === n}" onclick="pilihJawaban(${n})"><b>${"ABCD"[n]}</b><span>${esc(o)}</span></button>`).join("")}
    <div class="modal-foot"><button class="btn btn-primary" onclick="lanjutSoal()" ${pilih < 0 ? "disabled" : ""}>${i + 1 === total ? "Lihat skor" : "Lanjut"}</button></div>`, "quiz");
}
function pilihJawaban(n) {
  main_.pilih = n;
  document.querySelectorAll(".opsi").forEach((b, k) => { b.classList.toggle("on", k === n); b.setAttribute("aria-pressed", k === n); });
  document.querySelector("#modalBody .btn-primary").disabled = false;
}
function lanjutSoal() {
  if (main_.pilih < 0) return;
  if (main_.pilih === main_.it.questions[main_.i].ans) main_.benar++;
  main_.i++; main_.pilih = -1;
  tampilSoal();
}
const tombolKuis = (r, it) => it.questions ? `<button class="btn btn-primary btn-sm" onclick="mulaiKuis('${r.id}','${it.id}')">${it.score == null ? "Mulai kuis" : "Ulangi kuis"}</button><span class="meta">${it.questions.length} soal${it.score == null ? "" : ", skor " + it.score}</span>` : "";
