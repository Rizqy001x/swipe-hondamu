/* =====================================================================
   UPGRADE SWIPE HONDA-MU
   CARA PASANG: copy SELURUH isi file ini, lalu tempel di index.html
   TEPAT SEBELUM tag penutup </script> yang paling akhir. Selesai.
   (Jangan hapus kode lama. Fungsi baru otomatis menggantikan yang lama.)
   ===================================================================== */

const UP = { gid: 0, phase: 0, lastOff: 0 };

/* ---------- 1. MUSIK ARCADE 8-BIT (mengecil saat main) ---------- */
const MUS = {
  on: false, t: 0, step: 0, gain: null, noise: null,
  mel: [69,0,72,0,76,0,72,0,69,0,72,0,76,79,76,72, 65,0,69,0,72,0,69,0,65,0,69,0,72,77,72,69,
        67,0,71,0,74,0,71,0,67,0,71,0,74,76,74,71, 64,0,68,0,71,0,68,0,76,0,74,0,72,71,68,64],
  roots: [45, 41, 43, 40],
  f(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  start() {
    if (this.on) return;
    SFX.unlock();
    const c = SFX.ctx;
    if (!c) return;
    this.on = true;
    this.gain = c.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.connect(c.destination);
    const nb = c.createBuffer(1, Math.floor(c.sampleRate / 4), c.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;
    this.t = c.currentTime + 0.1;
    setInterval(() => this.tick(), 60);
  },
  tone(type, freq, t, dur, vol) {
    const c = SFX.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.gain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  hat(t) {
    const c = SFX.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    s.connect(f); f.connect(g); g.connect(this.gain);
    s.start(t); s.stop(t + 0.05);
  },
  tick() {
    const c = SFX.ctx;
    if (!c) return;
    const m = state.mode;
    const target = SFX.muted ? 0.0001
      : (m === 'playing' || m === 'rescuing' || m === 'smoke_fail') ? 0.05
      : (m === 'paused' || m === 'modal_back') ? 0.03 : 0.2;
    this.gain.gain.setTargetAtTime(target, c.currentTime, 0.4);
    if (SFX.muted) { this.t = c.currentTime + 0.1; return; }
    const dur = 60 / 150 / 4;
    while (this.t < c.currentTime + 0.25) {
      const s = this.step % 64, bar = Math.floor(s / 16), n = this.mel[s];
      if (n) this.tone('square', this.f(n), this.t, dur * 1.6, 0.35);
      if (s % 2 === 0) this.tone('triangle', this.f(this.roots[bar] + ((s % 8 === 4) ? 12 : 0)), this.t, dur * 1.8, 0.6);
      if (s % 4 === 2) this.hat(this.t);
      if (s % 8 === 0) this.tone('sine', 90, this.t, 0.09, 0.8);
      this.t += dur; this.step++;
    }
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => MUS.start(), { passive: true }));

/* ---------- 2. ADINDA SETENGAH BADAN + TEKS PER KATA ---------- */
(function () {
  const st = document.createElement('style');
  st.textContent = `
  .adinda-arcade-box{left:0;right:0;bottom:0;height:170px;border-radius:18px 18px 0 0;align-items:flex-end;padding:0 12px 0 4px;gap:6px;background:linear-gradient(to top,rgba(9,13,22,.97),rgba(15,23,42,.9));border:0;border-top:2px solid rgba(248,250,252,.3)}
  .adinda-portrait-wrap{width:150px;height:230px;flex:0 0 150px;margin-top:-70px;border:0;background:transparent;border-radius:0;overflow:hidden}
  .adinda-portrait-wrap img{object-fit:cover;object-position:top center;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6))}
  .adinda-bubble{font-family:"Courier New",monospace;font-weight:700;font-size:13px;line-height:1.5;text-shadow:2px 2px 0 #000;align-self:center;min-width:0}
  .adinda-bubble .w{opacity:0}.adinda-bubble .w.on{opacity:1}
  .adinda-bubble .hl{color:#fde047}
  .adinda-bubble .cta{color:#4ade80;margin-top:6px;display:none;animation:upblink .8s steps(2) infinite}
  @keyframes upblink{50%{opacity:.25}}`;
  document.head.appendChild(st);

  const b = document.querySelector('.adinda-bubble');
  b.innerHTML = '<div class="adinda-name">Adinda — Asisten Digital HoNDA</div><div id="upText"></div><div class="cta" id="upCta">👉 Geser atau tekan tombol arah untuk mulai melaju!</div>';
  const raw = 'Halo! Aku [Adinda], asisten digital HoNDA. Geser [KIRI/KANAN] untuk pindah jalur. Geser [ATAS] untuk [TERBANG] melewati [JALAN_PUTUS] dan rintangan. Injak [TANJAKAN] dan [BOOST] biar melesat!';
  let hl = false;
  document.getElementById('upText').innerHTML = raw.split(' ').map(t => {
    if (t.includes('[')) hl = true;
    const cls = hl ? 'w hl' : 'w';
    const txt = t.replace(/[\[\]]/g, '').replace(/_/g, ' ');
    if (t.includes(']')) hl = false;
    return '<span class="' + cls + '">' + txt + '</span>';
  }).join(' ');
  const spans = [...b.querySelectorAll('.w')], cta = document.getElementById('upCta');

  function upBlip() {
    if (SFX.muted || !SFX.ctx) return;
    const c = SFX.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'square'; o.frequency.value = 520 + Math.random() * 260;
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + 0.08);
  }
  let idx = 0, timer = null;
  setInterval(() => {
    const rd = state.mode === 'ready';
    if (rd && !timer) {
      idx = 0;
      spans.forEach(s => s.classList.remove('on'));
      cta.style.display = 'none';
      timer = setInterval(() => {
        if (idx < spans.length) { spans[idx++].classList.add('on'); upBlip(); }
        else { cta.style.display = 'block'; clearInterval(timer); timer = 'done'; }
      }, 150);
    } else if (!rd && timer) {
      if (timer !== 'done') clearInterval(timer);
      timer = null;
    }
  }, 100);
})();

/* ---------- 3. HELPER GAMBAR ---------- */
function u_rr(x, y, w, h, r, fill, stroke, lw) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
}
function u_poly(p, f) {
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  ctx.closePath(); ctx.fillStyle = f; ctx.fill();
}
function u_lg(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function u_shade(hex, a) {
  const n = parseInt(String(hex).replace('#', ''), 16), c = v => Math.max(0, Math.min(255, v));
  return 'rgb(' + c((n >> 16) + a) + ',' + c(((n >> 8) & 255) + a) + ',' + c((n & 255) + a) + ')';
}
function u_shadow(x, y, rx, ry, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function u_glow(x, y, r, col) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function u_quad(L0, L1, t0, t1, w, h, fill) {
  const a0 = projectRoad(t0, L0, w, h), a1 = projectRoad(t0, L1, w, h);
  const b0 = projectRoad(t1, L0, w, h), b1 = projectRoad(t1, L1, w, h);
  u_poly([[a0.x, a0.y], [a1.x, a1.y], [b1.x, b1.y], [b0.x, b0.y]], fill);
}

/* ---------- 4. SPAWN: JALAN PUTUS = SATU JALAN PENUH (3 lajur) ---------- */
function spawnObstacle() {
  const lane = [-1, 0, 1][Math.floor(Math.random() * 3)], roll = Math.random();
  let kind = 'pothole', cv = 'red';
  if (roll > 0.84) {
    const g = ++UP.gid;
    [-1, 0, 1].forEach(l => state.obstacles.push({ t: 0.02, lane: l, kind: 'gap', colorVariant: cv, grp: g }));
    return;
  } else if (roll > 0.70) kind = 'ramp';
  else if (roll > 0.46) { kind = 'truck'; cv = Math.random() < 0.5 ? 'yellow' : 'red'; }
  else if (roll > 0.22) { kind = 'car'; cv = Math.random() < 0.5 ? 'red' : 'yellow'; }
  state.obstacles.push({ t: 0.02, lane, kind, colorVariant: cv, v: Math.floor(Math.random() * 3) });
}

/* ---------- 5. JALAN PUTUS (seluruh lebar jalan + retakan) ---------- */
function u_drawGap(t, w, h) {
  const t0 = t - 0.05, t1 = t + 0.05;
  const p00 = projectRoad(t0, -1.5, w, h), p10 = projectRoad(t0, 1.5, w, h);
  const p01 = projectRoad(t1, -1.5, w, h), p11 = projectRoad(t1, 1.5, w, h);
  const sc = (p00.scale + p01.scale) / 2;
  // retakan menyebar di aspal sekitar lubang
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const k = (i + 0.5) / 14, far = i % 2 === 0;
    const ex = p00.x + (p10.x - p00.x) * k, ey = far ? p00.y : p01.y;
    const dir = far ? -1 : 1;
    ctx.lineWidth = Math.max(1, 1.8 * sc);
    ctx.beginPath(); ctx.moveTo(ex, ey);
    let cx = ex, cy = ey;
    for (let s = 0; s < 3; s++) {
      cx += Math.sin(i * 3.1 + s * 1.7) * 9 * sc;
      cy += dir * (7 + 6 * Math.abs(Math.sin(i + s))) * sc;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  // lubang (jurang) dengan tepi bergerigi
  ctx.beginPath(); ctx.moveTo(p00.x, p00.y);
  for (let i = 1; i <= 14; i++) { const k = i / 14; ctx.lineTo(p00.x + (p10.x - p00.x) * k, p00.y + (i % 2 ? 4 : -3) * sc); }
  for (let i = 14; i >= 0; i--) { const k = i / 14; ctx.lineTo(p01.x + (p11.x - p01.x) * k, p01.y + (i % 2 ? -4 : 3) * sc); }
  ctx.closePath();
  ctx.fillStyle = u_lg(0, p00.y, 0, p01.y, [[0, '#0b1220'], [0.5, '#000'], [1, '#03060c']]); ctx.fill();
  ctx.strokeStyle = 'rgba(226,232,240,0.55)'; ctx.lineWidth = Math.max(1.5, 2.2 * sc); ctx.stroke();
  // dinding jurang sisi jauh
  u_poly([[p00.x, p00.y + 2 * sc], [p10.x, p10.y + 2 * sc], [p10.x, p10.y + (p01.y - p00.y) * 0.4], [p00.x, p00.y + (p01.y - p00.y) * 0.4]],
    u_lg(0, p00.y, 0, p00.y + (p01.y - p00.y) * 0.4, [[0, 'rgba(100,116,139,0.85)'], [1, 'rgba(15,23,42,0)']]));
  // serpihan aspal
  ctx.fillStyle = '#64748b';
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.3) / 9, x = p01.x + (p11.x - p01.x) * k, y = p01.y - (3 + (i % 3) * 3) * sc;
    ctx.beginPath(); ctx.ellipse(x, y, (4 + (i % 2) * 3) * sc, 2.4 * sc, 0, 0, Math.PI * 2); ctx.fill();
  }
  // palang peringatan kuning-hitam + tulisan
  for (let i = 0; i < 10; i++) {
    const L0 = -1.5 + i * 0.3;
    u_quad(L0, L0 + 0.3, t0 - 0.03, t0 - 0.008, w, h, i % 2 ? '#111827' : '#facc15');
  }
  if (t < 0.8) {
    const pt = projectRoad(t0 - 0.1, 0, w, h);
    ctx.save(); ctx.font = '900 ' + Math.round(10 + 14 * pt.scale) + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText('⬆ SWIPE ATAS!', pt.x, pt.y);
    ctx.fillStyle = '#fde047'; ctx.fillText('⬆ SWIPE ATAS!', pt.x, pt.y);
    ctx.restore();
  }
}

/* ---------- 6. SCENERY dengan bayangan ---------- */
function drawSceneryProp(type, x, y, scale) {
  const night = state.timeOfDay === 'night';
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  u_shadow(8, 2, 26, 6, night ? 0.2 : 0.35);
  if (type === 'palm') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6, -30, 2, -62); ctx.stroke();
    ctx.fillStyle = '#16a34a';
    for (let k = 0; k < 6; k++) {
      ctx.save(); ctx.translate(2, -62); ctx.rotate(-Math.PI / 2 + (k - 2.5) * 0.6 + Math.PI / 2);
      ctx.beginPath(); ctx.ellipse(0, -16, 5, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  } else if (type === 'pole') {
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(-2, -62, 4, 62); ctx.fillRect(-14, -63, 14, 3);
    if (night) u_glow(-14, -60, 34, 'rgba(253,224,71,0.5)');
    ctx.fillStyle = night ? '#fef08a' : '#e2e8f0';
    ctx.beginPath(); ctx.ellipse(-14, -60, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'house') {
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-18, -28, 36, 28);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(8, -28, 10, 28);
    ctx.fillStyle = '#b91c1c'; u_poly([[-23, -28], [0, -44], [23, -28]], '#b91c1c');
    ctx.fillStyle = night ? '#fef08a' : '#1e293b'; ctx.fillRect(-12, -20, 8, 9); ctx.fillRect(-1, -18, 7, 18);
  } else {
    ctx.fillStyle = '#166534';
    [[-8, -8, 10], [5, -10, 12], [14, -6, 8]].forEach(b => { ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(2, -13, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* ---------- 7. RINTANGAN: lubang, mobil, truk, TANJAKAN selebar lajur ---------- */
function drawObstacle(obs, x, y, scale, laneW) {
  const u = (laneW || 90) / 100, night = state.timeOfDay === 'night';
  ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
  const tail = night ? '#ff3347' : '#e11d48';
  if (obs.kind === 'pothole') {
    u_shadow(0, 2, 50, 12, 0.25);
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const a = k / 12 * Math.PI * 2, r = 1 + 0.14 * Math.sin(k * 2.3 + 1) + 0.08 * Math.cos(k * 4.1);
      const px = Math.cos(a) * 34 * r, py = Math.sin(a) * 11 * r;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 36);
    g.addColorStop(0, '#04060a'); g.addColorStop(0.7, '#0f1520'); g.addColorStop(1, '#2a3342');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(203,213,225,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    if (state.weather === 'rain') { ctx.fillStyle = 'rgba(147,197,253,0.3)'; ctx.beginPath(); ctx.ellipse(-3, 1, 20, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (obs.kind === 'ramp') {
    // tanjakan oranye ala Hot Wheels, selebar satu lajur
    u_shadow(0, 4, 62, 12, 0.4);
    u_poly([[-50, 0], [50, 0], [50, 7], [-50, 7]], '#9a3412');
    u_poly([[-50, 0], [50, 0], [44, -36], [-44, -36]], u_lg(0, 0, 0, -36, [[0, '#ea580c'], [1, '#fdba74']]));
    ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-49, 1); ctx.lineTo(-43, -35); ctx.moveTo(49, 1); ctx.lineTo(43, -35); ctx.stroke();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6;
    [[-4, 14], [-14, 11], [-24, 8]].forEach(c => {
      ctx.beginPath(); ctx.moveTo(-c[1], c[0] + 8); ctx.lineTo(0, c[0] - 4); ctx.lineTo(c[1], c[0] + 8); ctx.stroke();
    });
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#111827' : '#f8fafc'; ctx.fillRect(-44 + i * 8.8, -40, 8.8, 5); }
    u_glow(0, -38, 50, 'rgba(251,146,60,0.35)');
  } else if (obs.kind === 'car') {
    const col = obs.v === 2 ? '#e2e8f0' : (obs.colorVariant === 'yellow' ? '#facc15' : '#dc2626');
    const dk = u_shade(col, -55), lt = u_shade(col, 30);
    u_shadow(0, 3, 56, 10, 0.5);
    u_rr(-29, -12, 9, 13, 3, '#08080a'); u_rr(20, -12, 9, 13, 3, '#08080a');
    u_rr(-31, -38, 62, 28, 8, u_lg(-31, 0, 31, 0, [[0, dk], [0.5, col], [1, dk]]));
    u_poly([[-24, -36], [-19, -58], [19, -58], [24, -36]], u_lg(0, -58, 0, -36, [[0, lt], [1, dk]]));
    u_poly([[-19, -38], [-15, -55], [15, -55], [19, -38]], u_lg(0, -55, 0, -38, [[0, '#334155'], [1, '#0f172a']]));
    u_poly([[-14, -40], [-7, -40], [-1, -54], [-8, -54]], 'rgba(255,255,255,0.15)');
    if (night) { u_glow(-23, -30, 20, 'rgba(255,40,60,0.55)'); u_glow(23, -30, 20, 'rgba(255,40,60,0.55)'); }
    u_rr(-30, -33, 14, 7, 2.5, tail); u_rr(16, -33, 14, 7, 2.5, tail);
    u_rr(-32, -14, 64, 9, 4, dk);
    u_rr(-9, -13, 18, 7, 1.5, '#f8fafc', '#111827', 1);
  } else {
    const col = obs.colorVariant === 'yellow' ? '#eab308' : '#dc2626', dk = u_shade(col, -60);
    u_shadow(0, 3, 62, 11, 0.5);
    [-36, -25, 17, 28].forEach(wx => u_rr(wx, -14, 9, 15, 3, '#08080a'));
    u_rr(-36, -18, 72, 9, 2, '#1f2937');
    u_rr(-35, -90, 70, 74, 4, u_lg(-35, 0, 35, 0, [[0, dk], [0.5, col], [1, dk]]));
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 14, -86); ctx.lineTo(k * 14, -22); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -86); ctx.lineTo(0, -22); ctx.stroke();
    u_rr(-38, -94, 76, 6, 2, dk);
    if (night) { u_glow(-28, -36, 22, 'rgba(255,40,60,0.55)'); u_glow(28, -36, 22, 'rgba(255,40,60,0.55)'); }
    u_rr(-34, -42, 11, 14, 3, tail); u_rr(23, -42, 11, 14, 3, tail);
    u_rr(-10, -40, 20, 9, 1.5, '#f8fafc', '#111827', 1);
    for (let k = 0; k < 8; k++) u_rr(-34 + k * 8.5, -24, 8.5, 6, 0, k % 2 ? '#f8fafc' : '#dc2626');
  }
  ctx.restore();
}

/* ---------- 8. ITEM: BOOST PAD selebar lajur (ala Forza) ---------- */
function drawPickupItem(kind, x, y, scale, laneW) {
  const u = (laneW || 90) / 100, now = performance.now();
  ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
  if (kind === 'accel') {
    u_glow(0, 0, 70, 'rgba(251,146,60,0.35)');
    u_poly([[-46, 12], [46, 12], [40, -14], [-40, -14]], u_lg(0, -14, 0, 12, [[0, '#1e293b'], [1, '#0f172a']]));
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(-46, 12); ctx.lineTo(-40, -14); ctx.moveTo(46, 12); ctx.lineTo(40, -14); ctx.stroke();
    ctx.shadowColor = '#fb923c'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const cy = 7 - k * 9, pw = 22 - k * 3;
      ctx.strokeStyle = 'rgba(251,146,60,' + (0.35 + 0.65 * ((Math.sin(now * 0.012 - k * 1.3) + 1) / 2)) + ')';
      ctx.beginPath(); ctx.moveTo(-pw, cy + 5); ctx.lineTo(0, cy - 4); ctx.lineTo(pw, cy + 5); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  } else {
    const col = kind === 'fuel' ? '#16a34a' : kind === 'wrench' ? '#0284c7' : kind === 'shield' ? '#0ea5e9' : kind === 'magnet' ? '#9333ea' : '#f97316';
    const ico = kind === 'fuel' ? '⛽' : kind === 'wrench' ? '🔧' : kind === 'shield' ? '🛡️' : kind === 'magnet' ? '🧲' : '⚡';
    const bob = Math.sin(now * 0.005 + x) * 4;
    u_shadow(0, 4, 22, 6, 0.4);
    u_glow(0, -22 + bob, 34, 'rgba(255,255,255,0.28)');
    ctx.translate(0, -22 + bob);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ico, 0, 1);
  }
  ctx.restore();
}

/* ---------- 9. SCENE UTAMA (langit, bukit, aspal, bayangan, cahaya) ---------- */
function drawScene() {
  const rect = canvas.getBoundingClientRect(), w = rect.width, h = rect.height;
  const { horizonY, bottomY, topHalfWidth, bottomHalfWidth } = getTrackMetrics(w, h);
  const tod = state.timeOfDay, rain = state.weather === 'rain', night = tod === 'night', cx = w / 2;
  UP.phase += ((state.scrollOffset - UP.lastOff) + 1) % 1; UP.lastOff = state.scrollOffset;
  const N = 10, ph = UP.phase % 1, base = Math.floor(UP.phase);
  const par = i => (((i - base) % 2) + 2) % 2;

  // jalan putus: tiga bagian satu grup harus hilang bersamaan
  const cnt = {};
  state.obstacles.forEach(o => { if (o.kind === 'gap') cnt[o.grp] = (cnt[o.grp] || 0) + 1; });
  state.obstacles = state.obstacles.filter(o => o.kind !== 'gap' || cnt[o.grp] >= 3);

  // langit
  const pal = night ? ['#020617', '#0f172a', '#1e293b'] : tod === 'sunset' ? ['#1e1b4b', '#c2410c', '#fdba74'] : rain ? ['#334155', '#64748b', '#94a3b8'] : ['#0369a1', '#38bdf8', '#e0f2fe'];
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, pal[0]); sky.addColorStop(0.6, pal[1]); sky.addColorStop(1, pal[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizonY + 2);
  if (night) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 22; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(i * 1.7 + performance.now() * 0.001)); ctx.fillRect((i * 97) % w, (i * 53) % (horizonY * 0.8), 1.6, 1.6); }
    ctx.globalAlpha = 1;
  }
  const sx = night ? w * 0.22 : w * 0.78, sy = horizonY * 0.42;
  ctx.save(); ctx.globalAlpha = rain ? 0.3 : 1;
  u_glow(sx, sy, 70, night ? 'rgba(226,232,240,0.3)' : 'rgba(253,224,71,0.5)');
  ctx.fillStyle = night ? '#f1f5f9' : tod === 'sunset' ? '#fed7aa' : '#fef08a';
  ctx.beginPath(); ctx.arc(sx, sy, night ? 12 : 18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = rain ? 'rgba(71,85,105,0.85)' : night ? 'rgba(100,116,139,0.45)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < (rain ? 6 : 3); i++) {
    const ccx = ((i * 173 + state.distance * 0.4) % (w + 160)) - 80, ccy = horizonY * (0.16 + ((i * 0.37) % 0.5)), sz = 20 + (i * 13) % 16;
    ctx.beginPath();
    ctx.moveTo(ccx + sz, ccy); ctx.arc(ccx, ccy, sz, 0, Math.PI * 2);
    ctx.moveTo(ccx + sz * 1.7, ccy + 4); ctx.arc(ccx + sz * 0.9, ccy + 4, sz * 0.8, 0, Math.PI * 2);
    ctx.moveTo(ccx - sz * 0.2, ccy + 6); ctx.arc(ccx - sz * 0.9, ccy + 6, sz * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // bukit dua lapis + pepohonan
  const hc = night ? '#052e16' : tod === 'sunset' ? '#14532d' : rain ? '#166534' : '#15803d';
  const hill = (amp, off, fr, yb) => {
    ctx.beginPath(); ctx.moveTo(0, horizonY + 2);
    for (let x = 0; x <= w; x += 10) ctx.lineTo(x, yb - amp * (0.55 + 0.45 * Math.sin(x * fr + off)));
    ctx.lineTo(w, horizonY + 2); ctx.closePath();
  };
  ctx.globalAlpha = 0.55; ctx.fillStyle = u_shade(hc, 30); hill(40, 1.3, 0.011, horizonY - 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = hc; hill(24, 0.2, 0.017, horizonY); ctx.fill();
  ctx.fillStyle = u_shade(hc, -22);
  for (let x = -10; x < w + 20; x += 17) { ctx.beginPath(); ctx.arc(x, horizonY - 1, 7 + (((x * 7) % 5) + 5) % 5, Math.PI, 0); ctx.fill(); }

  // rumput + pita bergerak
  const gt = night ? '#0b2818' : tod === 'sunset' ? '#1e3a28' : rain ? '#15803d' : '#22c55e', gb = night ? '#04130c' : tod === 'sunset' ? '#0f2318' : '#14532d';
  const gg = ctx.createLinearGradient(0, horizonY, 0, h); gg.addColorStop(0, gt); gg.addColorStop(1, gb);
  ctx.fillStyle = gg; ctx.fillRect(0, horizonY, w, h - horizonY);
  for (let i = 0; i < N; i++) {
    if (par(i)) continue;
    const a = projectRoad((i + ph) / N, 0, w, h), b = projectRoad((i + 1 + ph) / N, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.11)'; ctx.fillRect(0, a.y, w, b.y - a.y);
  }

  // aspal
  const road = ctx.createLinearGradient(0, horizonY, 0, bottomY);
  road.addColorStop(0, night ? '#1e293b' : tod === 'sunset' ? '#3f3f46' : '#475569');
  road.addColorStop(1, night ? '#0f172a' : tod === 'sunset' ? '#27272a' : '#334155');
  const roadPath = () => { ctx.beginPath(); ctx.moveTo(cx - topHalfWidth, horizonY); ctx.lineTo(cx + topHalfWidth, horizonY); ctx.lineTo(cx + bottomHalfWidth, bottomY); ctx.lineTo(cx - bottomHalfWidth, bottomY); ctx.closePath(); };
  ctx.fillStyle = road; roadPath(); ctx.fill();
  for (let i = 0; i < N; i++) { if (!par(i)) continue; u_quad(-1.5, 1.5, (i + ph) / N, (i + 1 + ph) / N, w, h, 'rgba(255,255,255,0.035)'); }
  [-1, 0, 1].forEach(L => [-0.16, 0.16].forEach(s => u_quad(L + s - 0.05, L + s + 0.05, 0.02, 1.1, w, h, 'rgba(0,0,0,0.14)')));
  if (state.mode === 'playing' || state.mode === 'ready') u_quad(state.laneVisual - 0.5, state.laneVisual + 0.5, 0.02, 1.1, w, h, 'rgba(255,255,255,0.05)');
  if (rain) {
    const wet = ctx.createLinearGradient(0, horizonY, 0, bottomY);
    wet.addColorStop(0, 'rgba(200,225,255,0.22)'); wet.addColorStop(1, 'rgba(200,225,255,0)');
    ctx.fillStyle = wet; roadPath(); ctx.fill();
  }
  // kerb merah-putih + garis tepi + marka putus-putus pemisah lajur
  for (let i = 0; i < N; i++) {
    const c = par(i) ? '#f8fafc' : '#dc2626';
    u_quad(1.5, 1.64, (i + ph) / N, (i + 1 + ph) / N, w, h, c);
    u_quad(-1.64, -1.5, (i + ph) / N, (i + 1 + ph) / N, w, h, c);
  }
  [-1.5, 1.5].forEach(L => u_quad(L - 0.03, L + 0.03, 0, 1.1, w, h, 'rgba(255,255,255,0.95)'));
  [-0.5, 0.5].forEach(L => { for (let s = 0; s < N; s++) u_quad(L - 0.022, L + 0.022, (s + ph) / N, (s + 0.5 + ph) / N, w, h, 'rgba(255,255,255,0.96)'); });

  // gelap malam / senja (sebelum objek, agar lampu & lampu belakang tetap terang)
  if (night) { ctx.fillStyle = 'rgba(2,6,23,0.4)'; ctx.fillRect(0, horizonY, w, h - horizonY); }
  else if (tod === 'sunset') { ctx.fillStyle = 'rgba(120,40,0,0.12)'; ctx.fillRect(0, horizonY, w, h - horizonY); }

  state.obstacles.forEach(o => { if (o.kind === 'gap' && o.lane === 0) u_drawGap(o.t, w, h); });

  // objek, item & scenery diurutkan dari jauh ke dekat
  const R = [];
  state.scenery.forEach(sc => { const pt = projectRoad(sc.t, sc.side < 0 ? -1.85 : 1.85, w, h); R.push({ t: sc.t, d: () => drawSceneryProp(sc.type, pt.x, pt.y, pt.scale) }); });
  state.obstacles.forEach(o => { if (o.kind === 'gap') return; const pt = projectRoad(o.t, o.lane, w, h); R.push({ t: o.t, d: () => drawObstacle(o, pt.x, pt.y, pt.scale, pt.halfWidth / 1.5) }); });
  state.items.forEach(it => { const pt = projectRoad(it.t, it.lane, w, h); R.push({ t: it.t, d: () => drawPickupItem(it.kind, pt.x, pt.y, pt.scale, pt.halfWidth / 1.5) }); });
  R.sort((a, b) => a.t - b.t); R.forEach(r => r.d());

  // motor pemain + bayangan
  const bike = getSelectedBike(), pp = projectRoad(0.84, state.laneVisual, w, h);
  const swayX = Math.sin(state.wobblePhase) * (rain ? 2.5 : 1.2);
  if (night || rain) {
    const far = projectRoad(0.4, state.laneVisual, w, h);
    const cg = ctx.createLinearGradient(0, far.y, 0, pp.y - 30);
    cg.addColorStop(0, 'rgba(255,248,200,0)'); cg.addColorStop(1, 'rgba(255,248,200,0.3)');
    u_poly([[pp.x - 12, pp.y - 30], [pp.x + 12, pp.y - 30], [far.x + far.halfWidth * 0.2, far.y], [far.x - far.halfWidth * 0.2, far.y]], cg);
  }
  u_shadow(pp.x + swayX + 6, pp.y + 4, 34 * pp.scale, 9 * pp.scale, state.flyHeightVisual > 4 ? 0.22 : 0.5);
  drawRearBike(ctx, bike, pp.x + swayX, pp.y, pp.scale * 1.18, true, state.flyHeightVisual, state.mode === 'smoke_fail' ? -0.16 : 0);

  state.smokeParticles.forEach(sm => {
    ctx.save(); ctx.fillStyle = 'rgba(203,213,225,' + Math.max(0, Math.min(0.75, (sm.life / sm.maxLife) * 0.8)) + ')';
    ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  if (state.mode === 'rescuing') {
    const pr = 1 - state.rescueAnimTimer / state.rescueAnimDuration;
    const cl = state.laneVisual + (state.laneVisual <= 0.5 ? (pr < 0.65 ? 0.34 : 0.24) : -(pr < 0.65 ? 0.34 : 0.24));
    const cp = projectRoad(Math.min(0.84, 0.16 + pr * 0.78), cl, w, h);
    u_shadow(cp.x + 5, cp.y + 4, 30 * cp.scale, 8 * cp.scale, 0.45);
    drawHondaCareMechanic(ctx, cp.x, cp.y, cp.scale * 1.15, pr);
  }
  state.popups.forEach(p => {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(9,13,22,0.92)'; ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y); ctx.restore();
  });
  if (state.mode === 'playing' && (state.powerups.accel > 0 || state.powerups.nitro > 0 || state.speed > 360)) {
    ctx.strokeStyle = state.powerups.accel > 0 ? 'rgba(251,146,60,0.4)' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const lx = i % 2 === 0 ? 8 + i * 5 : w - 8 - i * 5, ly = ((state.scrollOffset * 500 + i * 110) % (h - horizonY)) + horizonY;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 30); ctx.stroke();
    }
  }
  if (rain) {
    ctx.strokeStyle = 'rgba(186,230,253,0.45)'; ctx.lineWidth = 1.2;
    state.rainDrops.forEach(d => {
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.len); ctx.stroke();
      if (state.mode === 'playing' || state.mode === 'ready' || state.mode === 'rescuing') {
        d.y += d.speed / 60; d.x -= 45 / 60;
        if (d.y > h) { d.y = -15; d.x = Math.random() * (w + 40); }
      }
    });
  }
  // vignette biar terasa sinematik
  const vg = ctx.createRadialGradient(cx, h * 0.55, h * 0.3, cx, h * 0.55, h * 0.9);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}
/* =====================================================================
   UPGRADE SWIPE HONDA-MU TAHAP 2
   TEMPEL SELURUH ISI FILE INI tepat di BAWAH blok upgrade-swipe.js
   (masih sebelum </script> yang paling akhir). Jangan hapus blok pertama.
   ===================================================================== */

/* ---------- A. LOMPAT ALA SUBWAY SURFERS (singkat, jatuh cepat) ---------- */
UP.dur = 0.5; UP.jh = 46;
triggerFly = function () {
  if (state.mode !== 'playing' || state.flyTimer > 0 || state.flyCooldown > 0) return;
  UP.dur = 0.5; UP.jh = 46;
  state.flyTimer = 0.5; state.flyCooldown = 0.1; state.score += 20;
  SFX.playFly(); addPopupText('⬆ LONCAT! (+20)', '#34d399', state.laneVisual); syncHud();
};
triggerRampLaunch = function () {
  if (state.mode !== 'playing') return;
  UP.dur = 0.72; UP.jh = 84;
  state.flyTimer = 0.72; state.score += 30;
  SFX.playFly(); addPopupText('📐 TANJAKAN! (+30)', '#facc15', state.laneVisual); syncHud();
};
// swipe BAWAH saat di udara = langsung turun (seperti Subway Surfers)
canvas.addEventListener('pointermove', e => {
  if (state.mode === 'playing' && pointerStartX !== null && state.flyTimer > 0 && e.clientY - pointerStartY > 26) state.flyTimer = 0.04;
});
window.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && state.mode === 'playing' && state.flyTimer > 0) state.flyTimer = 0.04; });

/* ---------- B. PEJALAN KAKI YANG MENYEBERANG LAJUR ---------- */
const PD = { list: [], timer: 3 };
function pdUpdate(dt) {
  if (state.mode === 'ready' || state.mode === 'menu') { PD.list.length = 0; PD.timer = 3; return; }
  if (state.mode !== 'playing') return;
  PD.timer -= dt;
  if (PD.timer <= 0) {
    PD.timer = 2.2 + Math.random() * 2.6;
    const dir = Math.random() < 0.5 ? 1 : -1;
    PD.list.push({ t: 0.05, x: -1.85 * dir, dir, spd: 1.0 + Math.random() * 0.7, v: Math.floor(Math.random() * 4), ph: Math.random() * 6, hit: false });
  }
  const rs = state.speed * dt / 420 * 0.72;
  for (let i = PD.list.length - 1; i >= 0; i--) {
    const p = PD.list[i];
    p.t += rs; p.x += p.dir * p.spd * dt; p.ph += dt * 9;
    if (!p.hit && Math.abs(p.t - 0.84) < 0.05 && Math.abs(p.x - state.laneVisual) < 0.38 && state.flyTimer <= 0) {
      p.hit = true;
      if (state.powerups.shield > 0) { state.powerups.shield = 0; state.score += 40; addPopupText('🛡️ SHIELD TERPAKAI (+40)', '#38bdf8', state.laneVisual); }
      else {
        const dmg = 14;
        state.health = Math.max(0, state.health - dmg);
        SFX.playCrash(false); triggerScreenShake(0.22, 7);
        addPopupText('🚶 Awas Pejalan! -' + Math.round(dmg / state.maxHealth * 100) + '%', '#f87171', state.laneVisual);
        if (state.health <= 0) { syncHud(); enterSmokeFailureState('💥 Health Motor Habis!'); return; }
      }
    }
    if (p.t > 1.12 || (Math.abs(p.x) > 1.95 && Math.sign(p.x) === p.dir)) PD.list.splice(i, 1);
  }
}
function pdDraw(p, w, h) {
  const pt = projectRoad(p.t, p.x, w, h), u = pt.halfWidth / 150 * 0.75;
  const shirt = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b'][p.v], pant = ['#1e293b', '#475569', '#1e3a8a', '#3f3f46'][p.v];
  const sw = Math.sin(p.ph) * 0.7;
  ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(u * p.dir, u); ctx.lineCap = 'round';
  u_shadow(2, 2, 20, 5, 0.45);
  ctx.strokeStyle = pant; ctx.lineWidth = 7;
  [-1, 1].forEach(s => { ctx.save(); ctx.translate(0, -24); ctx.rotate(s * sw); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 24); ctx.stroke(); ctx.fillStyle = '#111'; ctx.fillRect(-3, 22, 10, 4); ctx.restore(); });
  u_rr(-9, -52, 18, 30, 6, shirt);
  ctx.strokeStyle = u_shade(shirt, -25); ctx.lineWidth = 5;
  [-1, 1].forEach(s => { ctx.save(); ctx.translate(0, -48); ctx.rotate(-s * sw); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 18); ctx.stroke(); ctx.restore(); });
  ctx.fillStyle = '#c68a5a'; ctx.beginPath(); ctx.arc(0, -60, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(1, -62, 7.5, Math.PI, 0); ctx.fill();
  ctx.restore();
}
const _updOld = updateGame;
updateGame = function (dt) {
  _updOld(dt);
  if (state.flyTimer > 0) { const p = 1 - state.flyTimer / UP.dur; state.flyHeightVisual = UP.jh * 4 * p * (1 - p); }
  else state.flyHeightVisual = 0;
  pdUpdate(dt);
};
const _sceneOld = drawScene;
drawScene = function () {
  _sceneOld();
  const r = canvas.getBoundingClientRect();
  PD.list.slice().sort((a, b) => a.t - b.t).forEach(p => pdDraw(p, r.width, r.height));
};

/* ---------- C. POHON KARET & SAWIT DI KIRI-KANAN JALAN ---------- */
SCENERY_TYPES.length = 0;
SCENERY_TYPES.push('rubber', 'sawit', 'rubber', 'sawit', 'sawit', 'rubber', 'bush', 'pole', 'house');
spawnScenery = function (initialT) {
  if (state.scenery.length >= 26) return;
  state.scenery.push({ t: initialT || 0, side: Math.random() < 0.5 ? -1 : 1, type: SCENERY_TYPES[Math.floor(Math.random() * SCENERY_TYPES.length)] });
};
function upTree(type, x, y, scale) {
  const dir = x < canvas.clientWidth / 2 ? -1 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  [[0, 1], [62, 0.85], [124, 0.7]].forEach((c, idx) => {
    ctx.save(); ctx.translate(c[0] * dir, 0); ctx.scale(c[1], c[1]);
    u_shadow(10, 2, 28, 6, 0.35);
    if (type === 'rubber') {
      const hh = [96, 108, 88][idx];
      ctx.fillStyle = u_lg(-4, 0, 4, 0, [[0, '#6b5b4b'], [0.5, '#a8978a'], [1, '#5a4a3c']]);
      ctx.fillRect(-4, -hh, 8, hh);
      ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(-4, -30); ctx.lineTo(4, -22); ctx.moveTo(-4, -38); ctx.lineTo(4, -30); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(3, -22, 5, 5);
      [[0, -hh - 6, 24], [-16, -hh + 4, 16], [17, -hh + 2, 17], [-6, -hh - 22, 15], [10, -hh - 16, 14]].forEach((b, i) => {
        ctx.fillStyle = i % 2 ? '#65a30d' : '#4d7c0f'; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(190,242,100,0.25)'; ctx.beginPath(); ctx.arc(-4, -hh - 12, 11, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = u_lg(-6, 0, 6, 0, [[0, '#4a3624'], [0.5, '#7c5a38'], [1, '#4a3624']]);
      ctx.fillRect(-6, -56, 12, 56);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(-6, -4 - k * 7); ctx.lineTo(6, -9 - k * 7); ctx.stroke(); }
      ctx.save(); ctx.translate(0, -56); ctx.lineCap = 'round';
      for (let k = 0; k < 11; k++) {
        const a = (k - 5) * 0.3, dx = Math.sin(a) * 44, ty = -Math.cos(a) * 30;
        ctx.strokeStyle = '#166534'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx * 0.45, ty * 1.6, dx, ty + 12); ctx.stroke();
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 2]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx * 0.45, ty * 1.6, dx, ty + 12); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.ellipse(0, 7, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
  ctx.restore();
}
const _propOld = drawSceneryProp;
drawSceneryProp = function (type, x, y, scale) {
  if (type === 'rubber' || type === 'sawit') upTree(type, x, y, scale); else _propOld(type, x, y, scale);
};

/* ---------- D. OBSTACLE BARU: kerucut, barikade, angkot ---------- */
spawnObstacle = function () {
  const lane = [-1, 0, 1][Math.floor(Math.random() * 3)], r = Math.random();
  const add = (kind, sub, cv) => state.obstacles.push({ t: 0.02, lane, kind, sub, colorVariant: cv || 'red', v: Math.floor(Math.random() * 3) });
  if (r > 0.86) { const g = ++UP.gid; [-1, 0, 1].forEach(l => state.obstacles.push({ t: 0.02, lane: l, kind: 'gap', colorVariant: 'red', grp: g })); }
  else if (r > 0.76) add('ramp');
  else if (r > 0.62) add('truck', null, Math.random() < 0.5 ? 'yellow' : 'red');
  else if (r > 0.50) add('car', 'angkot');
  else if (r > 0.40) add('truck', 'barrier');
  else if (r > 0.28) add('pothole', 'cone');
  else if (r > 0.14) add('car', null, Math.random() < 0.5 ? 'red' : 'yellow');
  else add('pothole');
};
const _obsOld = drawObstacle;
drawObstacle = function (obs, x, y, scale, laneW) {
  if (!obs.sub) return _obsOld(obs, x, y, scale, laneW);
  const u = (laneW || 90) / 100, night = state.timeOfDay === 'night', now = performance.now();
  const tail = night ? '#ff3347' : '#e11d48';
  ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
  if (obs.sub === 'cone') {
    [-28, 0, 28].forEach(cx => {
      u_shadow(cx + 4, 2, 16, 4, 0.4);
      u_rr(cx - 10, -4, 20, 6, 2, '#1f2937');
      u_poly([[cx - 8, -4], [cx + 8, -4], [cx + 2, -34], [cx - 2, -34]], '#f97316');
      u_poly([[cx - 5.5, -16], [cx + 5.5, -16], [cx + 4, -23], [cx - 4, -23]], '#f8fafc');
    });
  } else if (obs.sub === 'barrier') {
    u_shadow(0, 3, 56, 9, 0.45);
    [-38, 38].forEach(lx => u_rr(lx - 3, -26, 6, 28, 2, '#475569'));
    u_rr(-46, -34, 92, 13, 2, '#f8fafc', '#111827', 1.5);
    for (let k = 0; k < 7; k++) u_poly([[-46 + k * 13.2, -21], [-40 + k * 13.2, -21], [-33 + k * 13.2, -34], [-39 + k * 13.2, -34]], '#dc2626');
    u_rr(-46, -20, 92, 11, 2, '#f8fafc', '#111827', 1.5);
    for (let k = 0; k < 7; k++) u_poly([[-46 + k * 13.2, -9], [-40 + k * 13.2, -9], [-33 + k * 13.2, -20], [-39 + k * 13.2, -20]], '#dc2626');
    if (Math.floor(now / 250) % 2) { u_glow(0, -42, 26, 'rgba(251,191,36,0.7)'); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(0, -40, 6, 0, Math.PI * 2); ctx.fill(); }
  } else {
    const col = ['#16a34a', '#2563eb', '#f59e0b'][obs.v], dk = u_shade(col, -55);
    u_shadow(0, 3, 58, 10, 0.5);
    u_rr(-30, -12, 10, 14, 3, '#08080a'); u_rr(20, -12, 10, 14, 3, '#08080a');
    u_rr(-33, -62, 66, 50, 7, u_lg(-33, 0, 33, 0, [[0, dk], [0.5, col], [1, dk]]));
    u_rr(-27, -58, 54, 24, 4, u_lg(0, -58, 0, -34, [[0, '#334155'], [1, '#0f172a']]));
    u_poly([[-18, -36], [-9, -36], [-1, -56], [-10, -56]], 'rgba(255,255,255,0.15)');
    u_rr(-33, -36, 66, 4, 0, '#f8fafc');
    u_rr(-14, -70, 28, 9, 2, '#facc15', '#111827', 1);
    if (night) { u_glow(-26, -30, 20, 'rgba(255,40,60,0.55)'); u_glow(26, -30, 20, 'rgba(255,40,60,0.55)'); }
    u_rr(-31, -31, 11, 8, 2.5, tail); u_rr(20, -31, 11, 8, 2.5, tail);
    u_rr(-9, -20, 18, 8, 1.5, '#f8fafc', '#111827', 1);
    u_rr(-34, -13, 68, 6, 3, dk);
  }
  ctx.restore();
};

/* ---------- E. MOTOR REALISTIS TIAP MODEL (tampak belakang) ---------- */
const UPB = {
  'beat-street': { tw: 15, th: 38, shape: 'round', bw: 19, bt: -68, bb: -40, lamp: 'strip', grab: 'chrome', side: 1, hip: -64, sh: 34, bar: 21, by: -80, ht: 'half' },
  'revo-x':      { tw: 13, th: 40, shape: 'slim', bw: 12, bt: -62, bb: -42, lamp: 'round', grab: 'chrome', shocks: 1, ex: 1, hip: -58, sh: 32, bar: 19, by: -74, ht: 'half' },
  'vario-160':   { tw: 17, th: 38, shape: 'taper', bw: 21, bt: -70, bb: -40, lamp: 'split', grab: 'chrome', side: 1, hip: -66, sh: 35, bar: 22, by: -82, ht: 'full' },
  'scoopy':      { tw: 16, th: 38, shape: 'round', bw: 21, bt: -66, bb: -38, lamp: 'round', grab: 'chrome', retro: 1, side: 1, hip: -64, sh: 34, bar: 22, by: -80, ht: 'half' },
  'stylo-160':   { tw: 17, th: 38, shape: 'round', bw: 22, bt: -68, bb: -38, lamp: 'bar', grab: 'chrome', retro: 1, side: 1, hip: -66, sh: 35, bar: 23, by: -82, ht: 'half' },
  'pcx-160':     { tw: 18, th: 38, shape: 'round', bw: 25, bt: -72, bb: -38, lamp: 'bar', grab: 'arc', side: 1, hip: -68, sh: 36, bar: 24, by: -84, ht: 'half' },
  'adv-160':     { tw: 19, th: 42, knob: 1, shape: 'round', bw: 23, bt: -84, bb: -48, lamp: 'bar', grab: 'rack', signal: 1, side: 1, hip: -84, sh: 38, bar: 27, by: -100, ht: 'adv', guard: 1, leg: 44 },
  'cbr-150r':    { tw: 20, th: 38, shape: 'taper', bw: 16, bt: -64, bb: -34, lamp: 'sharp', sw: 1, ex: 1, tuck: 1, hip: -58, sh: 36, bar: 23, by: -76, ht: 'full' },
  'crf150l':     { tw: 17, th: 44, knob: 1, shape: 'slim', bw: 11, bt: -82, bb: -50, lamp: 'small', sw: 1, ex: 2, shocks: 1, hip: -78, sh: 34, bar: 30, by: -106, ht: 'moto', guard: 1, leg: 50 }
};
function upLamp(x, y, w, h, night, col) {
  if (night) u_glow(x + w / 2, y + h / 2, Math.max(w, 14) * 1.3, 'rgba(255,40,60,0.55)');
  u_rr(x, y, w, h, Math.min(h / 2, 3), col);
  u_rr(x + 1, y + 1, w - 2, Math.max(1, h * 0.3), 1, 'rgba(255,255,255,0.35)');
}
function upRider(k, bike) {
  const hip = k.hip, shY = hip - (k.tuck ? 30 : 36), sw = k.sh / 2, hw = 14, ll = k.leg || 36;
  const suit = bike.jacketColor, a = bike.accentColor, hc = bike.helmetColor;
  const pants = bike.id === 'crf150l' ? '#1e3a8a' : '#1e293b';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0b0b0d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-k.bar, k.by); ctx.lineTo(k.bar, k.by); ctx.stroke();
  [-1, 1].forEach(s => {
    if (k.tuck) u_rr(s * (hw + 4) - 6, hip - 6, 12, 22, 6, pants);
    else { u_rr(s * (hw + 5) - 6, hip - 6, 12, ll, 6, pants); u_rr(s * (hw + 5) - 7, hip + ll - 9, 14, 7, 3, '#0b0b0d'); }
  });
  ctx.fillStyle = u_lg(-sw, 0, sw, 0, [[0, u_shade(suit, -30)], [0.5, suit], [1, u_shade(suit, -30)]]);
  ctx.beginPath(); ctx.moveTo(-sw, shY + 7); ctx.quadraticCurveTo(-sw, shY - 1, -sw + 9, shY - 1); ctx.lineTo(sw - 9, shY - 1);
  ctx.quadraticCurveTo(sw, shY - 1, sw, shY + 7); ctx.lineTo(hw, hip); ctx.lineTo(-hw, hip); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = a; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, shY + 3); ctx.lineTo(0, hip - 2); ctx.stroke();
  u_rr(-sw + 2, shY + 10, sw * 2 - 4, 3, 1.5, a);
  [-1, 1].forEach(s => {
    ctx.strokeStyle = u_shade(suit, -12); ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(s * (sw - 3), shY + 8); ctx.lineTo(s * (k.bar - 2), k.by + 1); ctx.stroke();
    ctx.fillStyle = '#0b0b0d'; ctx.beginPath(); ctx.arc(s * k.bar, k.by, 5.5, 0, Math.PI * 2); ctx.fill();
    if (k.guard) u_rr(s * k.bar - 4, k.by - 14, 8, 24, 3, '#111827');
    if (!k.guard) {
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s * (k.bar - 1), k.by - 4); ctx.lineTo(s * (k.bar + 4), k.by - 18); ctx.stroke();
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(s * (k.bar + 4), k.by - 21, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(148,163,184,0.5)'; ctx.beginPath(); ctx.ellipse(s * (k.bar + 4), k.by - 21, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
  const hy = shY - 13;
  u_rr(-5, shY - 6, 10, 9, 3, '#b9855a');
  ctx.fillStyle = u_lg(-14, 0, 14, 0, [[0, u_shade(hc, -40)], [0.45, hc], [1, u_shade(hc, -40)]]);
  ctx.beginPath();
  if (k.ht === 'half') ctx.arc(0, hy, 13, 0, Math.PI * 2); else ctx.ellipse(0, hy, 13.5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (k.ht === 'full') { u_rr(-7, hy + 8, 14, 7, 3, u_shade(hc, -55)); u_rr(-2, hy - 13, 4, 20, 2, a); }
  else if (k.ht === 'adv') { u_rr(-15, hy - 14, 30, 5, 2.5, u_shade(hc, -50)); u_rr(-9, hy + 7, 18, 6, 3, u_shade(hc, -50)); u_rr(-2, hy - 8, 4, 16, 2, a); }
  else if (k.ht === 'moto') { u_rr(-14, hy - 1, 28, 7, 3, '#111827'); u_rr(-2, hy - 14, 4, 12, 2, a); u_rr(-8, hy + 7, 16, 6, 3, u_shade(hc, -55)); }
  else u_rr(-2, hy - 12, 4, 16, 2, a);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-3, hy - 3, 9, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
}
function upBike(bike, cx, cy, sc, lift, tilt) {
  const k = UPB[bike.id] || UPB['vario-160'], C = bike.bodyColor, A = bike.accentColor;
  const night = state.timeOfDay === 'night' || state.weather === 'rain';
  const dk = u_shade(C, -55), tail = night ? '#ff3347' : '#dc2626', bw = k.bw, bt = k.bt, bb = k.bb;
  const spin = (state.distance * 2) % 40;
  ctx.save(); ctx.translate(cx, cy - lift); ctx.rotate((state.lane - state.laneVisual) * 0.2 + tilt); ctx.scale(sc * 0.95, sc * 0.95);
  ctx.lineCap = 'round';
  if (k.sw) { u_rr(-k.tw / 2 - 7, -34, 5, 32, 2.5, '#cbd5e1'); u_rr(k.tw / 2 + 2, -34, 5, 32, 2.5, '#cbd5e1'); }
  u_rr(-k.tw / 2, -k.th, k.tw, k.th, k.tw * 0.4, u_lg(-k.tw / 2, 0, k.tw / 2, 0, [[0, '#050507'], [0.5, '#2a2a31'], [1, '#050507']]));
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    const ty = -k.th + 4 + ((i * k.th / 6 + spin) % (k.th - 6));
    ctx.beginPath(); ctx.moveTo(-k.tw / 2 + 2, ty); ctx.lineTo(k.tw / 2 - 2, ty); ctx.stroke();
    if (k.knob) { u_rr(-k.tw / 2 - 2.5, ty, 4, 5, 1.5, '#15151a'); u_rr(k.tw / 2 - 1.5, ty, 4, 5, 1.5, '#15151a'); }
  }
  if (k.shocks) [-1, 1].forEach(s => {
    ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s * (bw + 5), bt + 14); ctx.lineTo(s * (bw + 2), -22); ctx.stroke();
    ctx.strokeStyle = A; ctx.lineWidth = 5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(s * (bw + 4.5), bt + 18); ctx.lineTo(s * (bw + 2.5), -28); ctx.stroke(); ctx.setLineDash([]);
  });
  u_rr(-k.tw / 2 - 1, -k.th - 6, k.tw + 2, 14, 6, dk);
  if (k.side) { u_rr(-bw - 6, bt + 14, 8, bb - bt - 6, 4, dk); u_rr(bw - 2, bt + 14, 8, bb - bt - 6, 4, dk); }
  const g = u_lg(-bw, 0, bw, 0, [[0, dk], [0.5, C], [1, dk]]);
  if (k.shape === 'round') u_rr(-bw, bt, bw * 2, bb - bt, 12, g);
  else if (k.shape === 'taper') u_poly([[-bw, bt], [bw, bt], [bw * 0.55, bb], [-bw * 0.55, bb]], g);
  else u_poly([[-bw, bt], [bw, bt], [bw * 0.8, bb], [-bw * 0.8, bb]], g);
  if (k.tuck) u_rr(-4, bt + 2, 8, bb - bt - 6, 3, A); else u_rr(-bw + 2, bb - 11, bw * 2 - 4, 3, 1.5, A);
  if (k.retro) { ctx.strokeStyle = A; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, bb - 4, bw - 5, Math.PI, 0); ctx.stroke(); }
  const L = k.lamp;
  if (L === 'strip') upLamp(-bw + 6, bt + 16, bw * 2 - 12, 5, night, tail);
  else if (L === 'split') { upLamp(-bw + 2, bt + 4, 4, 14, night, tail); upLamp(bw - 6, bt + 4, 4, 14, night, tail); upLamp(-bw + 6, bt + 18, bw * 2 - 12, 4, night, tail); }
  else if (L === 'round') { if (night) u_glow(0, bt + 18, 18, 'rgba(255,40,60,0.55)'); ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.arc(0, bt + 18, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tail; ctx.beginPath(); ctx.arc(0, bt + 18, 5.5, 0, Math.PI * 2); ctx.fill(); }
  else if (L === 'bar') { u_rr(-bw + 3, bt + 16, bw * 2 - 6, 2, 1, '#e5e7eb'); upLamp(-bw + 5, bt + 20, bw * 2 - 10, 5, night, tail); }
  else if (L === 'sharp') upLamp(-bw * 0.6, bt + 18, bw * 1.2, 3.5, night, tail);
  else upLamp(-6, bt + 22, 12, 4, night, tail);
  if (k.signal || k.retro) { ctx.fillStyle = '#f59e0b'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * (bw + 3), bt + 20, 3.2, 0, Math.PI * 2); ctx.fill(); }); }
  u_rr(-8, bb + 3, 16, 9, 1.5, '#f8fafc', '#111827', 1); ctx.fillStyle = '#111827'; ctx.fillRect(-5, bb + 6.5, 10, 2);
  if (k.grab === 'chrome') u_rr(-bw + 2, bt - 4, bw * 2 - 4, 3, 1.5, '#e5e7eb');
  else if (k.grab === 'arc') { ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-bw + 4, bt); ctx.lineTo(-bw + 4, bt - 8); ctx.lineTo(bw - 4, bt - 8); ctx.lineTo(bw - 4, bt); ctx.stroke(); }
  else if (k.grab === 'rack') { u_rr(-bw - 2, bt - 5, bw * 2 + 4, 5, 2, '#111827'); ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; [-14, 0, 14].forEach(px => { ctx.beginPath(); ctx.moveTo(px, bt - 5); ctx.lineTo(px, bt + 3); ctx.stroke(); }); }
  if (k.ex === 1) { u_rr(15, -30, 12, 9, 4, '#94a3b8'); u_rr(24, -29, 4, 7, 2, '#1f2937'); }
  if (k.ex === 2) { u_rr(14, -60, 10, 36, 4, '#9ca3af'); u_rr(14, -52, 10, 3, 1, '#1f2937'); u_rr(14, -42, 10, 3, 1, '#1f2937'); }
  upRider(k, bike);
  if (state.powerups.accel > 0) { ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -56, 62, 0, Math.PI * 2); ctx.stroke(); }
  if (state.powerups.nitro > 0) { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(18, -22); ctx.lineTo(22, 6 + Math.random() * 12); ctx.lineTo(26, -22); ctx.closePath(); ctx.fill(); }
  if (state.powerups.shield > 0) { ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.strokeStyle = 'rgba(56,189,248,0.9)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -56, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
const _bikeOld = drawRearBike;
drawRearBike = function (c, bike, cx, cy, scale, isPlayer, flyLift, brokenTilt) {
  if (c === ctx && isPlayer) upBike(bike, cx, cy, scale, flyLift || 0, brokenTilt || 0);
  else _bikeOld(c, bike, cx, cy, scale, isPlayer, flyLift, brokenTilt);
};
/* =====================================================================
   UPGRADE SWIPE HONDA-MU TAHAP 3 (GAME OVER GLOW, SAD MUSIC, ASPECT LOCK & CRYING RIDER)
   ===================================================================== */
(function () {
  const styleV3 = document.createElement("style");
  styleV3.textContent = `
    .bike-preview,
    .bike-thumb,
    .bike-card img,
    #gameOverCanvas {
      background: transparent !important;
      background-color: transparent !important;
      border: none !important;
      box-shadow: none !important;
    }

    .bike-preview,
    .bike-thumb {
      width: 100%;
      height: 64px;
      padding: 2px;
      object-fit: contain !important;
      margin: 0 auto 6px;
    }

    .bike-card .bike-name,
    .bike-card [class*="name"],
    .bike-card strong {
      display: inline-block;
      background: rgba(15, 23, 42, 0.88);
      color: #f8fafc;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-weight: 800;
      line-height: 1.25;
      margin: 2px auto 4px;
    }

    .bike-card.active,
    .bike-card.selected,
    .bike-card[aria-pressed="true"],
    .bike-card[data-selected="true"] {
      background: linear-gradient(145deg, #ef4444, #b91c1c) !important;
      border-color: #fecaca !important;
      color: #ffffff !important;
    }

    .bike-card.active *,
    .bike-card.selected *,
    .bike-card[aria-pressed="true"] *,
    .bike-card[data-selected="true"] * {
      color: #ffffff !important;
    }

    .bike-card.active .bike-name,
    .bike-card.selected .bike-name,
    .bike-card[aria-pressed="true"] .bike-name,
    .bike-card[data-selected="true"] .bike-name,
    .bike-card.active [class*="name"],
    .bike-card.selected [class*="name"] {
      background: rgba(127, 29, 29, 0.78) !important;
      border-color: rgba(255, 255, 255, 0.35) !important;
      color: #ffffff !important;
    }

    .brand-header {
      padding: 0 !important;
      background: #0f172a !important;
      border: 1px solid rgba(255, 255, 255, 0.2);
      overflow: hidden;
      min-height: 112px;
    }

    .brand-header > *:not(.home-header-img) {
      display: none !important;
    }

    .home-header-img {
      display: block;
      width: 100%;
      height: auto;
      max-height: 190px;
      object-fit: cover;
    }

    .care-prompt-row {
      display: flex;
      align-items: stretch;
      gap: 10px;
      margin-top: 8px;
    }

    .btn-honda-care-big {
      flex: 1.45;
      border: 2px solid #fecdd3;
      border-radius: 14px;
      padding: 14px 12px;
      font-size: 14px;
      font-weight: 900;
      color: #ffffff;
      background: linear-gradient(135deg, #ef4444, #b91c1c);
      box-shadow: 0 8px 20px rgba(220, 38, 38, 0.45);
      cursor: pointer;
    }

    .care-lives-box {
      flex: 0.85;
      border-radius: 14px;
      padding: 10px;
      background: rgba(30, 41, 59, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.2);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .care-lives-label {
      font-size: 10px;
      text-transform: uppercase;
      color: #94a3b8;
      font-weight: 800;
    }

    .care-lives-val {
      font-size: 16px;
      font-weight: 900;
      color: #4ade80;
      margin-top: 2px;
    }
  `;
  document.head.appendChild(styleV3);

  function syncSelectedBikeCardUI() {
    const cards = document.querySelectorAll(".bike-card");
    if (!cards.length) return;
    const selectedId =
      typeof state !== "undefined" && state.selectedBikeId
        ? state.selectedBikeId
        : null;

    cards.forEach((card, idx) => {
      const cardBikeId =
        card.dataset.bikeId ||
        card.dataset.id ||
        (typeof BIKES !== "undefined" && BIKES[idx] ? BIKES[idx].id : null);
      const isActive =
        card.classList.contains("active") ||
        card.classList.contains("selected") ||
        (selectedId && cardBikeId === selectedId);
      if (isActive) {
        card.style.background = "linear-gradient(145deg, #ef4444, #b91c1c)";
        card.style.borderColor = "#fecaca";
        card.style.color = "#ffffff";
      } else {
        card.style.background = "";
        card.style.borderColor = "";
        card.style.color = "";
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".bike-card")) {
      setTimeout(syncSelectedBikeCardUI, 0);
    }
  });
  setTimeout(syncSelectedBikeCardUI, 150);

  const brandHeader = document.querySelector(".brand-header");
  if (brandHeader && !brandHeader.querySelector(".home-header-img")) {
    const hdrImg = document.createElement("img");
    hdrImg.className = "home-header-img";
    hdrImg.src = "./assets/header.jpeg";
    hdrImg.alt = "Swipe Honda-mu";
    brandHeader.appendChild(hdrImg);
  }

  // Musik sedih ala Game Over Mario Bros menggunakan Web Audio API
  let sadMusicPlayedForRun = false;
  function playSadMarioGameOverMusic() {
    if (typeof state !== "undefined" && state.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const actx = new AudioCtx();
      if (actx.state === "suspended") {
        actx.resume().catch(() => {});
      }
      // Melodi turun sedih bergaya retro/Mario Game Over (Hz, durasi detik, jeda detik)
      const notes = [
        [392.00, 0.16, 0.00], // G4
        [369.99, 0.16, 0.18], // F#4
        [349.23, 0.16, 0.36], // F4
        [329.63, 0.24, 0.56], // E4
        [349.23, 0.16, 0.84], // F4
        [329.63, 0.16, 1.04], // E4
        [293.66, 0.18, 1.24], // D4
        [261.63, 0.42, 1.48]  // C4
      ];
      const baseTime = actx.currentTime + 0.03;

      notes.forEach(([freq, dur, offset]) => {
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, baseTime + offset);

        gain.gain.setValueAtTime(0.0001, baseTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.08, baseTime + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, baseTime + offset + dur);

        osc.connect(gain);
        gain.connect(actx.destination);

        osc.start(baseTime + offset);
        osc.stop(baseTime + offset + dur + 0.02);
      });
    } catch (_) {}
  }

  const rescueCard = document.querySelector("#rescuePromptModal .modal-card");
  if (rescueCard) {
    const descEl = document.getElementById("rescuePromptDesc");
    if (descEl) {
      descEl.textContent = "Pilih tindakan cepat sebelum melanjutkan perjalanan.";
    }
    const actionsEl = rescueCard.querySelector(".modal-actions");
    const callBtn = document.getElementById("btnCallHondaCare");
    const declineBtn = document.getElementById("btnDeclineHondaCare");
    if (actionsEl && callBtn && declineBtn && !rescueCard.querySelector(".care-prompt-row")) {
      const remCount = Math.max(0, MAX_HONDA_CARE_USES - state.rescueUsedCount);
      const row = document.createElement("div");
      row.className = "care-prompt-row";

      callBtn.className = "btn-honda-care-big";
      callBtn.textContent = "🚨 Panggil Honda Care";

      const livesBox = document.createElement("div");
      livesBox.className = "care-lives-box";
      livesBox.innerHTML = `
        <span class="care-lives-label">Sisa Nyawa</span>
        <span id="upCareLivesVal" class="care-lives-val">${remCount}/${MAX_HONDA_CARE_USES}</span>
      `;

      row.appendChild(callBtn);
      row.appendChild(livesBox);
      actionsEl.innerHTML = "";
      actionsEl.appendChild(row);
      actionsEl.appendChild(declineBtn);
    }
  }

  proceedAfterSmokeFailure = function () {
    const remaining = MAX_HONDA_CARE_USES - state.rescueUsedCount;
    if (remaining > 0) {
      state.mode = "rescue_prompt";
      const titleEl = document.getElementById("rescuePromptTitle");
      const livesValEl = document.getElementById("upCareLivesVal");
      const remTextEl = document.getElementById("rescueRemainingText");
      if (titleEl) {
        titleEl.textContent = "Sepeda Motor kamu rusak? Mau minta bantu Honda Care?";
      }
      if (livesValEl) livesValEl.textContent = `${remaining}/${MAX_HONDA_CARE_USES}`;
      if (remTextEl) remTextEl.textContent = `${remaining}/${MAX_HONDA_CARE_USES}`;
      rescuePromptModal.classList.add("active");
    } else {
      if (!sadMusicPlayedForRun) {
        sadMusicPlayedForRun = true;
        playSadMarioGameOverMusic();
      }
      finishRunAndOpenScoreModal("Sepeda Motor kamu rusak!");
    }
  };

  if (typeof finishRunAndOpenScoreModal === "function") {
    const origFinishScore = finishRunAndOpenScoreModal;
    finishRunAndOpenScoreModal = function (reasonText) {
      if (!sadMusicPlayedForRun) {
        sadMusicPlayedForRun = true;
        playSadMarioGameOverMusic();
      }
      return origFinishScore(reasonText);
    };
  }

  // Gambar rider menangis di samping motor dengan air mata animasi
  function drawCryingRider(c, x, groundY, t) {
    c.save();
    c.translate(x, groundY);

    // Bayangan di lantai
    c.fillStyle = "rgba(0, 0, 0, 0.35)";
    c.beginPath();
    c.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
    c.fill();

    // Kaki & celana
    c.strokeStyle = "#1e293b";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-4, -18);
    c.lineTo(-6, -2);
    c.moveTo(4, -18);
    c.lineTo(6, -2);
    c.stroke();

    // Jaket / badan menunduk sedih
    const sobBob = Math.sin(t * 3.5) * 1.5;
    c.fillStyle = "#dc2626";
    c.beginPath();
    c.roundRect(-9, -36 + sobBob, 18, 20, 6);
    c.fill();

    // Tangan menutup muka / menangis
    c.strokeStyle = "#fca5a5";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-6, -32 + sobBob);
    c.lineTo(-2, -41 + sobBob);
    c.moveTo(6, -32 + sobBob);
    c.lineTo(2, -41 + sobBob);
    c.stroke();

    // Kepala & helm
    c.fillStyle = "#f8fafc";
    c.beginPath();
    c.arc(0, -45 + sobBob, 10, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = "#ef4444";
    c.beginPath();
    c.arc(0, -47 + sobBob, 10, Math.PI, Math.PI * 2);
    c.fill();

    // Wajah sedih + air mata jatuh
    c.fillStyle = "#0f172a";
    c.fillRect(-4, -45 + sobBob, 2, 2);
    c.fillRect(2, -45 + sobBob, 2, 2);

    const tearOffset = (t * 14) % 12;
    c.fillStyle = "#38bdf8";
    c.beginPath();
    c.arc(-5, -42 + sobBob + tearOffset, 2.3, 0, Math.PI * 2);
    c.arc(5, -42 + sobBob + ((tearOffset + 5) % 12), 2.3, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  // Visual Game Over: teks kuning glowing GAME OVER, rasio motor terkunci, asap, dan rider menangis di samping
  drawGameOverScene = function () {
    const c = gameOverCtx;
    const w = gameOverCanvas.width;
    const h = gameOverCanvas.height;
    const bike = getSelectedBike();
    const t = performance.now() * 0.004;
    const sprite = loadedSprites.bikes[bike.id];
    const groundY = h - 22;

    c.clearRect(0, 0, w, h);

    // Lantai pijakan bawah
    c.fillStyle = "#1e293b";
    c.fillRect(0, groundY, w, h - groundY);
    c.fillStyle = "#64748b";
    c.fillRect(0, groundY - 1, w, 2);

    // Teks kuning glowing GAME OVER di bagian atas
    const pulseAlpha = 0.82 + 0.18 * Math.sin(t * 2.2);
    c.save();
    c.font = "900 22px system-ui, -apple-system, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "top";
    c.shadowColor = "#facc15";
    c.shadowBlur = 16;
    c.fillStyle = `rgba(253, 224, 71, ${pulseAlpha})`;
    c.fillText("GAME OVER", w * 0.5, 8);
    c.shadowBlur = 8;
    c.fillText("GAME OVER", w * 0.5, 8);
    c.restore();

    // Motor dengan rasio asli terkunci (tidak gepeng)
    const bikeCenterX = w * 0.42;
    c.save();
    c.translate(bikeCenterX, groundY);

    if (sprite && sprite.complete && sprite.naturalWidth > 0 && sprite.naturalHeight > 0) {
      const ratio = sprite.naturalWidth / sprite.naturalHeight;
      const maxH = 54;
      const maxW = 96;
      let drawH = maxH;
      let drawW = drawH * ratio;
      if (drawW > maxW) {
        drawW = maxW;
        drawH = drawW / ratio;
      }
      c.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);
    } else if (typeof upBike === "function") {
      upBike(bike, 0, 12, 0.85, 0, 0);
    } else {
      drawRearBike(c, bike, 0, 6, 1.15, false, 0, 0);
    }
    c.restore();

    // Asap mengepul dari motor
    for (let i = 0; i < 8; i++) {
      const phase = (t + i * 0.28) % 1.8;
      const sx = bikeCenterX + (i % 2 === 0 ? -14 : 14) + Math.sin(t * 2.2 + i) * 8;
      const sy = groundY - 36 - phase * 22;
      const sr = 6 + phase * 7;
      c.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.65 - phase * 0.35)})`;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }

    // Rider menangis di samping motor
    drawCryingRider(c, bikeCenterX + 66, groundY, t);
  };

  // Level naik setiap 1.000 Km: Level 1 (0-999 Km), Level 2 (1000-1999 Km), dst.
  function getDistanceLevel(dist) {
    return Math.floor(Math.max(0, dist) / 1000) + 1;
  }

  function getSpeedLevelFactor(dist) {
    const lvl = getDistanceLevel(dist);
    if (lvl === 1) {
      return 0.66 + (Math.max(0, dist) / 1000) * 0.08;
    }
    return Math.min(1.38, 0.76 + (lvl - 1) * 0.12);
  }

  spawnObstacle = function () {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const r = Math.random();
    const lvl = getDistanceLevel(state.distance);
    const add = (kind, sub, cv) =>
      state.obstacles.push({
        t: 0.02,
        lane,
        kind,
        sub,
        colorVariant: cv || "red",
        v: Math.floor(Math.random() * 3)
      });

    if (lvl === 1) {
      if (r > 0.90) {
        const g = ++UP.gid;
        [-1, 0, 1].forEach((l) =>
          state.obstacles.push({ t: 0.02, lane: l, kind: "gap", colorVariant: "red", grp: g })
        );
      } else if (r > 0.78) add("ramp");
      else if (r > 0.62) add("truck", null, Math.random() < 0.5 ? "yellow" : "red");
      else if (r > 0.44) add("car", null, Math.random() < 0.5 ? "red" : "yellow");
      else if (r > 0.30) add("car", "angkot");
      else if (r > 0.16) add("pothole", "cone");
      else add("pothole");
    } else {
      if (r > 0.86) {
        const g = ++UP.gid;
        [-1, 0, 1].forEach((l) =>
          state.obstacles.push({ t: 0.02, lane: l, kind: "gap", colorVariant: "red", grp: g })
        );
      } else if (r > 0.74) add("ramp");
      else if (r > 0.56) add("truck", null, Math.random() < 0.5 ? "yellow" : "red");
      else if (r > 0.43) add("car", "angkot");
      else if (r > 0.32) add("truck", "barrier");
      else if (r > 0.19) add("pothole", "cone");
      else if (r > 0.08) add("car", null, Math.random() < 0.5 ? "red" : "yellow");
      else add("pothole");
    }

    const baseGap = Math.max(0.62, 1.32 - (lvl - 1) * 0.14);
    state.spawnObstacleTimer = baseGap + Math.random() * 0.3;
  };

  spawnItem = function () {
    const lanes = [-1, 0, 1];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const roll = Math.random();
    let kind = "fuel";

    if (roll < 0.07) kind = "star_life";
    else if (roll < 0.30) kind = "fuel";
    else if (roll < 0.50) kind = "wrench";
    else if (roll < 0.70) kind = "accel";
    else if (roll < 0.82) kind = "shield";
    else if (roll < 0.91) kind = "magnet";
    else kind = "nitro";

    state.items.push({ t: 0.02, lane, kind });
  };

  const origDrawPickup = drawPickupItem;
  drawPickupItem = function (kind, x, y, scale, laneW) {
    if (kind !== "star_life") {
      return origDrawPickup(kind, x, y, scale, laneW);
    }
    const u = (laneW || 90) / 100;
    const now = performance.now();
    const pulse = 0.85 + 0.25 * Math.sin(now * 0.012);
    const bob = Math.sin(now * 0.006 + x) * 4;

    ctx.save();
    ctx.translate(x, y - 22 + bob);
    ctx.scale(u * pulse, u * pulse);

    if (typeof u_glow === "function") {
      u_glow(0, 0, 38, "rgba(253, 224, 71, 0.75)");
    }

    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 18 : 8;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#b91c1c";
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", 0, 1);
    ctx.restore();
  };

  const origApplyItem = applyItemEffect;
  applyItemEffect = function (kind) {
    if (kind === "star_life") {
      SFX.playPickup("shield");
      if (state.rescueUsedCount > 0) {
        state.rescueUsedCount -= 1;
      }
      const heal = Math.round(state.maxHealth * 0.4);
      state.health = Math.min(state.maxHealth, state.health + heal);
      state.fuel = Math.min(100, state.fuel + 20);
      state.score += 100;
      addPopupText("⭐ BINTANG NYAWA! (+100)", "#fde047", state.laneVisual);
      syncHud();
      return;
    }
    origApplyItem(kind);
  };

  let lastNotifiedLevel = 1;
  const origUpdateGame = updateGame;
  updateGame = function (dt) {
    if (state.mode === "playing" && sadMusicPlayedForRun) {
      sadMusicPlayedForRun = false;
    }
    origUpdateGame(dt);
    if (state.mode !== "playing") {
      if (state.distance < 10) lastNotifiedLevel = 1;
      return;
    }

    const currentLevel = getDistanceLevel(state.distance);
    if (currentLevel > lastNotifiedLevel) {
      lastNotifiedLevel = currentLevel;
      if (typeof addPopupText === "function") {
        addPopupText(`🚀 LEVEL ${currentLevel} (${(currentLevel - 1) * 1000} Km+)`, "#38bdf8", state.laneVisual);
      }
    }

    const bike = getSelectedBike();
    const accelMult = state.powerups.accel > 0 ? 2.0 : 1.0;
    const nitroMult = state.powerups.nitro > 0 ? 1.35 : 1.0;
    const rainSlow = state.weather === "rain" ? 0.94 : 1.0;
    const levelFactor = getSpeedLevelFactor(state.distance);

    const prevSpeed = state.speed;
    const leveledSpeed = 285 * levelFactor * bike.speedBonus * accelMult * nitroMult * rainSlow;
    state.speed = leveledSpeed;

    const deltaSpeed = state.speed - prevSpeed;
    if (Math.abs(deltaSpeed) > 0.1) {
      const extraStep = (deltaSpeed * dt) / 420;
      state.scrollOffset = (state.scrollOffset + extraStep * 2.2) % 1;
      state.distance += deltaSpeed * dt * 0.045;
      state.score +=
        deltaSpeed *
        dt *
        0.09 *
        (state.powerups.accel > 0 ? 2.0 : state.powerups.nitro > 0 ? 1.5 : 1.0);
    }
  };
})();
