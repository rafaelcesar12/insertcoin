/* Rocketz: jogo do foguete (crash) em 2D */
(function(){
const C = window.Casino;

// ENGINE START
const HOUSE = 0.97;                       // retorno teórico de 97%
const GROWTH = 0.085;                     // multiplicador = e^(GROWTH·segundos)
function crashPoint(u){                   // u uniforme em [0,1)
  const x = Math.floor(100 * HOUSE / (1 - u)) / 100;
  return Math.max(1, x);
}
const multAt = s => Math.exp(GROWTH * s);
const timeFor = m => Math.log(m) / GROWTH;
// ENGINE END
C.rocketEngine = { crashPoint, multAt, timeFor };

const BETS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];
const WAIT_S = 6;

C.register({ id: 'rocketz', mount(host){
  host.innerHTML = `<div class="g-wrap">
    <div class="rk-hist" aria-label="Últimas rodadas"></div>
    <div class="g-canvas" style="height:clamp(320px,56vh,600px);background:#070b24"><canvas></canvas></div>
    <p class="g-msg" role="status"></p>
    <div class="deck">
      <div class="bet"></div>
      <div class="stepper rk-auto"><div><span class="lbl"><label for="rkAuto">Saque automático</label></span>
        <input id="rkAuto" type="number" min="1.01" step="0.01" placeholder="desligado" inputmode="decimal"></div></div>
      <button class="rk-btn" type="button">APOSTAR</button>
    </div>
    <details class="g-info"><summary>Como funciona</summary><ul>
      <li>Antes de cada voo há alguns segundos para <strong>apostar</strong>.</li>
      <li>O foguete decola e o multiplicador sobe: 1,00×, 1,50×, 2,00×… Aperte <strong>Sacar</strong> para receber aposta × multiplicador.</li>
      <li>Ele pode explodir a qualquer momento, até em 1,00×. Se explodir antes do seu saque, a aposta é perdida.</li>
      <li><strong>Saque automático:</strong> digite um multiplicador (ex.: 2) e o saque acontece sozinho quando ele chegar lá.</li>
      <li>O ponto de explosão é sorteado antes da decolagem. Em média o jogo devolve 97% do que é apostado.</li>
    </ul></details>
  </div>`;
  const q = s => host.querySelector(s);
  if (!document.getElementById('rk-css')){
    const st = document.createElement('style'); st.id = 'rk-css';
    st.textContent = `.rk-hist{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}
      .rk-hist span{flex:none;font-weight:700;font-variant-numeric:tabular-nums;font-size:14px;padding:4px 10px;border-radius:999px;background:var(--panel);border:1px solid var(--line)}
      .rk-hist .lo{color:#ff6b81}.rk-hist .mid{color:#7bdff2}.rk-hist .hi{color:#f6c85a}
      .rk-auto input{width:110px;background:transparent;border:0;text-align:center;font-size:18px;font-weight:700;padding:4px 0;min-height:36px}
      .rk-btn{min-width:200px;min-height:64px;border-radius:16px;border:0;font-family:var(--display);font-size:19px;color:#fff;background:#1c8f5f;box-shadow:0 4px 0 #0d5236}
      .rk-btn.cash{background:#f6a33a;color:#3a2205;box-shadow:0 4px 0 #a96513}
      .rk-btn.cancel{background:#6b3b72;box-shadow:0 4px 0 #3c1f40}
      .rk-btn:disabled{filter:saturate(.3) brightness(.7);cursor:default}`;
    document.head.appendChild(st);
  }
  const ui = { hist: q('.rk-hist'), msg: q('.g-msg'), btn: q('.rk-btn'), auto: q('#rkAuto'), cv: q('canvas'), box: q('.g-canvas') };
  const bet = C.betStepper(q('.bet'), BETS, 3);
  const ctx = ui.cv.getContext('2d');

  /* estado */
  let phase = 'wait', phaseT = 0, crash = 1, flyT = 0, mult = 1, phaseStart = performance.now(), flyStart = 0;
  let myBet = 0, queued = 0, cashedAt = 0, autoAt = 0;
  const history = [];
  const stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.6 + .3, p: Math.random() * .8 + .2 }));
  const smoke = [], sparks = [];
  let dead = false, raf = 0, last = performance.now(), W = 0, H = 0, dpr = 1;

  function resize(){
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = ui.box.clientWidth; H = ui.box.clientHeight;
    ui.cv.width = W * dpr; ui.cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = new ResizeObserver(resize); ro.observe(ui.box); resize();

  function drawHist(){
    ui.hist.innerHTML = history.slice(0, 20).map(m => `<span class="${m < 2 ? 'lo' : m < 10 ? 'mid' : 'hi'}">${C.fmt(m)}×</span>`).join('') || '<span>Sem rodadas ainda</span>';
  }
  function drawBtn(){
    const b = ui.btn; b.disabled = false; b.className = 'rk-btn';
    if (phase === 'wait'){
      if (myBet){ b.textContent = `CANCELAR ${C.fmt(myBet)}`; b.classList.add('cancel'); }
      else b.textContent = 'APOSTAR';
    } else if (phase === 'fly'){
      if (myBet && !cashedAt){ b.textContent = `SACAR ${C.fmt(myBet * mult)}`; b.classList.add('cash'); }
      else if (queued){ b.textContent = `CANCELAR PRÓXIMA`; b.classList.add('cancel'); }
      else b.textContent = 'APOSTAR NA PRÓXIMA';
    } else {
      b.textContent = queued ? 'CANCELAR PRÓXIMA' : 'APOSTAR NA PRÓXIMA';
      if (queued) b.classList.add('cancel');
    }
    bet.lock(!!myBet && phase !== 'crash');
  }
  ui.btn.onclick = () => {
    C.sndClick();
    if (phase === 'wait'){
      if (myBet){ C.wallet.add(myBet); myBet = 0; ui.msg.textContent = 'Aposta cancelada.'; }
      else if (C.wallet.take(bet.value)){ myBet = bet.value; ui.msg.textContent = `Aposta de ${C.fmt(myBet)} feita. Boa viagem!`; }
      else C.noFunds(ui.msg);
    } else if (phase === 'fly' && myBet && !cashedAt){ cashOut(); }
    else { queued = queued ? 0 : bet.value; ui.msg.textContent = queued ? 'Você entra no próximo voo.' : ''; }
    drawBtn();
  };
  function cashOut(){
    cashedAt = mult;
    const win = C.r2(myBet * mult);
    C.wallet.add(win);
    ui.msg.textContent = `Sacou em ${C.fmt(mult)}×: +${C.fmt(win)}`;
    C.sndWin(mult >= 5);
    drawBtn();
  }
  function startWait(){
    phase = 'wait'; phaseT = 0; phaseStart = performance.now(); cashedAt = 0; myBet = 0; mult = 1; smoke.length = 0;
    if (queued){
      if (C.wallet.take(queued)){ myBet = queued; ui.msg.textContent = `Aposta de ${C.fmt(myBet)} feita.`; }
      else C.noFunds(ui.msg);
      queued = 0;
    }
    drawBtn();
  }
  function startFly(){
    phase = 'fly'; flyT = 0; mult = 1; flyStart = performance.now();
    crash = crashPoint(C.rand());
    const a = parseFloat(String(ui.auto.value).replace(',', '.'));
    autoAt = isFinite(a) && a >= 1.01 ? a : 0;
    C.tone(120, .6, 'sawtooth', .04, 0, 200);
    drawBtn();
  }
  function doCrash(){
    phase = 'crash'; phaseT = 0; phaseStart = performance.now(); mult = crash;
    history.unshift(crash); drawHist();
    C.noise(.6, .12); C.tone(160, .5, 'sawtooth', .05, 0, -120);
    for (let i = 0; i < 60; i++){ const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 220; sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 }); }
    if (myBet && !cashedAt) ui.msg.textContent = `Explodiu em ${C.fmt(crash)}×. Você perdeu ${C.fmt(myBet)}.`;
    else if (!myBet) ui.msg.textContent = `Explodiu em ${C.fmt(crash)}×.`;
    drawBtn();
  }

  /* desenho */
  function rocketPos(m){
    // escala dinâmica: eixo x = tempo, eixo y = multiplicador
    const tMax = Math.max(8, flyT * 1.15), mMax = Math.max(2, m * 1.25);
    const padL = 46, padB = 34, padT = 24, padR = 40;
    const X = t => padL + (W - padL - padR) * (t / tMax);
    const Y = mm => H - padB - (H - padB - padT) * ((mm - 1) / (mMax - 1));
    return { X, Y, tMax, mMax, padL, padB };
  }
  function frame(now){
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    phaseT = (now - phaseStart) / 1000;
    if (phase === 'wait' && phaseT >= WAIT_S) startFly();
    else if (phase === 'fly'){
      flyT = (now - flyStart) / 1000; mult = multAt(flyT);
      if (autoAt && myBet && !cashedAt && mult >= autoAt && autoAt <= crash){ mult = autoAt; cashOut(); }
      if (mult >= crash){ doCrash(); }
      else if (myBet && !cashedAt) ui.btn.textContent = `SACAR ${C.fmt(myBet * mult)}`;
    } else if (phase === 'crash' && phaseT >= 3) startWait();

    // céu
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const k = phase === 'fly' ? Math.min(1, Math.log(mult) / 3) : phase === 'crash' ? Math.min(1, Math.log(crash) / 3) : 0;
    g.addColorStop(0, `rgb(${7 + 10 * k},${11 - 4 * k},${36 + 20 * k})`); g.addColorStop(1, '#141a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const speed = phase === 'fly' ? 30 + mult * 6 : 6;
    stars.forEach(s => {
      s.x -= speed * s.p * dt / W * 3; if (s.x < 0){ s.x += 1; s.y = Math.random(); }
      ctx.fillStyle = `rgba(255,255,255,${.3 + s.p * .6})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
    });

    const m = phase === 'wait' ? 1 : mult;
    const P = rocketPos(m);
    // grade
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = '12px Fredoka, sans-serif'; ctx.lineWidth = 1;
    const stepM = P.mMax > 50 ? 20 : P.mMax > 20 ? 5 : P.mMax > 6 ? 1 : .5;
    for (let mm = 1; mm <= P.mMax; mm += stepM){
      const y = P.Y(mm); ctx.beginPath(); ctx.moveTo(P.padL, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(C.fmt(mm).replace(/,00$/, '') + '×', P.padL - 6, y + 4);
    }
    for (let s = 0; s <= P.tMax; s += P.tMax > 30 ? 10 : 2){
      const x = P.X(s); ctx.textAlign = 'center'; ctx.fillText(s + 's', x, H - 12);
    }

    if (phase !== 'wait'){
      const tEnd = phase === 'fly' ? flyT : timeFor(crash);
      // curva
      ctx.beginPath();
      for (let i = 0; i <= 60; i++){ const t = tEnd * i / 60, x = P.X(t), y = P.Y(multAt(t)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      const ex = P.X(tEnd), ey = P.Y(multAt(tEnd));
      ctx.strokeStyle = phase === 'crash' ? '#ff4d6d' : '#ff6b81'; ctx.lineWidth = 4; ctx.stroke();
      ctx.lineTo(ex, H - P.padB); ctx.lineTo(P.padL, H - P.padB); ctx.closePath();
      ctx.fillStyle = 'rgba(255,77,109,.16)'; ctx.fill();
      // ângulo da curva
      const t2 = Math.max(0, tEnd - .15), ang = Math.atan2(P.Y(multAt(tEnd)) - P.Y(multAt(t2)), P.X(tEnd) - P.X(t2));
      if (phase === 'fly'){
        if (Math.random() < .9) smoke.push({ x: ex - Math.cos(ang) * 22, y: ey - Math.sin(ang) * 22, r: 4, life: 1 });
        drawRocket(ex, ey, ang + Math.PI / 2);
      } else {
        sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; s.life -= dt * .8; });
        for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
        sparks.forEach(s => { ctx.fillStyle = `rgba(255,${150 + Math.random() * 100 | 0},60,${s.life})`; ctx.beginPath(); ctx.arc(ex + s.x, ey + s.y, 2.5, 0, 7); ctx.fill(); });
        const r = Math.min(60, phaseT * 160);
        const gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, r);
        gr.addColorStop(0, `rgba(255,230,140,${Math.max(0, 1 - phaseT)})`); gr.addColorStop(1, 'rgba(255,80,40,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
      }
      if (cashedAt){
        const cx = P.X(timeFor(cashedAt)), cy = P.Y(cashedAt);
        ctx.fillStyle = '#f6c85a'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
        ctx.font = '700 13px Fredoka, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('saque ' + C.fmt(cashedAt) + '×', cx + 9, cy - 8);
      }
    } else {
      drawRocket(P.X(0) + 4, P.Y(1) - 22, Math.PI / 4);
    }
    smoke.forEach(s => { s.life -= dt * 1.2; s.r += dt * 18; s.y += dt * 10; });
    for (let i = smoke.length - 1; i >= 0; i--) if (smoke[i].life <= 0) smoke.splice(i, 1);
    smoke.forEach(s => { ctx.fillStyle = `rgba(200,200,230,${s.life * .25})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); });

    // texto central
    ctx.textAlign = 'center';
    if (phase === 'wait'){
      const left = Math.max(0, WAIT_S - phaseT);
      ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.min(22, W / 20)}px Fredoka, sans-serif`;
      ctx.fillText('Próximo voo em', W / 2, H * .36);
      ctx.font = `${Math.min(64, W / 8)}px Bungee, Impact, sans-serif`; ctx.fillStyle = '#f6c85a';
      ctx.fillText(left.toFixed(1).replace('.', ',') + 's', W / 2, H * .36 + Math.min(64, W / 8) + 4);
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(W * .25, H * .58, W * .5, 6);
      ctx.fillStyle = '#f6c85a'; ctx.fillRect(W * .25, H * .58, W * .5 * (left / WAIT_S), 6);
    } else {
      const size = Math.min(84, W / 6);
      ctx.font = `${size}px Bungee, Impact, sans-serif`;
      ctx.fillStyle = phase === 'crash' ? '#ff4d6d' : '#fff';
      ctx.fillText(C.fmt(m) + '×', W / 2, H * .32);
      if (phase === 'crash'){ ctx.font = `700 ${Math.min(24, W / 18)}px Fredoka, sans-serif`; ctx.fillText('EXPLODIU!', W / 2, H * .32 + 36); }
    }
  }
  function drawRocket(x, y, rot){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const fl = 14 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 14, 0, 14 + fl);
    fg.addColorStop(0, '#fff3b0'); fg.addColorStop(.4, '#ffb703'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-6, 14); ctx.quadraticCurveTo(0, 14 + fl * 1.4, 6, 14); ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-16, 18); ctx.lineTo(-7, 15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(16, 18); ctx.lineTo(7, 15); ctx.fill();
    const bg = ctx.createLinearGradient(-9, 0, 9, 0); bg.addColorStop(0, '#b9c0d6'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#9aa3bd');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(11, -12, 10, 10, 7, 16); ctx.lineTo(-7, 16); ctx.bezierCurveTo(-10, 10, -11, -12, 0, -24); ctx.fill();
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(5, -19, 7, -15, 7.5, -13); ctx.lineTo(-7.5, -13); ctx.bezierCurveTo(-7, -15, -5, -19, 0, -24); ctx.fill();
    ctx.fillStyle = '#4cc9f0'; ctx.strokeStyle = '#2a3a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -3, 4.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  drawHist(); startWait();
  raf = requestAnimationFrame(frame);
  return { unmount(){
    dead = true; cancelAnimationFrame(raf); ro.disconnect();
    if (myBet && !cashedAt && phase === 'wait') C.wallet.add(myBet); // devolve aposta de voo que não decolou
    if (myBet && !cashedAt && phase === 'fly' && autoAt && autoAt <= crash) C.wallet.add(C.r2(myBet * autoAt)); // o voo segue sem você: o saque automático ainda vale
  } };
} });
})();
