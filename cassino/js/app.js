/* Página inicial, créditos e navegação entre jogos */
(function(){
const C = window.Casino;
const $ = id => document.getElementById(id);

/* arte da roleta no letreiro */
(function(){
  const g = $('wheelSeg'); if (!g) return;
  let s = '';
  for (let i = 0; i < 37; i++){
    const a0 = i / 37 * Math.PI * 2, a1 = (i + 1) / 37 * Math.PI * 2, r1 = 84, r0 = 50;
    const p = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
    const col = i === 0 ? '#1c8f5f' : i % 2 ? '#c42a35' : '#16121a';
    s += `<path d="M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z" fill="${col}"/>`;
  }
  g.innerHTML = s;
})();

/* cartões dos jogos */
const ART = {
  gatinho: `<svg class="art" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#5e0f16"/><rect x="40" y="52" width="240" height="132" rx="14" fill="#f6c85a"/><rect x="50" y="62" width="220" height="112" rx="10" fill="#fff6e6"/><g font-size="44" text-anchor="middle" font-family='"Segoe UI Emoji","Apple Color Emoji",sans-serif'><text x="95" y="134">🪙</text><text x="160" y="134">😺</text><text x="225" y="134">🧧</text></g><circle cx="160" cy="34" r="26" fill="#fff"/><path d="M140 18l6-16 10 12zM180 18l-6-16-10 12z" fill="#fff"/><circle cx="151" cy="32" r="3" fill="#222"/><circle cx="169" cy="32" r="3" fill="#222"/><path d="M155 42q5 4 10 0" stroke="#222" stroke-width="2" fill="none"/></svg>`,
  rocketz: `<svg class="art" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#0b1030"/><g fill="#fff" opacity=".7"><circle cx="30" cy="30" r="1.5"/><circle cx="90" cy="60" r="1"/><circle cx="210" cy="20" r="1.5"/><circle cx="270" cy="80" r="1"/><circle cx="150" cy="40" r="1"/></g><path d="M10 190 Q170 180 250 60" stroke="#ff4d6d" stroke-width="5" fill="none"/><path d="M10 190 Q170 180 250 60 L250 200 L10 200Z" fill="#ff4d6d" opacity=".18"/><g transform="translate(252 56) rotate(35)"><path d="M0 -26 C10 -14 10 10 6 18 L-6 18 C-10 10 -10 -14 0 -26Z" fill="#e9ecf5"/><circle cy="-6" r="5" fill="#4cc9f0"/><path d="M-6 10 L-14 22 L-6 18Z M6 10 L14 22 L6 18Z" fill="#ff4d6d"/><path d="M-4 18 L0 34 L4 18Z" fill="#ffb703"/></g><text x="24" y="52" font-family="Bungee,Impact,sans-serif" font-size="34" fill="#fff">2,47×</text></svg>`,
  roleta: `<svg class="art" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#0f5a3a"/><ellipse cx="160" cy="112" rx="128" ry="74" fill="#4a2410"/><ellipse cx="160" cy="106" rx="112" ry="62" fill="#1a0d0a"/><ellipse cx="160" cy="106" rx="96" ry="52" fill="#c42a35" stroke="#f6c85a" stroke-width="2" stroke-dasharray="9 9"/><ellipse cx="160" cy="106" rx="96" ry="52" fill="none" stroke="#16121a" stroke-width="16" stroke-dasharray="9 9" stroke-dashoffset="9"/><ellipse cx="160" cy="104" rx="52" ry="28" fill="#7a3e1a"/><ellipse cx="160" cy="98" rx="10" ry="6" fill="#f6c85a"/><rect x="157" y="70" width="6" height="28" fill="#f6c85a"/><circle cx="226" cy="84" r="6" fill="#fff"/></svg>`,
  slots: `<svg class="art" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#1b2a6b"/><rect x="40" y="20" width="220" height="170" rx="18" fill="#c8202f"/><rect x="60" y="8" width="180" height="34" rx="10" fill="#f6c85a"/><text x="150" y="34" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="22" fill="#7a0f18">SLOTS</text><rect x="58" y="60" width="184" height="80" rx="8" fill="#fff"/><g font-family="Bungee,Impact,sans-serif" font-size="40" text-anchor="middle" fill="#d8323f"><text x="92" y="116">7</text><text x="150" y="116">7</text><text x="208" y="116">7</text></g><rect x="272" y="70" width="8" height="70" rx="4" fill="#d9d9e0"/><circle cx="276" cy="64" r="12" fill="#d8323f"/></svg>`,
  cardz: `<svg class="art" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#0f5a3a"/><path d="M20 200 A140 110 0 0 1 300 200" fill="none" stroke="#f6c85a" stroke-width="2" opacity=".6"/><g transform="translate(96 50) rotate(-10)"><rect width="76" height="108" rx="8" fill="#fff"/><text x="10" y="30" font-family="Georgia,serif" font-weight="700" font-size="26" fill="#1a1a1a">A</text><text x="38" y="74" text-anchor="middle" font-size="40" fill="#1a1a1a">♠</text></g><g transform="translate(150 44) rotate(8)"><rect width="76" height="108" rx="8" fill="#fff"/><text x="10" y="30" font-family="Georgia,serif" font-weight="700" font-size="26" fill="#d8323f">K</text><text x="38" y="74" text-anchor="middle" font-size="40" fill="#d8323f">♥</text></g><text x="160" y="186" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="22" fill="#f6c85a">21</text></svg>`
};
const INFO = {
  gatinho: ['Gatinho da Sorte', 'Caça-níquel 3×3 com curinga e a rodada Patinha da Sorte.', '3D'],
  rocketz: ['Rocketz', 'O foguete sobe e o multiplicador cresce. Saque antes de ele explodir.', '2D'],
  roleta: ['Roulette', 'Roleta europeia com um zero, bola e cilindro em 3D.', '3D'],
  slots: ['Slots', 'Máquina clássica de 5 rolos e 9 linhas, com alavanca.', '3D'],
  cardz: ['Cardz', 'Vinte-e-um contra um croupier que dá dicas.', '2D']
};
$('gameGrid').innerHTML = Object.keys(INFO).map(id => `
  <a class="card" href="#${id}">${ART[id]}
    <div class="txt"><h3>${INFO[id][0]}</h3><p>${INFO[id][1]}</p><span class="tag">${INFO[id][2]}</span></div>
  </a>`).join('');

/* créditos */
const quick = [100, 500, 1000, 5000, 10000];
$('quick').innerHTML = quick.map(v => `<button type="button" data-v="${v}">+${C.fmtInt(v)}</button>`).join('');
$('quick').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  addCredits(Number(b.dataset.v));
});
function addCredits(v){
  if (!isFinite(v) || v <= 0){ $('walletMsg').textContent = 'Digite um valor maior que zero.'; return; }
  if (v > 1e9){ $('walletMsg').textContent = 'O máximo por vez é 1.000.000.000.'; return; }
  C.wallet.add(v);
  $('walletMsg').textContent = `+${C.fmt(v)} créditos inseridos.`;
  C.tone(660, .1, 'triangle', .06); C.tone(990, .14, 'triangle', .06, .08);
}
$('walletForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = Number(String($('creditAmt').value).replace(',', '.'));
  addCredits(v);
  if (v > 0 && v <= 1e9) $('creditAmt').value = '';
});
let zeroArmed = false;
$('zeroBtn').addEventListener('click', () => {
  if (!zeroArmed){ zeroArmed = true; $('zeroBtn').textContent = 'Toque de novo para zerar'; setTimeout(() => { zeroArmed = false; $('zeroBtn').textContent = 'Zerar saldo'; }, 3000); return; }
  zeroArmed = false; $('zeroBtn').textContent = 'Zerar saldo';
  C.wallet.set(0); $('walletMsg').textContent = 'Saldo zerado.';
});

