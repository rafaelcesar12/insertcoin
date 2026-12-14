/* Núcleo compartilhado: carteira, som, formatação, helpers 3D */
(function(){
const C = window.Casino = { games: {}, order: [] };

/* ---------- carteira (fichas de brinquedo) ---------- */
const KEY = 'cassino-mentirinha-v1';
let store = { balance: 0, sound: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.balance === 'number') store = { ...store, ...s }; } catch (e) {}
const listeners = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
const r2 = n => Math.round(n * 100) / 100;
C.r2 = r2;
C.wallet = {
  get: () => store.balance,
  add(n){ store.balance = r2(store.balance + n); save(); listeners.forEach(f => f(store.balance)); },
  take(n){ if (n <= 0 || n > store.balance + 1e-9) return false; store.balance = r2(store.balance - n); save(); listeners.forEach(f => f(store.balance)); return true; },
  set(n){ store.balance = r2(n); save(); listeners.forEach(f => f(store.balance)); },
  on(f){ listeners.add(f); return () => listeners.delete(f); }
};
C.fmt = n => (Math.round(n * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
C.fmtInt = n => Math.round(n).toLocaleString('pt-BR');

/* ---------- som (sintetizado, sem arquivos) ---------- */
let actx = null;
C.sound = {
  get on(){ return store.sound; },
  set on(v){ store.sound = v; save(); }
};
C.tone = function(freq, dur = .12, type = 'sine', vol = .06, when = 0, slide = 0){
  if (!store.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) {}
};
C.noise = function(dur = .4, vol = .08){
  if (!store.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = actx.createBufferSource(), g = actx.createGain(); g.gain.value = vol;
    s.buffer = buf; s.connect(g).connect(actx.destination); s.start();
  } catch (e) {}
};
C.sndWin = big => [523, 659, 784, 1047].concat(big ? [1319, 1568, 2093] : []).forEach((f, i) => C.tone(f, .2, 'triangle', .07, i * .09));
C.sndClick = () => C.tone(900, .04, 'square', .03);

/* ---------- utilidades ---------- */
C.wait = ms => new Promise(r => setTimeout(r, ms));
C.rand = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
C.pickWeighted = function(rng, w){
  let tot = 0; for (const k in w) tot += w[k];
  let x = rng() * tot;
  for (const k in w){ x -= w[k]; if (x < 0) return k; }
  return Object.keys(w)[0];
};
C.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastT;
C.toast = function(text){
  let el = document.querySelector('.toast');
  if (!el){ el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = text; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600);
};
C.countUp = function(el, to, ms){
  return new Promise(res => {
    if (ms < 50){ el.textContent = C.fmt(to); return res(); }
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = C.fmt(to * (1 - Math.pow(1 - k, 3))); k < 1 ? requestAnimationFrame(step) : res(); };
    requestAnimationFrame(step);
  });
};
C.register = def => { C.games[def.id] = def; C.order.push(def.id); };
C.noFunds = el => { el.innerHTML = 'Fichas insuficientes. <a href="#creditos">Inserir créditos</a>'; };

/* stepper de aposta reutilizável */
C.betStepper = function(host, values, startIdx, onChange){
  host.classList.add('stepper');
  host.innerHTML = '<button type="button" aria-label="Diminuir aposta">−</button><div><span class="lbl">Aposta</span><b></b></div><button type="button" aria-label="Aumentar aposta">+</button>';
  const [dn, , up] = host.children, out = host.querySelector('b');
  let i = startIdx, locked = false;
  const draw = () => { out.textContent = C.fmt(values[i]); dn.disabled = locked || i === 0; up.disabled = locked || i === values.length - 1; };
  dn.onclick = () => { if (i > 0){ i--; draw(); onChange && onChange(values[i]); C.sndClick(); } };
  up.onclick = () => { if (i < values.length - 1){ i++; draw(); onChange && onChange(values[i]); C.sndClick(); } };
  draw();
  return { get value(){ return values[i]; }, lock(v){ locked = v; draw(); } };
};

/* ---------- 3D ---------- */
let threeP = null;
C.loadThree = function(){
  if (window.THREE) return Promise.resolve(window.THREE);
  if (threeP) return threeP;
  threeP = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = () => res(window.THREE);
    s.onerror = () => { threeP = null; rej(new Error('Não foi possível carregar o motor 3D.')); };
    document.head.appendChild(s);
  });
  return threeP;
};

/* cria renderer + cena + câmera dentro de um elemento; só renderiza enquanto montado */
C.stage3D = function(host, opts = {}){
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  if (opts.shadows){ renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov || 35, 1, .1, 200);
  const tickers = new Set();
  let raf = 0, last = performance.now(), alive = true;
  const api = { THREE, renderer, scene, camera, tickers, onResize: null, aspect: 1 };
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; api.aspect = w / h; camera.updateProjectionMatrix();
    api.onResize && api.onResize(w / h);
  };
  const ro = new ResizeObserver(resize); ro.observe(host);
  const frame = t => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    tickers.forEach(f => f(dt, t / 1000));
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);
  /* ajusta a distância da câmera para caber uma caixa w×h */
  api.fit = function(w, h, target, dirY = 0, extra = 1){
    const v = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(h / 2 / v, w / 2 / (v * camera.aspect)) * extra;
    const dir = new THREE.Vector3(0, dirY, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
  };
  api.dispose = function(){
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material; if (m){ (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); }
    });
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
    renderer.domElement.remove();
  };
  return api;
};

