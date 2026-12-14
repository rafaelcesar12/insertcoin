/* Gatinho da Sorte 3D */
(function(){
const C = window.Casino;

// ENGINE START
const EMO = {W:'😺',C:'🪙',B:'💰',E:'🧧',L:'🏮',O:'🍊',_:''};
const PAY = {W:25, C:10, B:5, E:3, L:2, O:1};            // por linha, em múltiplos da aposta
const WEIGHTS = {W:3, C:5, B:8, E:12, L:16, O:24};
const LINES = [[[0,0],[0,1],[0,2]], [[1,0],[1,1],[1,2]], [[2,0],[2,1],[2,2]], [[0,0],[1,1],[2,2]], [[2,0],[1,1],[0,2]]];
const FEATURE_CHANCE = 1/45, FEATURE_SYM_WEIGHTS = {C:1, B:2, E:3, L:4, O:5};
const FEATURE_P_SYM = .2, FEATURE_P_WILD = .05, FULL_MULT = 10;
function pickW(rng, w){ let t = 0; for (const k in w) t += w[k]; let x = rng() * t; for (const k in w){ x -= w[k]; if (x < 0) return k; } return Object.keys(w)[0]; }
function evaluate(g){
  const wins = []; let mult = 0;
  LINES.forEach((line, i) => {
    const s = line.map(([r,c]) => g[r][c]);
    if (s.includes('_')) return;
    const base = s.find(x => x !== 'W') || 'W';
    if (s.every(x => x === base || x === 'W')){ wins.push({line:i, sym:base, pay:PAY[base]}); mult += PAY[base]; }
  });
  return {wins, mult};
}
function playRound(rng){
  if (rng() < FEATURE_CHANCE){
    const sym = pickW(rng, FEATURE_SYM_WEIGHTS);
    let g = [0,1,2].map(() => ['_','_','_']);
    const steps = [];
    for (let n = 0; n < 60; n++){
      g = g.map(row => row.map(x => { if (x !== '_') return x; const r = rng(); return r < FEATURE_P_WILD ? 'W' : r < FEATURE_P_WILD + FEATURE_P_SYM ? sym : '_'; }));
      steps.push(g);
      if (evaluate(g).mult > 0) break;
    }
    const ev = evaluate(g), full = g.every(row => row.every(x => x !== '_'));
    return {type:'feature', sym, steps, grid:g, wins:ev.wins, full, mult: ev.mult * (full ? FULL_MULT : 1)};
  }
  const g = [0,1,2].map(() => [0,1,2].map(() => pickW(rng, WEIGHTS)));
  const ev = evaluate(g);
  return {type:'normal', grid:g, wins:ev.wins, full:false, mult:ev.mult};
}
// ENGINE END
C.gatinhoEngine = { playRound };

const BETS = [0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500];

C.register({ id: 'gatinho', needs3D: true, mount(host){
  host.innerHTML = `<div class="g-wrap">
    <div class="g-canvas" style="height:clamp(380px,64vh,680px)"><div class="bigwin" hidden><div></div></div></div>
    <p class="g-msg" role="status"></p>
    <div class="deck">
      <div class="pill"><span class="lbl">Ganho</span><b class="win">0,00</b></div>
      <button class="spinbtn">GIRAR</button>
      <div class="bet"></div>
    </div>
    <div class="deck"><button class="chip-t turbo" aria-pressed="false">Turbo</button><button class="chip-t auto" aria-pressed="false">Auto 25</button></div>
    <details class="g-info"><summary>Prêmios e regras</summary>
      <ul class="paygrid">${Object.keys(PAY).map(s => `<li><span>${EMO[s].repeat(3)}</span><b>${PAY[s]}×</b></li>`).join('')}</ul>
      <ul>
        <li><strong>5 linhas:</strong> as 3 horizontais e as 2 diagonais. Cada linha paga aposta × valor da tabela.</li>
        <li><strong>😺 é curinga</strong> e substitui qualquer símbolo.</li>
        <li><strong>Patinha da Sorte:</strong> pode aparecer em qualquer giro. Só um símbolo e o curinga caem, tudo que cai fica preso, e a máquina gira de novo até sair prêmio. Tela cheia paga 10×.</li>
        <li>Barra de espaço também gira.</li>
      </ul>
    </details>
  </div>`;
  const q = s => host.querySelector(s);
  const ui = { msg: q('.g-msg'), win: q('.win'), spin: q('.spinbtn'), turbo: q('.turbo'), auto: q('.auto'), big: q('.bigwin') };
  const bet = C.betStepper(q('.bet'), BETS, 3);

  /* ---------- cena ---------- */
  const S = C.stage3D(q('.g-canvas'), { fov: 32 });
  const { THREE, scene, camera } = S;
  scene.background = new THREE.Color(0x1c070b);
  scene.fog = new THREE.Fog(0x1c070b, 16, 34);
  scene.add(new THREE.HemisphereLight(0xffe7c4, 0x3a0a10, .85));
  const key = new THREE.DirectionalLight(0xffffff, .9); key.position.set(3, 6, 7); scene.add(key);
  const warm = new THREE.PointLight(0xffb347, 1.1, 16); warm.position.set(0, 3, 4); scene.add(warm);

  const mat = {
    gold: new THREE.MeshStandardMaterial({ color: 0xf6c85a, metalness: .85, roughness: .28, emissive: 0x000000 }),
    red: new THREE.MeshStandardMaterial({ color: 0x7c0a16, metalness: .35, roughness: .38 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3b0a12, roughness: .7 }),
    white: new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: .5 }),
    black: new THREE.MeshStandardMaterial({ color: 0x241a1a, roughness: .6 }),
    pink: new THREE.MeshStandardMaterial({ color: 0xff9fb2, roughness: .6 })
  };

  /* texturas dos símbolos */
  const tex = {};
  Object.keys(EMO).forEach(s => {
    tex[s] = C.canvasTex(256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w/2, h/2, 20, w/2, h/2, w * .75);
      if (s === 'W'){ g.addColorStop(0, '#fff1b8'); g.addColorStop(1, '#f2b632'); }
      else { g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f0d9b5'); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(120,40,20,.25)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
      if (s === '_'){ ctx.fillStyle = 'rgba(160,80,40,.12)'; ctx.beginPath(); ctx.arc(w/2, h/2, 40, 0, Math.PI*2); ctx.fill(); return; }
      ctx.shadowColor = 'rgba(80,20,10,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6;
      C.drawEmoji(ctx, EMO[s], w, h, s === 'W' ? .74 : .64);
    });
  });
  const frameTex = C.canvasTex(256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 16;
    ctx.shadowColor = '#ffb000'; ctx.shadowBlur = 18; ctx.strokeRect(14, 14, w - 28, h - 28);
  });

  /* rolos */
  const reels = C.Reels3D({ cols: 3, N: 12, cellW: 1, cellH: 1, gap: .1, textures: tex, coreColor: 0x2a0b0f, randomSym: () => pickW(Math.random, WEIGHTS) });
  scene.add(reels.group);

  /* painel frontal com janela */
  const W = 4.4, H = 4.5, hw = reels.width / 2 + .06, hh = reels.height / 2 + .06;
  const shape = new THREE.Shape();
  const rr = .35, x0 = -W/2, y0 = -2.05, x1 = W/2, y1 = y0 + H;
  shape.moveTo(x0 + rr, y0); shape.lineTo(x1 - rr, y0); shape.quadraticCurveTo(x1, y0, x1, y0 + rr);
  shape.lineTo(x1, y1 - rr); shape.quadraticCurveTo(x1, y1, x1 - rr, y1); shape.lineTo(x0 + rr, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - rr); shape.lineTo(x0, y0 + rr); shape.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const hole = new THREE.Path(); hole.moveTo(-hw, -hh); hole.lineTo(hw, -hh); hole.lineTo(hw, hh); hole.lineTo(-hw, hh); hole.lineTo(-hw, -hh);
  shape.holes.push(hole);
  const panel = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 10 }), mat.red);
  panel.position.z = -.22; scene.add(panel);
  // moldura dourada da janela
  const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .16), mat.gold); m.position.set(x, y, .12); scene.add(m); };
  bar(hw * 2 + .24, .12, 0, hh + .06); bar(hw * 2 + .24, .12, 0, -hh - .06); bar(.12, hh * 2 + .12, hw + .06, 0); bar(.12, hh * 2 + .12, -hw - .06, 0);
  // borda dourada externa
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 8, 4), mat.gold); rim.scale.set(W * .72, H * .72, 1); rim.rotation.z = Math.PI / 4;
  // placa com o nome
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .42), new THREE.MeshBasicMaterial({ transparent: true, map: C.canvasTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#f6c85a'; ctx.font = '700 76px Bungee, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#5e0f16'; ctx.shadowOffsetY = 5; ctx.fillText('GATINHO DA SORTE', w/2, h/2 + 4);
  }, 1024) }));
  plate.position.set(0, -1.82, .15); scene.add(plate);
  // lâmpadas no painel
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(.06, 10, 8);
  for (let i = 0; i < 14; i++){
    const t = i / 13, m = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffd97a }));
    m.position.set(-W/2 + .3 + t * (W - .6), y1 - .2, .16); scene.add(m); bulbs.push(m);
  }

  /* gatinho da sorte */
  const cat = new THREE.Group();
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); cat.add(o); return o; };
  add(new THREE.SphereGeometry(.62, 32, 24), mat.white, 0, .55, 0, 1, .92, .85);
  add(new THREE.SphereGeometry(.55, 32, 24), mat.white, 0, 1.36, .02, 1.1, .95, .95);
  [-1, 1].forEach(s => {
    const ear = add(new THREE.ConeGeometry(.19, .34, 20), mat.white, s * .33, 1.8, 0); ear.rotation.z = -s * .38;
    const inner = add(new THREE.ConeGeometry(.11, .22, 16), mat.pink, s * .32, 1.77, .07); inner.rotation.z = -s * .38;
    const eye = add(new THREE.TorusGeometry(.075, .018, 6, 14, Math.PI), mat.black, s * .2, 1.4, .5);
    add(new THREE.SphereGeometry(.09, 16, 12), mat.pink, s * .34, 1.27, .42, 1, .6, .4);
    for (let k = -1; k <= 1; k++){ const w = add(new THREE.CylinderGeometry(.008, .008, .32, 4), mat.black, s * .42, 1.26 + k * .04, .42); w.rotation.z = Math.PI / 2 + s * k * .12; }
    add(new THREE.SphereGeometry(.16, 16, 12), mat.white, s * .28, .05, .38, 1, .6, 1);
  });
  add(new THREE.SphereGeometry(.05, 12, 10), mat.pink, 0, 1.29, .55);
  const collar = add(new THREE.TorusGeometry(.42, .06, 10, 32), mat.red, 0, 1.0, 0); collar.rotation.x = Math.PI / 2 - .15;
  add(new THREE.SphereGeometry(.1, 16, 12), mat.gold, 0, .92, .45);
  const coin = add(new THREE.CylinderGeometry(.3, .3, .06, 32), [mat.gold, new THREE.MeshStandardMaterial({ metalness: .7, roughness: .3, map: C.canvasTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#f6c85a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#a3121f'; ctx.font = '700 70px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', w/2, h/2 + 4);
  }) }), mat.gold], -.3, .62, .6);
  coin.rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(.15, 16, 12), mat.white, -.48, .62, .45);
  const arm = new THREE.Group(); arm.position.set(.5, 1.0, .1); cat.add(arm);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .55, 16), mat.white); up.position.y = .28; arm.add(up);
  const paw = new THREE.Mesh(new THREE.SphereGeometry(.18, 16, 12), mat.white); paw.position.y = .6; arm.add(paw);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), mat.pink); pad.position.set(0, .62, .15); pad.scale.z = .4; arm.add(pad);
  cat.scale.setScalar(.95); cat.position.set(0, y1 - .25, -.1); scene.add(cat);

  /* lanternas */
  const lanterns = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 2.75, 2.9, -.3);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .6, 4), mat.black); str.position.y = -.3; g.add(str);
    const body = new THREE.Mesh(new THREE.SphereGeometry(.38, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe02a2a, emissive: 0x7a0a0a, roughness: .5 }));
    body.scale.y = .8; body.position.y = -.9; g.add(body);
    [-1.2, -.6].forEach(y => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .1, 16), mat.gold); c.position.y = y; g.add(c); });
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(.02, .05, .35, 6), mat.gold); tas.position.y = -1.42; g.add(tas);
    const l = new THREE.PointLight(0xff5a3a, .6, 4); l.position.y = -.9; g.add(l);
    scene.add(g); return g;
  });

  /* chuva de moedas (instanciada) */
  const COINS = 50;
  const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .14, .03, 16), mat.gold, COINS);
  coinMesh.visible = false; scene.add(coinMesh);
  const coinState = Array.from({ length: COINS }, () => ({}));
  const dummy = new THREE.Object3D();
  let rain = 0;
  function startRain(){
    coinState.forEach(c => Object.assign(c, { x: (Math.random() - .5) * 5, y: 4 + Math.random() * 3, z: .6 + Math.random(), vy: -Math.random() * 2, rx: Math.random() * 6, rs: 4 + Math.random() * 6 }));
    rain = 3.2; coinMesh.visible = true;
  }

  /* molduras de células presas e linhas */
  const frames = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), new THREE.MeshBasicMaterial({ map: frameTex, transparent: true, depthWrite: false }));
    f.visible = false; f.userData = { r, c }; scene.add(f); frames.push(f);
  }
  let lineGroup = null, hitPlanes = [];
  function clearWins(){
    if (lineGroup){ scene.remove(lineGroup); lineGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); lineGroup = null; }
    hitPlanes.forEach(p => p.scale.set(1, 1, 1)); hitPlanes = [];
    reels.tint(null); frames.forEach(f => { f.visible = false; });
  }
  function showWins(wins){
    scene.updateMatrixWorld();
    const hit = new Set(); wins.forEach(w => LINES[w.line].forEach(([r, c]) => hit.add(r + ',' + c)));
    reels.tint((r, c) => hit.has(r + ',' + c) ? null : 0x5a4a4a);
    hitPlanes = [...hit].map(k => { const [r, c] = k.split(',').map(Number); return reels.plane(r, c); });
    lineGroup = new THREE.Group();
    wins.forEach(w => lineGroup.add(C.lineMesh(LINES[w.line].map(([r, c]) => reels.cellPos(r, c, .12)), 0xffd34d, .035)));
    scene.add(lineGroup);
  }

  /* câmera */
  const target = new THREE.Vector3(0, .75, 0);
  S.onResize = a => S.fit(a < .8 ? 5.0 : 6.6, 6.3, target, .1);
  S.onResize(S.aspect);

  /* animação contínua */
  let excite = 0, teaseGlow = 0;
  S.tickers.add((dt, t) => {
    reels.update();
    const sp = excite > 0 ? 14 : 3;
    arm.rotation.z = -.15 + Math.sin(t * sp) * (excite > 0 ? .5 : .22);
    cat.position.y = y1 - .25 + (excite > 0 ? Math.abs(Math.sin(t * 8)) * .15 : Math.sin(t * 1.6) * .02);
    cat.rotation.y = Math.sin(t * .7) * .12;
    excite = Math.max(0, excite - dt);
    lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.3 + i * 2) * .06; });
    bulbs.forEach((b, i) => b.material.color.setHex(((Math.floor(t * (busy ? 8 : 2)) + i) % 2) ? 0xffe9a8 : 0x8a5a1a));
    const pulse = 1 + Math.sin(t * 9) * .05;
    hitPlanes.forEach(p => p.scale.set(pulse, pulse, 1));
    mat.gold.emissive.setRGB(teaseGlow * .8 * (0.6 + .4 * Math.sin(t * 12)), teaseGlow * .5, 0);
    frames.forEach(f => { if (f.visible){ const p = reels.cellPos(f.userData.r, f.userData.c, .05); f.position.copy(p); } });
    if (rain > 0){
      rain -= dt;
      coinState.forEach((c, i) => {
        c.vy -= 9 * dt; c.y += c.vy * dt; c.rx += c.rs * dt;
        dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, c.rx * .5, 0); dummy.updateMatrix(); coinMesh.setMatrixAt(i, dummy.matrix);
      });
      coinMesh.instanceMatrix.needsUpdate = true;
      if (rain <= 0) coinMesh.visible = false;
    }
  });

  /* ---------- jogo ---------- */
  let busy = false, autoLeft = 0, turbo = false, dead = false;
  const draw = () => {
    ui.spin.disabled = busy && !autoLeft;
    ui.turbo.setAttribute('aria-pressed', turbo);
    ui.auto.setAttribute('aria-pressed', autoLeft > 0);
    ui.auto.textContent = autoLeft > 0 ? `Parar (${autoLeft})` : 'Auto 25';
    bet.lock(busy);
  };
  const cols = g => [0, 1, 2].map(c => [g[0][c], g[1][c], g[2][c]]);

  async function featureStep(prev, next, sym){
    const dur = turbo ? 300 : 700, pool = [sym, 'W', '_', '_'], t0 = performance.now();
    const cells = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (prev[r][c] === '_') cells.push([r, c, reels.plane(r, c)]);
    while (performance.now() - t0 < dur){
      cells.forEach(([, , p]) => { reels.setSym(p, pool[Math.floor(Math.random() * pool.length)]); });
      await C.wait(80);
    }
    cells.forEach(([r, c, p]) => reels.setSym(p, next[r][c]));
    frames.forEach(f => { f.visible = next[f.userData.r][f.userData.c] !== '_'; });
    C.tone(next.flat().filter(x => x !== '_').length * 70 + 200, .1, 'square', .04);
    await C.wait(turbo ? 120 : 280);
  }

  async function spin(){
    if (busy || dead) return;
    const b = bet.value;
    if (!C.wallet.take(b)){ C.noFunds(ui.msg); autoLeft = 0; draw(); return; }
    busy = true; clearWins(); ui.msg.textContent = ''; ui.win.textContent = C.fmt(0); draw();
    const res = playRound(C.rand);
    const base = turbo ? 500 : 1150, stag = turbo ? 140 : 380;
    if (res.type === 'normal'){
      const g = res.grid;
      const tease = !turbo && LINES.some(l => { const a = g[l[0][0]][0], bb = g[l[1][0]][1]; return a === bb || a === 'W' || bb === 'W'; }) && Math.random() < .5;
      const cs = cols(g);
      await Promise.all([0, 1, 2].map(c => {
        const d = base + c * stag + (c === 2 && tease ? 1500 : 0);
        if (c === 2 && tease) setTimeout(() => { teaseGlow = 1; [330, 392, 466, 523].forEach((f, i) => C.tone(f, .25, 'sine', .05, i * .25)); }, base + stag);
        return reels.spin(c, cs[c], d).then(() => C.tone(220 + c * 60, .08, 'square', .04));
      }));
      teaseGlow = 0;
    } else {
      await Promise.all([0, 1, 2].map(c => reels.spin(c, ['_', '_', '_'], base * .8 + c * stag * .5, 2)));
      ui.msg.textContent = `Patinha da Sorte! Só ${EMO[res.sym]} e 😺 caem agora.`;
      excite = 2; [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => C.tone(f, .14, 'triangle', .07, i * .08));
      await C.wait(turbo ? 500 : 1400);
      let prev = [0, 1, 2].map(() => ['_', '_', '_']);
      for (const g of res.steps){ if (dead) break; await featureStep(prev, g, res.sym); prev = g; }
    }
    const win = C.r2(res.mult * b);
    if (dead){ if (win > 0) C.wallet.add(win); return; } // saiu no meio do giro: o prêmio vale do mesmo jeito
    if (res.wins.length){
      frames.forEach(f => { f.visible = false; });
      showWins(res.wins);
      const big = res.mult >= 10;
      C.sndWin(big); excite = big ? 3 : 1.2;
      C.wallet.add(win);
      ui.msg.textContent = res.full ? 'Tela cheia! Prêmio × 10' : res.wins.map(w => `${EMO[w.sym]} ${w.pay}×`).join(' + ');
      if (big){
        startRain();
        ui.big.firstElementChild.innerHTML = `${res.mult >= 50 ? 'PRÊMIO ÉPICO' : res.mult >= 25 ? 'SUPER PRÊMIO' : 'GRANDE PRÊMIO'}<small>${C.fmt(win)}</small>`;
        ui.big.hidden = false; await C.wait(turbo ? 1200 : 2600); ui.big.hidden = true;
      }
      await C.countUp(ui.win, win, turbo ? 200 : 600);
    }
    busy = false; draw();
    if (autoLeft > 0){
      autoLeft--; draw();
      if (autoLeft > 0){ await C.wait(res.wins.length ? (turbo ? 500 : 1100) : (turbo ? 150 : 350)); if (autoLeft > 0 && !dead) spin(); }
    }
  }
  ui.spin.onclick = () => { if (autoLeft){ autoLeft = 0; draw(); return; } spin(); };
  ui.turbo.onclick = () => { turbo = !turbo; draw(); };
  ui.auto.onclick = () => { if (autoLeft){ autoLeft = 0; draw(); return; } autoLeft = 25; draw(); if (!busy) spin(); };
  const onKey = e => {
    if (e.code === 'Space' && !e.repeat && !['BUTTON', 'SUMMARY', 'INPUT', 'A'].includes(document.activeElement.tagName)){ e.preventDefault(); spin(); }
  };
  document.addEventListener('keydown', onKey);
  draw();

  return { unmount(){ dead = true; autoLeft = 0; document.removeEventListener('keydown', onKey); S.dispose(); } };
} });
})();