/* saldo em tela */
const drawBal = b => {
  $('topBal').textContent = C.fmt(b);
  $('hubBal').firstChild.textContent = C.fmt(b);
};
C.wallet.on(drawBal); drawBal(C.wallet.get());

/* som */
const drawSound = () => { $('soundBtn').setAttribute('aria-pressed', C.sound.on); $('soundBtn').setAttribute('aria-label', C.sound.on ? 'Som ligado' : 'Som desligado'); };
$('soundBtn').addEventListener('click', () => { C.sound.on = !C.sound.on; drawSound(); });
drawSound();

/* rotas */
let current = null, token = 0;
async function route(){
  const id = location.hash.slice(1);
  const game = C.games[id];
  if (current){ try { current.unmount(); } catch (e) { console.error(e); } current = null; }
  const stage = $('stage');
  stage.innerHTML = '';
  if (!game){
    document.body.classList.remove('in-game');
    $('gname').textContent = '';
    $('hub').hidden = false; stage.hidden = true;
    document.title = 'Cassino de Mentirinha';
    if (id === 'creditos'){ $('walletForm').scrollIntoView({ block: 'center' }); setTimeout(() => $('creditAmt').focus(), 50); }
    else window.scrollTo(0, 0);
    return;
  }
  document.body.classList.add('in-game');
  $('gname').textContent = INFO[id][0];
  document.title = INFO[id][0] + ' · Cassino de Mentirinha';
  $('hub').hidden = true; stage.hidden = false; window.scrollTo(0, 0);
  const my = ++token;
  if (game.needs3D){
    stage.innerHTML = '<div class="loading">Carregando o jogo em 3D…<div class="bar"><i></i></div></div>';
    try { await C.loadThree(); }
    catch (e){ stage.innerHTML = `<div class="loading">${C.esc(e.message)} Verifique a conexão e <a href="#${id}" onclick="location.reload()">tente de novo</a>.</div>`; return; }
    if (my !== token) return;
    stage.innerHTML = '';
  }
  const host = document.createElement('div'); stage.appendChild(host);
  try { current = game.mount(host) || null; current = current || { unmount(){} }; }
  catch (e){ console.error(e); stage.innerHTML = `<div class="loading">Algo deu errado ao abrir o jogo: ${C.esc(e.message)}</div>`; }
}
window.addEventListener('hashchange', route);
route();
})();
