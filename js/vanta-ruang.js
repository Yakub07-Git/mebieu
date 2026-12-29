/* Vanta BIRDS pada kartu dan banner Ruang/Kelas, warnanya mengikuti warna ruang.
   Kawanan burung terbang di bidang yang tidak selebar kartu, jadi kanvas dibuat selebar kartu
   dengan rasio 3:2 lalu dipotong di tengah. Burung memenuhi lebar tanpa jadi gepeng.
   Hanya kartu yang terlihat yang dianimasikan (maks. 4), agar HP tidak berat. */
(() => {
  if (!window.VANTA?.BIRDS || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const view = document.getElementById('appView'), aktif = new Map(), terlihat = new Set(), gagal = new WeakSet();

  /* Ganti segitiga bawaan Vanta dengan burung utuh: kepala, paruh, badan, sayap dua sendi, ekor bercabang.
     Satuan: setengah bentang sayap = 1, sumbu z = arah kepala. */
  const bentuk = (() => {
    const titik = [], terang = [];
    const segitiga = (a, b, c, t) => { titik.push(...a, ...b, ...c); terang.push(...t); };
    // badan: [posisi z, lebar, tinggi] dari ujung paruh ke pangkal ekor
    const irisan = [[.62,0,0],[.48,.035,.03],[.39,.08,.075],[.29,.062,.06],[.10,.12,.11],[-.14,.085,.075],[-.34,.03,.022]];
    const cincin = ([z, w, h]) => [[0,h,z],[w,0,z],[0,-h,z],[-w,0,z]];
    const cahaya = [1, .84, .7, .84];
    for (let i = 1; i < irisan.length; i++) {
      const a = cincin(irisan[i - 1]), b = cincin(irisan[i]), paruh = i === 1 ? .65 : 1;
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4, p = cahaya[j] * paruh, q = cahaya[k] * paruh;
        segitiga(a[j], b[j], b[k], [p, p, q]);
        segitiga(a[j], b[k], a[k], [p, q, q]);
      }
    }
    // sayap: [jarak dari badan, tepi depan, tepi belakang, terang]
    const sayap = [[.07,.24,-.20,.95],[.28,.32,-.22,1],[.46,.30,-.15,1],[.64,.24,-.17,.95],[.78,.14,-.13,.85],[.90,.02,-.20,.75],[1,-.15,-.17,.65]];
    [-1, 1].forEach(sisi => {
      for (let i = 1; i < sayap.length; i++) {
        const [x0, d0, b0, t0] = sayap[i - 1], [x1, d1, b1, t1] = sayap[i];
        segitiga([sisi*x0,0,d0], [sisi*x1,0,d1], [sisi*x1,0,b1], [t0, t1, t1*.85]);
        segitiga([sisi*x0,0,d0], [sisi*x1,0,b1], [sisi*x0,0,b0], [t0, t1*.85, t0*.85]);
      }
    });
    const ekor = [[-.17,0,-.68],[-.07,0,-.60],[0,0,-.57],[.07,0,-.60],[.17,0,-.68]];
    for (let i = 1; i < ekor.length; i++) segitiga([0,0,-.30], ekor[i - 1], ekor[i], [.9, .72, .72]);
    return { titik, terang };
  })();

  const vertexShader = `
    attribute vec2 reference;
    attribute vec3 birdColor;
    uniform sampler2D texturePosition;
    uniform sampler2D textureVelocity;
    uniform float ukuran;
    varying vec3 vWarna;
    void main() {
      vec4 data = texture2D(texturePosition, reference);
      vec3 v = normalize(texture2D(textureVelocity, reference).xyz);
      float fase = data.w;
      // sesekali melayang: kepakan mengecil, lalu mengepak lagi
      float kuat = mix(.15, 1., smoothstep(-.4, .2, sin(fase * .1 + reference.x * 6.283 + reference.y * 17.)));
      float pangkal = .10 + sin(fase) * .60 * kuat;
      float ujung = pangkal + sin(fase - 1.1) * .55 * kuat; // ujung sayap menyusul pangkal
      vec3 p = position;
      float s = abs(p.x);
      if (s > .07) {
        float dalam = min(s, .46) - .07, luar = max(s - .46, 0.);
        p.x = sign(p.x) * (.07 + dalam * cos(pangkal) + luar * cos(ujung));
        p.y += dalam * sin(pangkal) + luar * sin(ujung);
      }
      p.y -= sin(fase) * .04 * kuat; // badan naik turun
      p = mat3(modelMatrix) * (p * ukuran);
      v.z *= -1.;
      float xz = max(length(v.xz), .0001);
      float cy = v.x / xz, sy = v.z / xz, cz = sqrt(max(1. - v.y * v.y, 0.)), sz = v.y;
      mat3 belok = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy);
      mat3 angguk = mat3(cz, sz, 0, -sz, cz, 0, 0, 0, 1);
      p = belok * angguk * p + data.xyz;
      vWarna = birdColor;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }`;
  const fragmentShader = `
    varying vec3 vWarna;
    void main() { gl_FragColor = vec4(vWarna, 1.); }`;

  function burungNyata(fx) {
    const mesh = fx.scene?.children.find(o => o.geometry?.attributes.reference && o.material?.uniforms?.texturePosition);
    if (!mesh) return console.warn('Bentuk burung bawaan dipakai: mesh Vanta tidak dikenali');
    const lama = mesh.geometry.attributes, jumlah = lama.position.count / 9; // Vanta: 9 titik per burung
    let ukuran = 0;
    for (let i = 0; i < lama.position.count; i++) ukuran = Math.max(ukuran, Math.abs(lama.position.getX(i)));
    const n = bentuk.terang.length;
    const posisi = new Float32Array(jumlah * n * 3), warna = new Float32Array(jumlah * n * 3), acuan = new Float32Array(jumlah * n * 2);
    for (let b = 0; b < jumlah; b++) {
      const asal = b * 9, c = lama.birdColor;
      const rgb = c ? [c.getX(asal), c.getY(asal), c.getZ(asal)] : [1, 1, 1];
      posisi.set(bentuk.titik, b * n * 3);
      for (let i = 0; i < n; i++) {
        warna.set(rgb.map(k => k * bentuk.terang[i]), (b * n + i) * 3);
        acuan.set([lama.reference.getX(asal), lama.reference.getY(asal)], (b * n + i) * 2);
      }
    }
    const geometri = new THREE.BufferGeometry();
    geometri.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
    geometri.setAttribute('birdColor', new THREE.BufferAttribute(warna, 3));
    geometri.setAttribute('reference', new THREE.BufferAttribute(acuan, 2));
    const bahan = new THREE.ShaderMaterial({
      uniforms: Object.assign({}, mesh.material.uniforms, { ukuran: { value: ukuran } }),
      vertexShader, fragmentShader, side: THREE.DoubleSide
    });
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.geometry = geometri;
    mesh.material = bahan;
    mesh.frustumCulled = false;
  }

  function pasang(el) {
    const rgb = getComputedStyle(el).backgroundColor.match(/\d+/g), lebar = el.offsetWidth, tinggi = el.offsetHeight;
    if (!rgb || !lebar || !tinggi) return;
    const warna = rgb.slice(0, 3).map(Number);
    const hex = (putih) => warna.reduce((n, v) => (n << 8) | Math.round(v + (255 - v) * putih), 0);
    const tinggiKanvas = Math.round(Math.max(tinggi, lebar / 1.5));
    const kotak = document.createElement('div');
    kotak.className = 'vanta-kotak';
    kotak.setAttribute('aria-hidden', 'true');
    kotak.style.height = tinggiKanvas + 'px';
    el.prepend(kotak);
    try {
      const fx = VANTA.BIRDS({
        el: kotak, mouseControls: true, touchControls: true, gyroControls: false,
        minHeight: 1, minWidth: 1, scale: 1, scaleMobile: 1,
        backgroundColor: hex(0), color1: hex(.9), color2: hex(.5),
        birdSize: Math.min(2.2, Math.max(1, 440 / tinggiKanvas)), // sedikit lebih besar agar bentuknya terlihat
        quantity: lebar < 500 ? 3 : 4,
        separation: 45, alignment: 20, cohesion: 20, speedLimit: 4
      });
      burungNyata(fx);
      const ukur = new ResizeObserver(() => {
        if (el.offsetWidth === lebar && el.offsetHeight === tinggi) return;
        lepas(el); // ukuran kartu berubah: buat ulang dengan ukuran baru
        atur();
      });
      ukur.observe(el);
      aktif.set(el, { fx, ukur, kotak });
    } catch (e) { // warna polos tetap tampil
      console.warn('Vanta tidak bisa dijalankan', e);
      gagal.add(el);
      kotak.remove();
    }
  }

  function lepas(el) {
    const a = aktif.get(el);
    if (!a) return;
    const gl = a.fx.renderer;
    a.ukur.disconnect();
    a.fx.destroy();
    gl?.dispose();
    gl?.forceContextLoss(); // bebaskan jatah WebGL
    a.kotak.remove();
    aktif.delete(el);
  }

  function atur() {
    const memuat = view.classList.contains('rangka');
    aktif.forEach((_, el) => { if (memuat || !el.isConnected || !terlihat.has(el)) lepas(el); });
    if (memuat) return;
    terlihat.forEach(el => {
      if (!el.isConnected) terlihat.delete(el);
      else if (!aktif.has(el) && !gagal.has(el) && aktif.size < 4) pasang(el);
    });
  }

  const intip = new IntersectionObserver((daftar) => {
    daftar.forEach(d => d.isIntersecting ? terlihat.add(d.target) : terlihat.delete(d.target));
    atur();
  });
  const kenal = new WeakSet();
  function cari() {
    view.querySelectorAll('.room-banner').forEach(el => {
      if (!kenal.has(el)) { kenal.add(el); intip.observe(el); }
    });
    atur();
  }
  new MutationObserver(cari).observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  cari();
})();
