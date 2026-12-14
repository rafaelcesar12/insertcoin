/* Roulette: roleta europeia (um zero) em 3D */
(function(){
const C = window.Casino;

// ENGINE START
const WHEEL = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const colorOf = n => n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black';
// retorna quanto volta (aposta + prêmio) para cada tipo de aposta
function payout(key, amt, n){
  if (key[0] === 'n') return Number(key.slice(1)) === n ? amt * 36 : 0;
  if (n === 0) return 0;
  const col = (n - 1) % 3 + 1, doz = Math.ceil(n / 12);
  switch (key){
    case 'red': return REDS.has(n) ? amt * 2 : 0;
    case 'black': return !REDS.has(n) ? amt * 2 : 0;
    case 'odd': return n % 2 ? amt * 2 : 0;
    case 'even': return n % 2 ? 0 : amt * 2;
    case 'low': return n <= 18 ? amt * 2 : 0;
    case 'high': return n >= 19 ? amt * 2 : 0;
    case 'd1': case 'd2': case 'd3': return doz === Number(key[1]) ? amt * 3 : 0;
    case 'c1': case 'c2': case 'c3': return col === Number(key[1]) ? amt * 3 : 0;
  }
  return 0;
}
// ENGINE END
C.roletaEngine = { payout, WHEEL };

const CHIPS = [1, 5, 25, 100, 500, 1000];
const CHIP_COL = { 1: '#e8e8ee', 5: '#d8323f', 25: '#1c8f5f', 100: '#20202a', 500: '#7b3fb0', 1000: '#f6c85a' };
const LABEL = { red: 'Vermelho', black: 'Preto', odd: 'Ímpar', even: 'Par', low: '1 a 18', high: '19 a 36', d1: '1ª dúzia', d2: '2ª dúzia', d3: '3ª dúzia', c1: 'Coluna 1', c2: 'Coluna 2', c3: 'Coluna 3' };
const keyLabel = k => k[0] === 'n' ? 'Número ' + k.slice(1) : LABEL[k];

C.register({ id: 'roleta', needs3D: true, mount(host){
  if (!document.getElementById('rl-css')){
    const st = document.createElement('style'); st.id = 'rl-css';
    st.textContent = `
    .rl-top{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:14px}
    .rl-side{display:grid;gap:10px;align-content:start}
    .rl-last{display:flex;flex-wrap:wrap;gap:6px}
    .rl-last span{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:14px;color:#fff}
    .rl-res{font-family:var(--display);font-size:46px;line-height:1;text-align:center;padding:14px;border-radius:16px;background:var(--panel);border:1px solid var(--line)}
    .rl-res small{display:block;font-family:var(--ui);font-size:13px;color:var(--muted)}
    .rl-felt{background:#0f5a3a;border:6px solid #5a3214;border-radius:18px;padding:12px;box-shadow:inset 0 0 40px rgba(0,0,0,.35)}
    .rl-table{display:grid;grid-template-columns:44px repeat(12,minmax(36px,1fr)) 52px;grid-template-rows:repeat(3,46px) 40px 40px;gap:3px;min-width:600px}
    .rl-table button{position:relative;border:1px solid rgba(255,255,255,.5);border-radius:4px;color:#fff;font-weight:700;font-size:15px;background:transparent;padding:0}
    .rl-table button:hover{background:rgba(255,255,255,.14)}
    .rl-table .red{background:#c42a35}.rl-table .black{background:#16121a}.rl-table .zero{background:#1c8f5f;grid-row:1/4}
    .rl-table .win{box-shadow:0 0 0 3px #f6c85a,0 0 18px #f6c85a;z-index:2}
    .rl-table .chipm{position:absolute;right:-6px;top:-6px;min-width:26px;height:26px;padding:0 4px;border-radius:13px;font-size:11px;display:grid;place-items:center;border:3px dashed rgba(255,255,255,.85);color:#111;box-shadow:0 2px 4px rgba(0,0,0,.5);z-index:3;pointer-events:none}
    .rl-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
    .rl-chips button{width:52px;height:52px;border-radius:50%;border:4px dashed rgba(255,255,255,.8);font-weight:700;font-size:13px;box-shadow:0 3px 0 rgba(0,0,0,.4)}
    .rl-chips button[aria-pressed="true"]{outline:3px solid var(--gold);outline-offset:3px;transform:translateY(-3px)}
    .rl-scroll{overflow-x:auto}
    @media (max-width:760px){ .rl-top{grid-template-columns:minmax(0,1fr)} .rl-res{font-size:34px} }`;
    document.head.appendChild(st);
  }
  host.innerHTML = `<div class="g-wrap">
    <div class="rl-top">
      <div class="g-canvas" style="height:clamp(300px,52vh,560px)"></div>
      <div class="rl-side">
        <div class="rl-res" aria-live="polite">–<small>último número</small></div>
        <div class="pill"><span class="lbl">Apostado na mesa</span><b class="tot">0,00</b></div>
        <div class="rl-last" aria-label="Últimos números"></div>
      </div>
    </div>
    <p class="g-msg" role="status">Escolha uma ficha e toque na mesa para apostar.</p>
    <div class="rl-chips" role="group" aria-label="Valor da ficha">${CHIPS.map(v => `<button type="button" data-v="${v}" style="background:${CHIP_COL[v]};color:${v === 100 ? '#fff' : '#111'}">${v >= 1000 ? '1 mil' : v}</button>`).join('')}</div>
    <div class="rl-scroll"><div class="rl-felt"><div class="rl-table"></div></div></div>
    <div class="deck">
      <button class="chip-t undo" type="button">Desfazer</button>
      <button class="chip-t clear" type="button">Limpar</button>
      <button class="chip-t again" type="button">Repetir</button>
      <button class="chip-t dbl" type="button">Dobrar</button>
      <button class="spinbtn go" type="button">GIRAR</button>
    </div>
    <details class="g-info"><summary>Pagamentos</summary><ul class="paygrid">
      <li><span>Número (pleno)</span><b>35 por 1</b></li><li><span>Dúzia</span><b>2 por 1</b></li><li><span>Coluna</span><b>2 por 1</b></li>
      <li><span>Vermelho / Preto</span><b>1 por 1</b></li><li><span>Par / Ímpar</span><b>1 por 1</b></li><li><span>1–18 / 19–36</span><b>1 por 1</b></li>
    </ul><ul><li>Roleta europeia: 37 casas, de 0 a 36. Quando dá <strong>0</strong>, apostas externas perdem.</li><li>A vantagem da casa é 2,7%, igual à roleta de verdade.</li></ul></details>
  </div>`;
  const q = s => host.querySelector(s);
  const ui = { msg: q('.g-msg'), res: q('.rl-res'), tot: q('.tot'), last: q('.rl-last'), table: q('.rl-table'), go: q('.go') };

  /* mesa */
  let cells = '<button type="button" class="zero" data-k="n0" style="grid-column:1">0</button>';
  for (let col = 0; col < 12; col++) for (let row = 0; row < 3; row++){
    const n = col * 3 + (3 - row);
    cells += `<button type="button" class="${colorOf(n)}" data-k="n${n}" style="grid-column:${col + 2};grid-row:${row + 1}">${n}</button>`;
  }
  ['c3', 'c2', 'c1'].forEach((k, row) => { cells += `<button type="button" data-k="${k}" style="grid-column:14;grid-row:${row + 1}">2:1</button>`; });
  ['d1', 'd2', 'd3'].forEach((k, i) => { cells += `<button type="button" data-k="${k}" style="grid-column:${2 + i * 4}/span 4;grid-row:4">${i + 1}ª 12</button>`; });
  [['low', '1–18'], ['even', 'Par'], ['red', '<span style="display:inline-block;width:22px;height:22px;background:#c42a35;transform:rotate(45deg)"></span>'], ['black', '<span style="display:inline-block;width:22px;height:22px;background:#16121a;transform:rotate(45deg);outline:1px solid #fff"></span>'], ['odd', 'Ímpar'], ['high', '19–36']]
    .forEach(([k, t], i) => { cells += `<button type="button" data-k="${k}" aria-label="${LABEL[k]}" style="grid-column:${2 + i * 2}/span 2;grid-row:5">${t}</button>`; });
  ui.table.innerHTML = cells;

  let chip = 5, bets = {}, history = [], lastBets = null, spinning = false, dead = false;
  const chipBtns = [...host.querySelectorAll('.rl-chips button')];
  const drawChips = () => chipBtns.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.v) === chip));
  chipBtns.forEach(b => b.onclick = () => { chip = Number(b.dataset.v); drawChips(); C.sndClick(); });
  drawChips();
  const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
  function drawBets(){
    ui.table.querySelectorAll('.chipm').forEach(e => e.remove());
    for (const k in bets){
      const b = ui.table.querySelector(`[data-k="${k}"]`); if (!b) continue;
      const v = bets[k], top = CHIPS.filter(c => c <= v).pop() || 1;
      const m = document.createElement('span'); m.className = 'chipm'; m.style.background = CHIP_COL[top]; if (top === 100) m.style.color = '#fff';
      m.textContent = v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'mil' : C.fmtInt(v);
      b.appendChild(m);
    }
    ui.tot.textContent = C.fmt(total());
  }
  const stack = [];
  ui.table.onclick = e => {
    const b = e.target.closest('button'); if (!b || spinning) return;
    const k = b.dataset.k;
    if (total() + chip > C.wallet.get()){ C.noFunds(ui.msg); return; }
    bets[k] = (bets[k] || 0) + chip; stack.push([k, chip]);
    ui.msg.textContent = `${keyLabel(k)}: ${C.fmt(bets[k])}`;
    C.tone(1200, .05, 'square', .03); drawBets();
  };
  q('.undo').onclick = () => { if (spinning) return; const s = stack.pop(); if (!s) return; bets[s[0]] -= s[1]; if (bets[s[0]] <= 0) delete bets[s[0]]; drawBets(); };
  q('.clear').onclick = () => { if (spinning) return; bets = {}; stack.length = 0; drawBets(); };
  q('.again').onclick = () => {
    if (spinning || !lastBets) return;
    const t = Object.values(lastBets).reduce((a, b) => a + b, 0);
    if (t > C.wallet.get()){ C.noFunds(ui.msg); return; }
    bets = { ...lastBets }; stack.length = 0; Object.entries(bets).forEach(e => stack.push(e)); drawBets();
  };
  q('.dbl').onclick = () => {
    if (spinning) return; const t = total(); if (!t) return;
    if (t * 2 > C.wallet.get()){ C.noFunds(ui.msg); return; }
    for (const k in bets){ stack.push([k, bets[k]]); bets[k] *= 2; } drawBets();
  };
  function drawLast(){
    ui.last.innerHTML = history.slice(0, 12).map(n => `<span style="background:${n === 0 ? '#1c8f5f' : REDS.has(n) ? '#c42a35' : '#16121a'}">${n}</span>`).join('');
  }

  /* ---------- cena 3D ---------- */
  const S = C.stage3D(q('.g-canvas'), { fov: 34, shadows: true });
  const { THREE, scene, camera } = S;
  scene.background = new THREE.Color(0x0a2a1c);
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x0a2a1c, .55));
  const spot = new THREE.SpotLight(0xfff1d6, 1.5, 30, .6, .5, 1); spot.position.set(2, 10, 4); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot);
  const fill = new THREE.DirectionalLight(0xffffff, .35); fill.position.set(-5, 4, -3); scene.add(fill);

  // feltro da mesa
  const felt = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: 0x0f5a3a, roughness: .95 }));
  felt.rotation.x = -Math.PI / 2; felt.position.y = -.45; felt.receiveShadow = true; scene.add(felt);

  const wood = C.canvasTex(256, (ctx, w, h) => {
    ctx.fillStyle = '#5a2c12'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++){ ctx.strokeStyle = `rgba(${30 + Math.random() * 40},${12 + Math.random() * 15},5,${.25 + Math.random() * .3})`; ctx.lineWidth = 1 + Math.random() * 3; ctx.beginPath(); const y = Math.random() * h; ctx.moveTo(0, y); ctx.bezierCurveTo(w * .3, y + 8, w * .6, y - 8, w, y + Math.random() * 6); ctx.stroke(); }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(6, 1);
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, roughness: .45, metalness: .1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe8c068, metalness: .9, roughness: .22 });

  // tigela externa (perfil girado)
  const prof = [[3.05, -.45], [3.2, -.3], [3.22, .18], [3.12, .26], [2.95, .24], [2.88, .16], [2.62, .02], [2.45, -.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), woodMat); bowl.castShadow = bowl.receiveShadow = true; scene.add(bowl);
  const track = new THREE.Mesh(new THREE.LatheGeometry([[2.95, .24], [2.88, .16], [2.62, .02]].map(([x, y]) => new THREE.Vector2(x, y)), 96), new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: .35, metalness: .2 }));
  track.position.y = .002; scene.add(track);
  // losangos defletores
  for (let i = 0; i < 8; i++){
    const a = i / 8 * Math.PI * 2, d = new THREE.Mesh(new THREE.OctahedronGeometry(.09), brass);
    d.scale.set(.6, .4, 1.6); d.position.set(Math.cos(a) * 2.72, .1, Math.sin(a) * 2.72); d.rotation.y = -a; scene.add(d);
  }

  // rotor
  const rotor = new THREE.Group(); scene.add(rotor);
  const N = 37, seg = Math.PI * 2 / N;
  const wheelTex = C.canvasTex(1024, (ctx, w) => {
    const c = w / 2, R1 = c * .985, R2 = c * .80, R3 = c * .66, R4 = c * .52;
    ctx.fillStyle = '#3a1c0c'; ctx.fillRect(0, 0, w, w);
    for (let i = 0; i < N; i++){
      const a0 = i * seg - seg / 2, a1 = a0 + seg, n = WHEEL[i];
      const col = n === 0 ? '#178a54' : REDS.has(n) ? '#b81f2b' : '#151017';
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, c, R1, a0, a1); ctx.arc(c, c, R2, a1, a0, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; ctx.globalAlpha = .82; ctx.beginPath(); ctx.arc(c, c, R2 * .995, a0, a1); ctx.arc(c, c, R3, a1, a0, true); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(c, c); ctx.rotate(i * seg + Math.PI / 2);
      ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(w * .036)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n), 0, -(R1 + R2) / 2); ctx.restore();
    }
    ctx.strokeStyle = '#e8c068'; ctx.lineWidth = 4;
    [R1, R2, R3].forEach(r => { ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke(); });
    const g = ctx.createRadialGradient(c, c, 0, c, c, R3); g.addColorStop(0, '#9a5a2a'); g.addColorStop(1, '#4a220e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R3 * .985, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++){ ctx.strokeStyle = 'rgba(232,192,104,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c, c, R4 * (.5 + i * .14), 0, Math.PI * 2); ctx.stroke(); }
  });
  const RW = 2.45;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(RW, 96), new THREE.MeshStandardMaterial({ map: wheelTex, roughness: .35, metalness: .1 }));
  disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; rotor.add(disc);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(RW, RW, .12, 96, 1, true), woodMat); rim.position.y = -.06; rotor.add(rim);
  // divisórias (frets) das casas
  const pocketR0 = RW * .66, pocketR1 = RW * .80;
  for (let i = 0; i < N; i++){
    const a = i * seg - seg / 2, f = new THREE.Mesh(new THREE.BoxGeometry(pocketR1 - pocketR0, .07, .025), brass);
    const rm = (pocketR0 + pocketR1) / 2; f.position.set(Math.cos(a) * rm, .035, Math.sin(a) * rm); f.rotation.y = -a; f.castShadow = true; rotor.add(f);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(pocketR0, .025, 8, 96), brass); ring.rotation.x = Math.PI / 2; ring.position.y = .04; rotor.add(ring);
  // torre central
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.85, .32, 48), new THREE.MeshStandardMaterial({ color: 0x7a3e1a, roughness: .35, map: wood })); cone.position.y = .16; cone.castShadow = true; rotor.add(cone);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, .6, 20), brass); post.position.y = .5; rotor.add(post);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14), brass); knob.position.y = .82; rotor.add(knob);
  for (let i = 0; i < 4; i++){
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .9, 12), brass);
    arm.rotation.z = Math.PI / 2; arm.position.y = .62; arm.position.x = 0; const g = new THREE.Group(); g.add(arm); g.rotation.y = i * Math.PI / 4 * 2; rotor.add(g);
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), brass); b.position.set(s * .45, .62, 0); g.add(b); });
  }

  // bola
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.075, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .15, metalness: .05 }));
  ball.castShadow = true; scene.add(ball);

  // câmera
  const target = new THREE.Vector3(0, 0, .15);
  S.onResize = a => S.fit(6.9, a < 1 ? 6.2 : 5.2, target, 1.35);
  S.onResize(S.aspect);

  /* física simplificada e determinística: o número é sorteado antes */
  let phi = 0, omega = .6;       // ângulo e velocidade do rotor
  let ballMode = 'rest', bt = 0, bDur = 7, targetIdx = 0, gammaEnd = 0, D = 0, restGamma = 0;
  const TRACK_R = 2.78, POCKET_R = (pocketR0 + pocketR1) / 2;
  const angOf = i => i * seg;     // ângulo da casa i na textura (mundo = a − φ)
  restGamma = angOf(0);
  S.tickers.add((dt, t) => {
    phi += omega * dt;
    if (ballMode !== 'spin') omega += (.35 - omega) * dt * .4;
    rotor.rotation.y = phi;
    let gam, r, y;
    if (ballMode === 'spin'){
      if (bt < 0) bt = t; const p = Math.min(1, (t - bt) / bDur);   // relógio real, não depende do FPS
      // velocidade da bola cai suavemente até parar na casa sorteada
      const e = 1 - Math.pow(1 - p, 2.4);
      gam = gammaEnd - D * (1 - e);
      const drop = Math.min(1, Math.max(0, (p - .55) / .3));
      r = TRACK_R + (POCKET_R - TRACK_R) * (drop * drop * (3 - 2 * drop));
      const bounce = drop > 0 && drop < 1 ? Math.abs(Math.sin(drop * 14)) * .12 * (1 - drop) : 0;
      y = (drop < 1 ? .1 + (1 - drop) * .12 : .06) + bounce;
      if (drop > 0 && drop < 1 && Math.random() < .08) C.tone(2400 + Math.random() * 1500, .02, 'square', .02);
      if (p >= 1){ ballMode = 'rest'; restGamma = gammaEnd; finish(); }
    } else { gam = restGamma; r = POCKET_R; y = .06; }
    if (ballMode === 'idle'){ gam = phi + 1; r = TRACK_R; y = .2; }
    const world = gam - phi;
    ball.position.set(Math.cos(world) * r, y, Math.sin(world) * r);
  });

  /* rodada */
  let resolver = null;
  function finish(){ if (resolver){ const f = resolver; resolver = null; f(); } }
  async function spin(){
    if (spinning || dead) return;
    const t = total();
    if (!t){ ui.msg.textContent = 'Coloque pelo menos uma ficha na mesa.'; return; }
    if (!C.wallet.take(t)){ C.noFunds(ui.msg); return; }
    spinning = true; ui.go.disabled = true;
    ui.table.querySelectorAll('.win').forEach(e => e.classList.remove('win'));
    ui.msg.textContent = 'Sem mais apostas!';
    const n = WHEEL[Math.floor(C.rand() * N)];
    targetIdx = WHEEL.indexOf(n);
    omega = 1.6;
    // γ = ângulo da bola relativo ao rotor; termina exatamente na casa
    const g0 = restGamma, goal = angOf(targetIdx);
    D = Math.PI * 2 * (6 + Math.floor(Math.random() * 2));
    gammaEnd = goal + Math.ceil((g0 + D - goal) / (Math.PI * 2)) * Math.PI * 2;
    D = gammaEnd - g0; bt = -1; bDur = 6.5 + Math.random();
    ballMode = 'spin';
    C.noise(1.2, .04);
    await new Promise(res => { resolver = res; });
    // pagamento (vale mesmo se o jogador saiu da tela durante o giro)
    let back = 0; for (const k in bets) back += payout(k, bets[k], n);
    back = C.r2(back);
    history.unshift(n); drawLast();
    ui.res.innerHTML = `<span style="color:${n === 0 ? '#3fd38b' : REDS.has(n) ? '#ff5a66' : 'var(--ink)'}">${n}</span><small>${n === 0 ? 'zero' : REDS.has(n) ? 'vermelho' : 'preto'}${n ? ' · ' + (n % 2 ? 'ímpar' : 'par') : ''}</small>`;
    ui.table.querySelector(`[data-k="n${n}"]`).classList.add('win');
    if (back > 0){ C.wallet.add(back); ui.msg.textContent = `Deu ${n}! Você recebe ${C.fmt(back)} (lucro de ${C.fmt(back - t)}).`; C.sndWin(back >= t * 10); }
    else { ui.msg.textContent = `Deu ${n}. Não foi dessa vez.`; C.tone(220, .3, 'sine', .05, 0, -80); }
    lastBets = { ...bets }; bets = {}; stack.length = 0; drawBets();
    spinning = false; ui.go.disabled = false;
  }
  ui.go.onclick = spin;
  drawBets(); drawLast();

  return { unmount(){ dead = true; if (spinning) finish(); S.dispose(); } };
} });
})();
