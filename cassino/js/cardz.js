/* Cardz: vinte-e-um (blackjack) contra um croupier que dá dicas */
(function(){
const C = window.Casino;

// ENGINE START
const SUITS = ['♠','♥','♦','♣'], RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const DECKS = 6;
const cardVal = r => r === 'A' ? 11 : ['J','Q','K','10'].includes(r) ? 10 : Number(r);
const hiLo = r => { const v = cardVal(r); return v <= 6 ? 1 : v >= 10 ? -1 : 0; };
function newShoe(rng){
  const s = [];
  for (let d = 0; d < DECKS; d++) for (const su of SUITS) for (const r of RANKS) s.push({ r, s: su });
  for (let i = s.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
}
function score(cards){
  let t = 0, aces = 0;
  for (const c of cards){ t += cardVal(c.r); if (c.r === 'A') aces++; }
  while (t > 21 && aces){ t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}
const isBJ = cards => cards.length === 2 && score(cards).total === 21;
// estratégia básica (6 baralhos, croupier para no 17 macio, dobra após dividir)
// retorna 'H' pedir, 'S' parar, 'D' dobrar (senão pedir), 'Ds' dobrar (senão parar), 'P' dividir
function basic(cards, up, canSplit, canDouble){
  const d = cardVal(up.r) === 11 ? 11 : cardVal(up.r);
  if (canSplit && cards.length === 2 && cardVal(cards[0].r) === cardVal(cards[1].r)){
    const v = cardVal(cards[0].r);
    if (v === 11 || v === 8) return 'P';
    if (v === 9 && ![7,10,11].includes(d)) return 'P';
    if ((v === 7 || v === 2 || v === 3) && d <= 7) return 'P';
    if (v === 6 && d <= 6) return 'P';
    if (v === 4 && (d === 5 || d === 6)) return 'P';
  }
  const { total: t, soft } = score(cards);
  let a;
  if (soft && cards.length >= 2 && t <= 21 && t >= 13){
    if (t >= 19) a = 'S';
    else if (t === 18) a = d >= 3 && d <= 6 ? 'Ds' : d <= 8 ? 'S' : 'H';
    else if (t === 17) a = d >= 3 && d <= 6 ? 'D' : 'H';
    else if (t >= 15) a = d >= 4 && d <= 6 ? 'D' : 'H';
    else a = d >= 5 && d <= 6 ? 'D' : 'H';
  } else {
    if (t >= 17) a = 'S';
    else if (t >= 13) a = d <= 6 ? 'S' : 'H';
    else if (t === 12) a = d >= 4 && d <= 6 ? 'S' : 'H';
    else if (t === 11) a = d <= 10 ? 'D' : 'H';
    else if (t === 10) a = d <= 9 ? 'D' : 'H';
    else if (t === 9) a = d >= 3 && d <= 6 ? 'D' : 'H';
    else a = 'H';
  }
  if (a === 'D' && !canDouble) return 'H';
  if (a === 'Ds') return canDouble ? 'D' : 'S';
  return a;
}
// ENGINE END
C.cardzEngine = { newShoe, score, isBJ, basic, cardVal };

const CHIPS = [1, 5, 25, 100, 500];
const CHIP_COL = { 1: '#e8e8ee', 5: '#d8323f', 25: '#1c8f5f', 100: '#20202a', 500: '#7b3fb0' };
const ACT = { H: 'pedir carta', S: 'parar', D: 'dobrar', P: 'dividir' };

C.register({ id: 'cardz', mount(host){
  if (!document.getElementById('cz-css')){
    const st = document.createElement('style'); st.id = 'cz-css';
    st.textContent = `
    .cz-table{position:relative;background:radial-gradient(120% 90% at 50% 0%,#17784f,#0c4a31 70%);border:10px solid #5a3214;border-radius:28px 28px 160px 160px/28px 28px 90px 90px;padding:18px 16px 34px;display:grid;gap:14px;box-shadow:inset 0 0 60px rgba(0,0,0,.4)}
    .cz-dealer{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:start}
    .cz-face{width:92px}
    .cz-bubble{position:relative;background:#fff8e8;color:#2a1a10;border-radius:16px;padding:10px 14px;font-weight:500;max-width:46ch;box-shadow:0 4px 14px rgba(0,0,0,.3)}
    .cz-bubble::before{content:"";position:absolute;left:-10px;top:22px;border:10px solid transparent;border-right-color:#fff8e8;border-left:0}
    .cz-row{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:150px}
    .cz-cards{display:flex;justify-content:center;min-height:118px;padding-left:46px}
    .cz-card{width:80px;height:114px;margin-left:-46px;border-radius:9px;background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.4);position:relative;font-family:Georgia,"Times New Roman",serif;color:#16121a;animation:deal .35s cubic-bezier(.2,.8,.3,1) both;flex:none}
    .cz-card.r{color:#c8202f}
    .cz-card .c1,.cz-card .c2{position:absolute;font-weight:700;font-size:18px;line-height:.95;text-align:center}
    .cz-card .c1{left:7px;top:6px}.cz-card .c2{right:7px;bottom:6px;transform:rotate(180deg)}
    .cz-card .mid{position:absolute;inset:0;display:grid;place-items:center;font-size:40px}
    .cz-card.back{background:repeating-linear-gradient(45deg,#8b1a2b 0 6px,#a8243a 6px 12px);border:4px solid #fff}
    .cz-card.back::after{content:"";position:absolute;inset:8px;border:2px solid rgba(246,200,90,.8);border-radius:5px}
    @keyframes deal{from{transform:translate(160px,-160px) rotate(25deg);opacity:0}}
    .cz-total{font-weight:700;background:rgba(0,0,0,.35);border-radius:999px;padding:2px 12px;font-variant-numeric:tabular-nums;min-height:1.6em}
    .cz-hands{display:flex;flex-wrap:wrap;justify-content:center;gap:18px}
    .cz-hand{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border-radius:14px;border:2px solid transparent}
    .cz-hand.on{border-color:var(--gold);background:rgba(246,200,90,.08)}
    .cz-hand .res{font-weight:700;font-size:14px;padding:2px 10px;border-radius:999px;background:rgba(0,0,0,.35)}
    .cz-hand .res.w{color:#7bff8a}.cz-hand .res.l{color:#ff7b8a}.cz-hand .res.p{color:#f6c85a}
    .cz-mid{text-align:center;color:rgba(255,248,232,.75);font-size:13px;letter-spacing:.02em}
    .cz-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
    .cz-chips button{width:54px;height:54px;border-radius:50%;border:4px dashed rgba(255,255,255,.8);font-weight:700;box-shadow:0 3px 0 rgba(0,0,0,.4)}
    .cz-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
    .cz-actions button{min-width:110px;min-height:52px;border-radius:14px;border:0;font-weight:700;font-size:17px;background:var(--panel);border:1px solid var(--line)}
    .cz-actions .main{background:var(--gold);color:#3a2205;box-shadow:0 3px 0 var(--gold-dk);border:0}
    .cz-actions button:disabled{opacity:.35;cursor:default}
    .cz-actions .hint{background:transparent}
    @media (max-width:520px){ .cz-card{width:62px;height:90px;margin-left:-38px} .cz-cards{padding-left:38px;min-height:94px} .cz-card .mid{font-size:30px} .cz-card .c1,.cz-card .c2{font-size:15px} .cz-face{width:66px} .cz-row{min-height:120px} }
    @media (prefers-reduced-motion:reduce){ .cz-card{animation:none} }`;
    document.head.appendChild(st);
  }
  host.innerHTML = `<div class="g-wrap">
    <div class="cz-table">
      <div class="cz-dealer">
        <svg class="cz-face" viewBox="0 0 100 110" aria-hidden="true">
          <rect x="18" y="74" width="64" height="40" rx="14" fill="#16121a"/><path d="M38 74 L50 92 L62 74Z" fill="#fff"/><path d="M44 80 L50 86 L56 80 L50 98Z" fill="#c8202f"/>
          <ellipse cx="50" cy="44" rx="28" ry="32" fill="#e8b48a"/><path d="M22 40 Q24 10 50 12 Q78 10 78 40 Q70 26 50 26 Q30 26 22 40Z" fill="#2a1a10"/>
          <ellipse class="eyeL" cx="40" cy="46" rx="3.4" ry="4" fill="#2a1a10"/><ellipse class="eyeR" cx="60" cy="46" rx="3.4" ry="4" fill="#2a1a10"/>
          <path d="M33 37 Q40 34 46 37 M54 37 Q60 34 67 37" stroke="#2a1a10" stroke-width="2.4" fill="none"/>
          <path class="mouth" d="M41 60 Q50 67 59 60" stroke="#8a3a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M28 62 Q50 72 72 62 L72 66 Q50 76 28 66Z" fill="#2a1a10" opacity=".0"/>
        </svg>
        <div class="cz-bubble" aria-live="polite">Boa noite! Faça sua aposta e eu distribuo as cartas.</div>
      </div>
      <div class="cz-row"><div class="cz-cards dealer"></div><span class="cz-total dt"></span></div>
      <div class="cz-mid">O croupier para no 17 · Blackjack paga 3 por 2 · Seguro paga 2 por 1</div>
      <div class="cz-hands"></div>
    </div>
    <div class="deck">
      <div class="pill"><span class="lbl">Aposta</span><b class="betv">0,00</b></div>
      <div class="pill"><span class="lbl">Cartas no sapato</span><b class="shoe">312</b></div>
    </div>
    <div class="cz-chips" aria-label="Fichas">${CHIPS.map(v => `<button type="button" data-v="${v}" style="background:${CHIP_COL[v]};color:${v === 100 || v === 500 ? '#fff' : '#111'}">${v}</button>`).join('')}</div>
    <div class="cz-actions"></div>
    <details class="g-info"><summary>Regras</summary><ul>
      <li>Some cartas até chegar o mais perto possível de <strong>21</strong> sem passar. Figuras valem 10, Ás vale 1 ou 11.</li>
      <li>O croupier sempre pede carta até 16 e para a partir de 17. Ele não escolhe: segue a regra, como nos cassinos.</li>
      <li><strong>Dobrar:</strong> dobra a aposta e recebe só mais uma carta. <strong>Dividir:</strong> separa um par em duas mãos (até 4).</li>
      <li><strong>Dica:</strong> o croupier diz a jogada da estratégia básica e comenta como está o sapato pela contagem de cartas.</li>
      <li>São 6 baralhos, embaralhados quando sobra um quarto do sapato.</li>
    </ul></details>
  </div>`;
  const q = s => host.querySelector(s);
  const ui = { bubble: q('.cz-bubble'), dealer: q('.dealer'), dt: q('.dt'), hands: q('.cz-hands'), actions: q('.cz-actions'), betv: q('.betv'), shoe: q('.shoe'), mouth: q('.mouth') };

  let shoe = newShoe(C.rand), running = 0, dealt = 0;
  const cut = () => shoe.length < DECKS * 52 * .25;
  let phase = 'bet', pending = 0, lastBet = 0, dealer = [], holeHidden = true, hands = [], cur = 0, insurance = 0, dead = false;

  const say = (t, mood = 'ok') => {
    ui.bubble.textContent = t;
    ui.mouth.setAttribute('d', mood === 'happy' ? 'M39 58 Q50 72 61 58' : mood === 'sad' ? 'M41 64 Q50 57 59 64' : 'M41 60 Q50 67 59 60');
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function draw1(){
    if (!shoe.length) shoe = newShoe(C.rand);
    const c = shoe.pop(); running += hiLo(c.r); dealt++;
    C.tone(1800, .03, 'triangle', .03); C.noise(.06, .03);
    return c;
  }
  const cardHTML = (c, hidden, i) => hidden
    ? `<div class="cz-card back" style="animation-delay:${i * 60}ms"></div>`
    : `<div class="cz-card ${c.s === '♥' || c.s === '♦' ? 'r' : ''}" style="animation-delay:${i * 60}ms"><span class="c1">${c.r}<br>${c.s}</span><span class="mid">${c.s}</span><span class="c2">${c.r}<br>${c.s}</span></div>`;

  let renderedD = 0, renderedH = [];
  function render(full){
    if (full){ ui.dealer.innerHTML = ''; ui.hands.innerHTML = ''; renderedD = 0; renderedH = []; }
    // croupier
    const dc = ui.dealer;
    if (dealer.length < renderedD){ dc.innerHTML = ''; renderedD = 0; }
    while (renderedD < dealer.length){ dc.insertAdjacentHTML('beforeend', cardHTML(dealer[renderedD], renderedD === 1 && holeHidden, 0)); renderedD++; }
    if (!holeHidden && dc.querySelector('.back')){ dc.innerHTML = dealer.map((c, i) => cardHTML(c, false, 0)).join(''); dc.querySelectorAll('.cz-card').forEach(e => e.style.animation = 'none'); }
    const ds = holeHidden ? (dealer[0] ? cardVal(dealer[0].r) : '') : score(dealer).total;
    ui.dt.textContent = dealer.length ? (holeHidden ? ds : (isBJ(dealer) ? 'Blackjack' : ds)) : '';
    // mãos do jogador
    if (ui.hands.children.length !== hands.length){ ui.hands.innerHTML = hands.map(() => '<div class="cz-hand"><div class="cz-cards"></div><span class="cz-total"></span><span class="res" hidden></span></div>').join(''); renderedH = hands.map(() => 0); }
    hands.forEach((h, i) => {
      const el = ui.hands.children[i], cc = el.querySelector('.cz-cards');
      if ((renderedH[i] || 0) > h.cards.length){ cc.innerHTML = ''; renderedH[i] = 0; }
      while ((renderedH[i] || 0) < h.cards.length){ cc.insertAdjacentHTML('beforeend', cardHTML(h.cards[renderedH[i]], false, 0)); renderedH[i]++; }
      const s = score(h.cards);
      el.querySelector('.cz-total').textContent = (isBJ(h.cards) && !h.split ? 'Blackjack' : (s.soft && s.total < 21 ? `${s.total - 10} / ${s.total}` : s.total)) + ` · ${C.fmt(h.bet)}`;
      el.classList.toggle('on', phase === 'play' && i === cur && hands.length > 1);
      const r = el.querySelector('.res');
      if (h.result){ r.hidden = false; r.textContent = h.result.t; r.className = 'res ' + h.result.c; } else r.hidden = true;
    });
    ui.betv.textContent = C.fmt(phase === 'bet' ? pending : hands.reduce((a, h) => a + h.bet, 0) + insurance);
    ui.shoe.textContent = shoe.length;
    actions();
  }

  function actions(){
    const A = ui.actions;
    if (phase === 'bet'){
      A.innerHTML = `<button type="button" class="clr">Limpar</button><button type="button" class="rep" ${lastBet ? '' : 'disabled'}>Repetir ${lastBet ? C.fmt(lastBet) : ''}</button><button type="button" class="main deal" ${pending ? '' : 'disabled'}>Dar cartas</button>`;
      A.querySelector('.clr').onclick = () => { pending = 0; render(); };
      A.querySelector('.rep').onclick = () => { if (lastBet <= C.wallet.get()){ pending = lastBet; render(); } else C.noFunds(ui.bubble); };
      A.querySelector('.deal').onclick = deal;
    } else if (phase === 'insurance'){
      A.innerHTML = `<button type="button" class="main ins">Fazer seguro (${C.fmt(hands[0].bet / 2)})</button><button type="button" class="no">Sem seguro</button>`;
      A.querySelector('.ins').onclick = () => { if (C.wallet.take(hands[0].bet / 2)){ insurance = hands[0].bet / 2; } else C.noFunds(ui.bubble); peek(); };
      A.querySelector('.no').onclick = () => peek();
    } else if (phase === 'play'){
      const h = hands[cur], two = h.cards.length === 2;
      const canD = two && C.wallet.get() >= h.bet;
      const canP = two && hands.length < 4 && cardVal(h.cards[0].r) === cardVal(h.cards[1].r) && C.wallet.get() >= h.bet;
      A.innerHTML = `<button type="button" class="main hit">Pedir</button><button type="button" class="main stand">Parar</button><button type="button" class="dbl" ${canD ? '' : 'disabled'}>Dobrar</button><button type="button" class="spl" ${canP ? '' : 'disabled'}>Dividir</button><button type="button" class="hint">Dica do croupier</button>`;
      A.querySelector('.hit').onclick = hit;
      A.querySelector('.stand').onclick = stand;
      A.querySelector('.dbl').onclick = dbl;
      A.querySelector('.spl').onclick = split;
      A.querySelector('.hint').onclick = () => hint(canP, canD);
    } else A.innerHTML = '';
  }

  /* fichas */
  q('.cz-chips').onclick = e => {
    const b = e.target.closest('button'); if (!b || phase !== 'bet') return;
    const v = Number(b.dataset.v);
    if (pending + v > C.wallet.get()){ C.noFunds(ui.bubble); return; }
    pending += v; C.tone(1200, .05, 'square', .03); render();
  };

  const busyWait = ms => C.wait(ms);
  async function deal(){
    if (phase !== 'bet' || !pending || dead) return;
    if (!C.wallet.take(pending)){ C.noFunds(ui.bubble); return; }
    if (cut()){ shoe = newShoe(C.rand); running = 0; say('Sapato novo: embaralhei os 6 baralhos.'); await busyWait(600); }
    lastBet = pending; insurance = 0;
    hands = [{ cards: [], bet: pending, done: false }]; pending = 0; cur = 0; dealer = []; holeHidden = true;
    phase = 'dealing'; render(true);
    say(pick(['Boa sorte!', 'Lá vai.', 'Cartas na mesa.', 'Vamos ver o que o baralho guarda.']));
    for (const who of ['p', 'd', 'p', 'd']){
      if (who === 'p') hands[0].cards.push(draw1()); else dealer.push(draw1());
      render(); await busyWait(380); if (dead) return;
    }
    const up = dealer[0];
    if (up.r === 'A' && !isBJ(hands[0].cards)){ phase = 'insurance'; say('Tenho um Ás aberto. Quer fazer seguro? Dica: pela matemática, seguro quase nunca vale a pena.'); render(); return; }
    peek();
  }
  async function peek(){
    const up = dealer[0];
    if (cardVal(up.r) >= 10){
      if (isBJ(dealer)){
        holeHidden = false; phase = 'done'; render();
        if (insurance) C.wallet.add(insurance * 3);
        if (isBJ(hands[0].cards)){ C.wallet.add(hands[0].bet); hands[0].result = { t: 'Empate', c: 'p' }; say('Os dois com blackjack. Empate, devolvo sua aposta.'); }
        else { hands[0].result = { t: 'Perdeu', c: 'l' }; say(insurance ? 'Blackjack da casa. Ainda bem que você fez seguro!' : 'Olhei a carta escondida: blackjack da casa. Sinto muito.', 'sad'); }
        return endRound();
      } else if (up.r === 'A'){ say(insurance ? 'Não tenho blackjack, o seguro fica com a casa. Sua vez.' : 'Conferi: não tenho blackjack. Sua vez.'); }
    }
    if (isBJ(hands[0].cards)){
      holeHidden = false; phase = 'done';
      const win = C.r2(hands[0].bet * 2.5); C.wallet.add(win);
      hands[0].result = { t: `Blackjack +${C.fmt(win - hands[0].bet)}`, c: 'w' };
      say(pick(['Blackjack! Pago 3 por 2.', 'Blackjack de cara! Muito bem.']), 'happy'); C.sndWin(true); render();
      return endRound();
    }
    phase = 'play'; if (up.r !== 'A' || cardVal(up.r) < 10) say(commentStart()); render();
  }
  function commentStart(){
    const h = hands[cur], s = score(h.cards).total, d = cardVal(dealer[0].r);
    if (s === 21) return '21! Você vai parar, né?';
    if (d >= 2 && d <= 6) return `Mostro ${dealer[0].r}. Carta fraca para a casa: tenho boa chance de estourar.`;
    if (s >= 17) return `Você tem ${s}. Eu mostro ${dealer[0].r}. O que vai fazer?`;
    return `Você tem ${s} contra o meu ${dealer[0].r}. Sua vez.`;
  }
  function hint(canP, canD){
    const h = hands[cur];
    const a = basic(h.cards, dealer[0], canP, canD);
    const decks = Math.max(.5, shoe.length / 52), tc = running / decks;
    let shoeTxt = tc >= 2 ? ' O sapato está cheio de cartas altas agora, bom para você.' : tc <= -2 ? ' Saíram muitas cartas altas, o sapato está pobre.' : '';
    let why = '';
    const s = score(h.cards).total;
    if (a === 'S' && s <= 16) why = ` Com o meu ${dealer[0].r} aberto, quem tem mais chance de estourar sou eu.`;
    if (a === 'H' && s >= 12) why = ` O meu ${dealer[0].r} é forte, parar aqui perde mais vezes.`;
    if (a === 'D') why = ' É a hora certa de colocar mais fichas.';
    if (a === 'P') why = ' Separar esse par rende mais que jogar com ele junto.';
    say(`Pela estratégia básica, eu iria de: ${ACT[a]}.${why}${shoeTxt}`);
  }
  async function hit(){
    if (phase !== 'play') return;
    const h = hands[cur]; h.cards.push(draw1()); render();
    const s = score(h.cards).total;
    if (s > 21){ h.result = { t: 'Estourou', c: 'l' }; say(pick(['Passou de 21. Estourou.', 'Ih, estourou.']), 'sad'); C.tone(200, .25, 'sine', .05, 0, -60); await busyWait(500); next(); }
    else if (s === 21){ say('21!'); await busyWait(400); next(); }
    else render();
  }
  function stand(){ if (phase !== 'play') return; next(); }
  async function dbl(){
    if (phase !== 'play') return;
    const h = hands[cur]; if (!C.wallet.take(h.bet)){ C.noFunds(ui.bubble); return; }
    h.bet *= 2; h.cards.push(draw1()); say('Dobrou! Só mais uma carta.'); render();
    if (score(h.cards).total > 21){ h.result = { t: 'Estourou', c: 'l' }; say('Dobrou e estourou. Acontece.', 'sad'); }
    await busyWait(600); next();
  }
  async function split(){
    if (phase !== 'play') return;
    const h = hands[cur]; if (!C.wallet.take(h.bet)){ C.noFunds(ui.bubble); return; }
    const aces = h.cards[0].r === 'A';
    const nh = { cards: [h.cards.pop()], bet: h.bet, split: true, aces };
    h.split = true; h.aces = aces;
    hands.splice(cur + 1, 0, nh);
    render(true);
    h.cards.push(draw1()); render(); await busyWait(350);
    nh.cards.push(draw1()); render(); await busyWait(350);
    if (aces){ say('Ases divididos recebem só uma carta cada.'); await busyWait(700); cur = hands.length - 1; return next(); }
    say('Mãos separadas. Jogando a primeira.'); render();
  }
  async function next(){
    cur++;
    while (cur < hands.length && hands[cur].aces) cur++;
    if (cur < hands.length){ phase = 'play'; say(`Agora a mão ${cur + 1}.`); render(); return; }
    phase = 'dealer'; render();
    await dealerPlay();
  }
  async function dealerPlay(){
    holeHidden = false; render(); await busyWait(600); if (dead) return;
    const live = hands.some(h => !h.result);
    if (live){
      say(`Viro a carta: ${score(dealer).total}.`);
      while (score(dealer).total < 17){
        await busyWait(650); if (dead) return;
        dealer.push(draw1()); render();
        say(score(dealer).total > 21 ? 'Estourei!' : score(dealer).total < 17 ? `Tenho ${score(dealer).total}, peço mais uma.` : `Paro com ${score(dealer).total}.`, score(dealer).total > 21 ? 'sad' : 'ok');
      }
      await busyWait(500); if (dead) return;
    }
    const d = score(dealer).total, dbust = d > 21;
    let net = 0;
    hands.forEach(h => {
      if (h.result) { net -= h.bet; return; }
      const p = score(h.cards).total;
      if (dbust || p > d){ C.wallet.add(h.bet * 2); net += h.bet; h.result = { t: `Ganhou +${C.fmt(h.bet)}`, c: 'w' }; }
      else if (p === d){ C.wallet.add(h.bet); h.result = { t: 'Empate', c: 'p' }; }
      else { net -= h.bet; h.result = { t: 'Perdeu', c: 'l' }; }
    });
    phase = 'done'; render();
    if (net > 0){ say(pick([`Você levou ${C.fmt(net)} nessa. Parabéns!`, `Bela jogada. +${C.fmt(net)}.`]), 'happy'); C.sndWin(net >= lastBet * 2); }
    else if (net === 0) say('Ficamos empatados nessa rodada.');
    else say(dbust ? 'Estourei, mas as suas mãos já tinham passado de 21.' : pick([`Casa leva essa com ${d}.`, `Meu ${d} ganhou dessa vez.`]), 'ok');
    endRound();
  }
  async function endRound(){
    render();
    await busyWait(1600); if (dead) return;
    phase = 'bet'; pending = 0;
    if (lastBet <= C.wallet.get()) pending = 0;
    render();
    const fin = ui.bubble.textContent;
    say(fin + ' Próxima aposta?');
  }

  render(true);
  q('.cz-chips button').focus({ preventScroll: true });
  /* saiu no meio da mão: as mãos em aberto param onde estão e a rodada é resolvida na hora */
  function settleNow(){
    if (phase === 'bet' || phase === 'done' || !hands.length) return;
    while (hands[0].cards.length < 2) hands[0].cards.push(draw1());
    while (dealer.length < 2) dealer.push(draw1());
    if (isBJ(dealer)){
      if (insurance) C.wallet.add(insurance * 3);
      hands.forEach(h => { if (!h.result && isBJ(h.cards) && !h.split) C.wallet.add(h.bet); });
      return;
    }
    if (hands.length === 1 && !hands[0].result && isBJ(hands[0].cards)){ C.wallet.add(C.r2(hands[0].bet * 2.5)); return; }
    if (hands.every(h => h.result)) return;
    while (score(dealer).total < 17) dealer.push(draw1());
    const d = score(dealer).total;
    hands.forEach(h => { if (h.result) return; const p = score(h.cards).total; if (p > 21) return; if (d > 21 || p > d) C.wallet.add(h.bet * 2); else if (p === d) C.wallet.add(h.bet); });
  }
  return { unmount(){ dead = true; settleNow(); phase = 'done'; } };
} });
})();
