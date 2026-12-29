/* Mode terang/gelap: tema baru menyebar melingkar dari titik yang diketuk. */
// Semua tombol tema mengikuti tema yang sedang tampil
function tandaiTema() {
  const gelap = db.settings.theme === "dark";
  document.querySelectorAll("[data-tema]").forEach((b) => {
    b.setAttribute(b.matches('[role="switch"]') ? "aria-checked" : "aria-pressed", gelap);
  });
}

// iOS hanya menjalankan :active bila ada pendengar sentuh
addEventListener("touchstart", () => {}, { passive: true });

(() => {
  const akar = document.documentElement;
  let sibuk = false;

  // Ukuran layar penuh, termasuk area di balik bar browser HP yang bisa menyusut
  function ukuranPenuh() {
    const p = document.createElement("div");
    p.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
    document.body.appendChild(p);
    const u = { w: Math.max(innerWidth, p.offsetWidth), h: Math.max(innerHeight, p.offsetHeight) };
    p.remove();
    return u;
  }

  // Dipakai tombol di aplikasi dan di halaman login
  window.sebarTema = (tombol, tema, pasang = () => setTheme(tema)) => {
    if (sibuk) return;
    if (tema === akar.dataset.theme || matchMedia("(prefers-reduced-motion: reduce)").matches || !document.startViewTransition) {
      pasang();
      return;
    }

    // Pusat lingkaran: ikon/sakelar pada tombol (juga benar saat dipakai lewat keyboard)
    const r = (tombol.querySelector(".sakelar") || tombol).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const { w, h } = ukuranPenuh();
    // Ditambah 48px agar pojok terjauh pasti tertutup
    const jari = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 48;

    sibuk = true;
    // Ikon tombol/sakelar yang ditekan diberi lapisan sendiri agar tetap bergerak selama warna menyebar
    const sakelar = tombol.querySelector(".sakelar");
    let lapisan = null;
    if (!sakelar) { lapisan = tombol; lapisan.style.viewTransitionName = "tema-ikon"; }
    else if (sakelar.getBoundingClientRect().top >= document.querySelector(".topbar").getBoundingClientRect().bottom) {
      // sakelar yang sedang berada di bawah header tidak diangkat, agar tidak menimpa header
      lapisan = sakelar; lapisan.style.viewTransitionName = "tema-sakelar";
    }
    // tombol tema lain langsung berganti keadaan tanpa animasi
    document.querySelectorAll("[data-tema]").forEach((b) => b !== tombol && b.classList.add("tema-diam"));
    akar.classList.add("ganti-tema");
    const vt = document.startViewTransition(pasang);
    vt.ready.then(() => akar.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${jari}px at ${x}px ${y}px)`] },
      { duration: 900, easing: "cubic-bezier(.35,0,.25,1)", fill: "both", pseudoElement: "::view-transition-new(root)" }
    )).catch(() => {});
    vt.finished.finally(() => {
      if (lapisan) lapisan.style.viewTransitionName = "";
      document.querySelectorAll(".tema-diam").forEach((el) => el.classList.remove("tema-diam"));
      akar.classList.remove("ganti-tema");
      sibuk = false;
    });
  };

  document.addEventListener("click", (e) => {
    const tombol = e.target.closest("[data-tema]");
    if (!tombol || sibuk) return;
    window.sebarTema(tombol, akar.dataset.theme === "dark" ? "light" : "dark");
  });
})();