/* textura de símbolo desenhada em canvas */
C.canvasTex = function(size, draw, w){
  const THREE = window.THREE;
  const cv = document.createElement('canvas'); cv.width = w || size; cv.height = size;
  const ctx = cv.getContext('2d'); draw(ctx, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return t;
};
C.EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
C.drawEmoji = function(ctx, e, w, h, scale = .66){
  ctx.font = `${Math.round(h * scale)}px ${C.EMOJI_FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(e, w / 2, h / 2 + h * .04);
};

/* tubo dourado entre pontos (linhas de prêmio) */
C.lineMesh = function(points, color = 0xffd34d, radius = .035){
  const THREE = window.THREE;
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < points.length - 1; i++){
    const a = points[i], b = points[i + 1], len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(m);
    const j = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.6, 10, 8), mat); j.position.copy(a); g.add(j);
    if (i === points.length - 2){ const k = j.clone(); k.position.copy(b); g.add(k); }
  }
  return g;
};

/* ---------- rolos 3D (anel de placas girando no eixo X) ---------- */
C.Reels3D = function(opts){
  const THREE = window.THREE;
  const { cols, rows = 3, N = 14, cellW = 1, cellH = 1, gap = .1, textures, randomSym } = opts;
  const step = Math.PI * 2 / N;
  const R = cellH / (2 * Math.sin(step / 2));
  const mid = (rows - 1) / 2;
  const group = new THREE.Group();
  const reels = [];
  const width = cols * cellW + (cols - 1) * gap;
  const mod = (a, n) => ((a % n) + n) % n;
  for (let c = 0; c < cols; c++){
    const g = new THREE.Group();
    g.position.set((c - (cols - 1) / 2) * (cellW + gap), 0, -R);
    const planes = [];
    const geo = new THREE.PlaneGeometry(cellW, cellH * 1.002);
    for (let i = 0; i < N; i++){
      const th = i * step, sym = randomSym();
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textures[sym] }));
      m.position.set(0, R * Math.sin(th), R * Math.cos(th));
      m.rotation.x = -th;
      m.userData = { sym, th, i };
      g.add(m); planes.push(m);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(R * .96, R * .96, cellW * .98, N, 1, true), new THREE.MeshBasicMaterial({ color: opts.coreColor || 0x2a1010, side: THREE.DoubleSide }));
    core.rotation.z = Math.PI / 2; g.add(core);
    group.add(g);
    reels.push({ g, planes, alpha: 0, anim: null });
  }
  const frontIndex = r => mod(Math.round(r.alpha / step), N);
  const api = { group, reels, R, width, height: rows * cellH, step };
  api.plane = (row, c) => { const r = reels[c]; return r.planes[mod(frontIndex(r) + (mid - row), N)]; };
  api.setSym = (pl, sym) => { pl.userData.sym = sym; pl.material.map = textures[sym]; };
  api.setColumn = (c, syms) => syms.forEach((s, row) => api.setSym(api.plane(row, c), s));
  api.cellPos = (row, c, z = .02) => {
    const x = (c - (cols - 1) / 2) * (cellW + gap), a = (mid - row) * step;
    return new THREE.Vector3(x, R * Math.sin(a), R * Math.cos(a) - R + z).applyMatrix4(group.matrixWorld);
  };
  api.spin = function(c, syms, dur, revs = 3){
    const r = reels[c];
    return new Promise(res => {
      const a0 = r.alpha;
      const k0 = Math.ceil(a0 / step - 1e-6) + revs * N + Math.floor(Math.random() * N);
      const aT = k0 * step, f = mod(k0, N);
      const pending = new Map();
      syms.forEach((s, row) => pending.set(mod(f + (mid - row), N), s));
      r.planes.forEach(p => { p.userData.scr = !pending.has(p.userData.i); });
      const over = step * .22, t0 = performance.now();
      r.anim = now => {
        const p = Math.min(1, (now - t0) / dur);
        if (p < .88){ const q = p / .88; r.alpha = a0 + (aT + over - a0) * (1 - Math.pow(1 - q, 3)); }
        else { const q = (p - .88) / .12; r.alpha = aT + over * Math.cos(q * Math.PI / 2) * (1 - q * .2) * (q < 1 ? 1 : 0); }
        for (const pl of r.planes){
          const back = Math.cos(pl.userData.th - r.alpha) < -.15;
          if (!back || p < .2) continue;
          const want = pending.get(pl.userData.i);
          if (want !== undefined){ api.setSym(pl, want); pending.delete(pl.userData.i); }
          else if (pl.userData.scr){ api.setSym(pl, randomSym()); pl.userData.scr = false; }
        }
        if (p >= 1){
          r.alpha = aT; pending.forEach((s, i) => api.setSym(r.planes[i], s)); pending.clear();
          r.anim = null; res();
        }
      };
    });
  };
  api.update = function(){
    const now = performance.now();
    reels.forEach(r => { if (r.anim) r.anim(now); r.g.rotation.x = r.alpha; });
  };
  api.tint = function(fn){ // fn(row,c) -> color hex | null
    reels.forEach((r, c) => r.planes.forEach(p => p.material.color.setHex(0xffffff)));
    if (!fn) return;
    for (let c = 0; c < cols; c++) for (let row = 0; row < rows; row++){
      const col = fn(row, c); if (col != null) api.plane(row, c).material.color.setHex(col);
    }
  };
  return api;
};
})();
