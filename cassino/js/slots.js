/* Slots: caça-níquel clássico 5×3 em 3D, com alavanca */
(function(){
const C = window.Casino;

// ENGINE START
const SY = ['WI','S7','DI','BA','BE','GR','OR','LE','CH'];
const SW = {WI:3, S7:2, DI:3, BA:4, BE:5, GR:6, OR:7, LE:8, CH:9};
const SPAY = {                                       // múltiplos da aposta por linha
  WI:{3:25,4:100,5:500}, S7:{3:50,4:200,5:1000}, DI:{3:30,4:120,5:500}, BA:{3:20,4:80,5:250},
  BE:{3:15,4:50,5:150}, GR:{3:10,4:30,5:100}, OR:{3:6,4:20,5:60}, LE:{3:5,4:15,5:50}, CH:{2:2,3:5,4:15,5:40}
};
const SLINES = [[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1]];
function sPick(rng){ let t = 0; for (const k in SW) t += SW[k]; let x = rng() * t; for (const k in SW){ x -= SW[k]; if (x < 0) return k; } return 'CH'; }
function sEval(g){                                   // g[linha][coluna]
  const wins = []; let mult = 0;
  SLINES.forEach((L, li) => {
    const s = L.map((r, c) => g[r][c]);
    let w = 0; while (w < 5 && s[w] === 'WI') w++;
    const base = s.find(x => x !== 'WI');
    let n = 0; if (base) while (n < 5 && (s[n] === base || s[n] === 'WI')) n++;
    const pb = base && SPAY[base][n] || 0, pw = SPAY.WI[w] || 0;
    if (pb || pw){
      const useW = pw > pb, pay = Math.max(pb, pw);
      wins.push({ line: li, sym: useW ? 'WI' : base, count: useW ? w : n, pay });
      mult += pay;
    }
  });
  return { wins, mult: mult / SLINES.length };      // em múltiplos da aposta total
}
function sRound(rng){ const g = [0,1,2].map(() => [0,1,2,3,4].map(() => sPick(rng))); return { grid: g, ...sEval(g) }; }
// ENGINE END
C.slotsEngine = { sRound };

const NAME = { WI:'Estrela (curinga)', S7:'Sete', DI:'Diamante', BA:'BAR', BE:'Sino', GR:'Uva', OR:'Laranja', LE:'Limão', CH:'Cereja' };
const EM = { WI:'⭐', DI:'💎', BE:'🔔', GR:'🍇', OR:'🍊', LE:'🍋', CH:'🍒' };
const BETS = [0.9, 1.8, 4.5, 9, 18, 45, 90, 180, 450, 900];
const LINE_COLORS = [0xffd34d, 0xff5a66, 0x4cc9f0, 0x7bff8a, 0xff9f1c, 0xd17bff, 0x6cf0d2, 0xffffff, 0xff7bc8];

C.register({ id: 'slots', needs3D: true, mount(host){
  host.innerHTML = `<div class="g-wrap">
    <div class="g-canvas" style="height:clamp(380px,66vh,700px)"><div class="bigwin" hidden><div></div></div></div>
    <p class="g-msg" role="status">Puxe a alavanca ou toque em GIRAR.</p>
    <div class="deck">
      <div class="pill"><span class="lbl">Ganho</span><b class="win">0,00</b></div>
      <button class="spinbtn">GIRAR</button>
      <div class="bet"></div>
    </div>
    <div class="deck"><button class="chip-t turbo" aria-pressed="false">Turbo</button><button class="chip-t auto" aria-pressed="false">Auto 25</button></div>
    <details class="g-info"><summary>Tabela de prêmios (por linha)</summary>
      <ul class="paygrid">${SY.map(s => `<li><span>${NAME[s]}</span><b>${Object.entries(SPAY[s]).map(([k, v]) => `${k}× ${v}`).join(' · ')}</b></li>`).join('')}</ul>
      <ul><li><strong>9 linhas</strong>: a aposta total é dividida igualmente entre elas.</li>
      <li>Os símbolos contam da esquerda para a direita, a partir do primeiro rolo.</li>
      <li><strong>⭐ é curinga</strong> e substitui qualquer símbolo. A cereja já paga com duas.</li></ul>
    </details>
  </div>`;
  const q = s => host.querySelector(s);
  const ui = { msg: q('.g-msg'), win: q('.win'), spin: q('.spinbtn'), turbo: q('.turbo'), auto: q('.auto'), big: q('.bigwin'), box: q('.g-canvas') };
  const bet = C.betStepper(q('.bet'), BETS, 3);

  const S = C.stage3D(ui.box, { fov: 30 });
  const { THREE, scene, camera } = S;
  scene.background = new THREE.Color(0x0d1233);
  scene.fog = new THREE.Fog(0x0d1233, 18, 40);
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a0d20, .8));
  const key = new THREE.DirectionalLight(0xffffff, 1); key.position.set(4, 6, 8); scene.add(key);
  const rimL = new THREE.PointLight(0x6c8cff, 1.2, 20); rimL.position.set(-6, 3, 2); scene.add(rimL);

  /* texturas */
  const tex = {};
  SY.forEach(s => {
    tex[s] = C.canvasTex(256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9e9f0'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#e2e2ea');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(w, 1); ctx.moveTo(0, h - 1); ctx.lineTo(w, h - 1); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (s === 'S7'){
        ctx.font = '900 190px Bungee, Impact, sans-serif'; ctx.lineWidth = 14; ctx.strokeStyle = '#f6c85a'; ctx.strokeText('7', w/2, h/2 + 12);
        ctx.fillStyle = '#d8202f'; ctx.fillText('7', w/2, h/2 + 12);
      } else if (s === 'BA'){
        ctx.fillStyle = '#16121a'; ctx.fillRect(24, 82, w - 48, 92); ctx.strokeStyle = '#f6c85a'; ctx.lineWidth = 6; ctx.strokeRect(24, 82, w - 48, 92);
        ctx.fillStyle = '#fff'; ctx.font = '72px Bungee, Impact, sans-serif'; ctx.fillText('BAR', w/2, h/2 + 6);
      } else {
        ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
        C.drawEmoji(ctx, EM[s], w, h, s === 'WI' ? .6 : .66);
        if (s === 'WI'){ ctx.shadowBlur = 0; ctx.fillStyle = '#7a3fb0'; ctx.font = '40px Bungee, Impact, sans-serif'; ctx.fillText('WILD', w/2, h - 30); }
      }
    });
  });

  const reels = C.Reels3D({ cols: 5, N: 14, cellW: .9, cellH: .85, gap: .07, textures: tex, coreColor: 0xdddde6, randomSym: () => sPick(Math.random) });
  scene.add(reels.group);

  /* gabinete */
  const paint = new THREE.MeshStandardMaterial({ color: 0x8c0c1c, metalness: .6, roughness: .3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e8f0, metalness: 1, roughness: .18 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: .6 });
  const W = 6.0, hw = reels.width / 2 + .08, hh = reels.height / 2 + .08;
  const yb = -3.3, yt = 2.4;
  const shape = new THREE.Shape(); shape.moveTo(-W/2, yb); shape.lineTo(W/2, yb); shape.lineTo(W/2, yt); shape.lineTo(-W/2, yt); shape.lineTo(-W/2, yb);
  const hole = new THREE.Path(); hole.moveTo(-hw, -hh); hole.lineTo(hw, -hh); hole.lineTo(hw, hh); hole.lineTo(-hw, hh); hole.lineTo(-hw, -hh); shape.holes.push(hole);
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .25, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4 }), paint);
  front.position.z = -.2; scene.add(front);
  // corpo oco (laterais, topo, base e fundo) para os rolos caberem dentro
  const sideD = reels.R * 2 + .6, zc = -.2 - sideD / 2, hgt = yt - yb;
  [[.12, hgt, sideD, -W/2 + .06, (yt + yb) / 2], [.12, hgt, sideD, W/2 - .06, (yt + yb) / 2], [W, .12, sideD, 0, yt - .06], [W, .12, sideD, 0, yb + .06]]
    .forEach(([w, h, d, x, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paint); m.position.set(x, y, zc); scene.add(m); });
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, hgt, .1), darkM); back.position.set(0, (yt + yb) / 2, -.2 - sideD); scene.add(back);
  // moldura cromada da janela
  const bar = (w, h, x, y, z = .12) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), chrome); m.position.set(x, y, z); scene.add(m); return m; };
  bar(hw * 2 + .2, .1, 0, hh + .05); bar(hw * 2 + .2, .1, 0, -hh - .05); bar(.1, hh * 2 + .1, hw + .05, 0); bar(.1, hh * 2 + .1, -hw - .05, 0);
  // vidro com reflexo
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hh * 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .06, metalness: 1, roughness: 0 }));
  glass.position.z = .1; scene.add(glass);
  // letreiro
  const signTex = C.canvasTex(256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1060'); g.addColorStop(1, '#120a30'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.font = '150px Bungee, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ffcf3a'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffe07a'; ctx.fillText('SLOTS', w/2, h/2 + 10);
    ctx.shadowBlur = 0; ctx.lineWidth = 4; ctx.strokeStyle = '#d8202f'; ctx.strokeText('SLOTS', w/2, h/2 + 10);
  }, 1024);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(W - .4, 1.5, .5), [darkM, darkM, darkM, darkM, new THREE.MeshBasicMaterial({ map: signTex }), darkM]);
  sign.position.set(0, yt + .8, -.35); scene.add(sign);
  const signRim = new THREE.Mesh(new THREE.BoxGeometry(W - .2, 1.7, .4), chrome); signRim.position.set(0, yt + .8, -.45); scene.add(signRim);
  const bulbs = [];
  const bg = new THREE.SphereGeometry(.07, 12, 8);
  for (let i = 0; i < 18; i++){
    const t = i / 17;
    [[-W/2 + .4 + t * (W - .8), yt + 1.62], [-W/2 + .4 + t * (W - .8), yt - .02]].forEach(([x, y]) => {
      const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffe07a })); m.position.set(x, y, -.05); scene.add(m); bulbs.push(m);
    });
  }
  // painel inferior: botões decorativos e bandeja
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W - .2, .5, 1.1), chrome); deck.position.set(0, -2.0, .35); deck.rotation.x = -.35; scene.add(deck);
  const btnCols = [0xff4d5a, 0xffc93a, 0x4cd97b, 0x4cc9f0, 0xffffff];
  const deckBtns = btnCols.map((c, i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .1, 20), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25, roughness: .3 }));
    b.position.set(-1.6 + i * .8, -1.72, .55); b.rotation.x = -.35 + Math.PI / 2 - Math.PI / 2; scene.add(b); return b;
  });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(2.4, .5, .6), darkM); tray.position.set(0, -2.85, .2); scene.add(tray);
  // alavanca
  const lever = new THREE.Group(); lever.position.set(W/2 + .35, -.2, -.7); scene.add(lever);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .4, 24), chrome); hub.rotation.z = Math.PI / 2; lever.add(hub);
  const armG = new THREE.Group(); armG.position.x = .22; lever.add(armG);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.3, 16), chrome); rod.position.y = 1.15; armG.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe0202f, roughness: .25, metalness: .2 })); knob.position.y = 2.35; armG.add(knob);

  /* câmera */
  const target = new THREE.Vector3(.2, .2, 0);
  S.onResize = a => S.fit(a < .8 ? 5.6 : 7.4, 7.0, target, .06);
  S.onResize(S.aspect);

  /* linhas e destaque */
  let lineGroup = null, hitPlanes = [], pulling = 0;
  function clearWins(){
    if (lineGroup){ scene.remove(lineGroup); lineGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); lineGroup = null; }
    hitPlanes.forEach(p => p.scale.set(1, 1, 1)); hitPlanes = []; reels.tint(null);
  }
  function showWins(wins){
    scene.updateMatrixWorld();
    const hit = new Set();
    lineGroup = new THREE.Group();
    wins.forEach(w => {
      const L = SLINES[w.line];
      for (let c = 0; c < w.count; c++) hit.add(L[c] + ',' + c);
      lineGroup.add(C.lineMesh(L.map((r, c) => reels.cellPos(r, c, .14 + w.line * .004)), LINE_COLORS[w.line], .028));
    });
    reels.tint((r, c) => hit.has(r + ',' + c) ? null : 0x55556a);
    hitPlanes = [...hit].map(k => { const [r, c] = k.split(',').map(Number); return reels.plane(r, c); });
    scene.add(lineGroup);
  }

  let busy = false, autoLeft = 0, turbo = false, dead = false;
  S.tickers.add((dt, t) => {
    reels.update();
    bulbs.forEach((b, i) => b.material.color.setHex(((Math.floor(t * (busy ? 10 : 2.5)) + i) % 3) ? 0xffe07a : 0x6a4a10));
    deckBtns.forEach((b, i) => { b.material.emissiveIntensity = busy && (Math.floor(t * 6) % 5 === i) ? 1 : .25; });
    if (pulling > 0){ pulling = Math.max(0, pulling - dt * 2.2); }
    const p = pulling > .5 ? (1 - pulling) * 2 : pulling * 2; // 0→1→0
    armG.rotation.x = p * 1.05;
    const pulse = 1 + Math.sin(t * 9) * .05; hitPlanes.forEach(pl => pl.scale.set(pulse, pulse, 1));
  });

  /* clique na alavanca */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const onDown = e => {
    const r = S.renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    if (ray.intersectObjects([knob, rod, hub], false).length) spin();
  };
  S.renderer.domElement.addEventListener('pointerdown', onDown);

  const draw = () => {
    ui.spin.disabled = busy && !autoLeft;
    ui.turbo.setAttribute('aria-pressed', turbo);
    ui.auto.setAttribute('aria-pressed', autoLeft > 0);
    ui.auto.textContent = autoLeft > 0 ? `Parar (${autoLeft})` : 'Auto 25';
    bet.lock(busy);
  };

  async function spin(){
    if (busy || dead) return;
    const b = bet.value;
    if (!C.wallet.take(b)){ C.noFunds(ui.msg); autoLeft = 0; draw(); return; }
    busy = true; clearWins(); ui.msg.textContent = ''; ui.win.textContent = C.fmt(0); draw();
    pulling = 1; C.tone(140, .25, 'sawtooth', .04, 0, -40); C.noise(.25, .05);
    const res = sRound(C.rand);
    const base = turbo ? 450 : 1000, stag = turbo ? 110 : 260;
    // suspense no último rolo quando os 4 primeiros podem dar 5 iguais
    const g = res.grid;
    const tease = !turbo && SLINES.some(L => { const s = L.slice(0, 4).map((r, c) => g[r][c]); const bse = s.find(x => x !== 'WI') || 'WI'; return s.every(x => x === bse || x === 'WI') && ['S7', 'DI', 'BA', 'WI'].includes(bse); });
    await C.wait(turbo ? 80 : 220);
    await Promise.all([0, 1, 2, 3, 4].map(c => {
      const col = [g[0][c], g[1][c], g[2][c]];
      const d = base + c * stag + (c === 4 && tease ? 1600 : 0);
      if (c === 4 && tease) setTimeout(() => { ui.msg.textContent = 'Será?…'; [330, 392, 466, 523, 587].forEach((f, i) => C.tone(f, .22, 'sine', .05, i * .25)); }, base + 3 * stag);
      return reels.spin(c, col, d, 3).then(() => C.tone(260 + c * 40, .07, 'square', .04));
    }));
    const win = C.r2(res.mult * b);
    if (dead){ if (win > 0) C.wallet.add(win); return; } // saiu no meio do giro: o prêmio vale do mesmo jeito
    if (win > 0){
      showWins(res.wins);
      C.wallet.add(win);
      const big = res.mult >= 15;
      C.sndWin(big);
      ui.msg.textContent = res.wins.map(w => `${w.count}× ${NAME[w.sym]}`).join(' · ');
      if (big){
        ui.big.firstElementChild.innerHTML = `${res.mult >= 60 ? 'JACKPOT!' : res.mult >= 30 ? 'MEGA PRÊMIO' : 'GRANDE PRÊMIO'}<small>${C.fmt(win)}</small>`;
        ui.big.hidden = false; await C.wait(turbo ? 1200 : 2600); ui.big.hidden = true;
      }
      await C.countUp(ui.win, win, turbo ? 200 : 600);
    } else ui.msg.textContent = '';
    busy = false; draw();
    if (autoLeft > 0){
      autoLeft--; draw();
      if (autoLeft > 0){ await C.wait(win ? (turbo ? 500 : 1200) : (turbo ? 150 : 350)); if (autoLeft > 0 && !dead) spin(); }
    }
  }
  ui.spin.onclick = () => { if (autoLeft){ autoLeft = 0; draw(); return; } spin(); };
  ui.turbo.onclick = () => { turbo = !turbo; draw(); };
  ui.auto.onclick = () => { if (autoLeft){ autoLeft = 0; draw(); return; } autoLeft = 25; draw(); if (!busy) spin(); };
  const onKey = e => { if (e.code === 'Space' && !e.repeat && !['BUTTON', 'SUMMARY', 'INPUT', 'A'].includes(document.activeElement.tagName)){ e.preventDefault(); spin(); } };
  document.addEventListener('keydown', onKey);
  draw();
  return { unmount(){ dead = true; autoLeft = 0; document.removeEventListener('keydown', onKey); S.renderer.domElement.removeEventListener('pointerdown', onDown); S.dispose(); } };
} });
})();
