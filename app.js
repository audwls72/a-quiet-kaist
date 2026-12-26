{
const { RULES, ZONES, NODES, EDGES, EXITS, CCTV, isOpen, zoneOf, fmt, nm, create, fallback, ro: euro, iga, valid } = AQK;
const app = document.getElementById('app'), XY = Object.fromEntries(NODES.map(n => [n.id, n]));
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mem = {}, box = (st, k) => ({ get() { try { return JSON.parse(st()[k] ?? 'null'); } catch { return mem[k] ?? null; } }, set(v) { mem[k] = v; try { v === null ? st().removeItem(k) : st().setItem(k, JSON.stringify(v)); } catch {} } });
const store = box(() => localStorage, 'aqk-solo-v1'), myName = box(() => localStorage, 'aqk-name');
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const btn = (b, t, c = '', x = '') => `<button data-b="${b}" class="${c}" ${x}>${t}</button>`;
let mode = 'home', H = null, onB = null;

// ── 그림 ──
const person = (x, y, c, s = 1, n = '') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 26V6Q-14 -7 0 -7Q14 -7 14 6V26Z" fill="${c}" stroke="#191412" stroke-width="3"/><path d="M-5 -6L0 4L5 -6M0 4V26" fill="none" stroke="#191412" stroke-width="2.500"/><circle cy="-17" r="11" fill="${c}" stroke="#191412" stroke-width="3"/>${n ? `<text y="-34" text-anchor="middle" font-size="24" font-weight="700" fill="${c}" stroke="#191412" stroke-width="6" paint-order="stroke">${n}</text>` : ''}</g>`;
const beast = (x, y, c, n = '', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#191412', 11], [c, 6]].map(([k, w]) => `<path d="M-10 -4L-29 -17L-36 8M10 -4L29 -17L36 8M-10 6L-25 6L-27 29M10 6L25 6L27 29" stroke="${k}" stroke-width="${w}"/>`).join('')}</g><path d="M-17 -8Q-17 -27 0 -27Q17 -27 17 -8Q17 14 0 22Q-17 14 -17 -8Z" fill="${c}" stroke="#191412" stroke-width="3"/>${n ? `<text y="6" text-anchor="middle" font-size="25" font-weight="700" fill="#1f0904">${n}</text>` : '<path d="M-9 -12Q0 -20 9 -12M-9 -3Q0 -11 9 -3M0 -3V12" fill="none" stroke="#191412" stroke-width="3"/>'}</g>`;
// o: k, close, beasts[6], me{R,M,spawn,known,found[]}, cells{칸:종류}, sel, see[], zone[6]
function map(o) {
  const L = [[352, 86], [706, 432], [1040, 86], [372, 884], [706, 528], [1037, 884]]; let h = '';
  for (let z = 0; z < 6; z++) h += `<rect x="${18 + z % 3 * 461}" y="${z < 3 ? 48 : 482}" width="450" height="424" rx="16" fill="${o.mz === z ? '#2f2722' : '#261f1b'}"/><text x="${L[z][0]}" y="${L[z][1]}" text-anchor="middle" font-size="28" font-weight="600" fill="#a99780">${ZONES[z]}${o.zone ? ` ${Number(o.zone[z])}팀` : ''}</text>`;
  for (const [a, b] of EDGES) { const on = isOpen(a, o.k) && isOpen(b, o.k), A = XY[a], B = XY[b]; h += `<path d="M${A.x} ${A.y}L${B.x} ${B.y}" stroke="${on ? 'var(--road)' : '#3b312a'}" stroke-width="${on ? 9 : 4}" stroke-linecap="round" ${on ? '' : 'stroke-dasharray="2 14"'}/>`; }
  for (const { id, x, y } of NODES) {
    if (!isOpen(id, o.k)) { h += `<path d="M${x - 11} ${y - 11}l22 22m0-22l-22 22" stroke="#6b5b4e" stroke-width="5"/>`; continue; }
    const c = o.cells?.[id], ex = EXITS.includes(id), cc = CCTV.includes(id), shut = o.close?.includes(id), r = 33;
    const sh = (q, at) => ex || cc ? `<rect x="${x - q - 5}" y="${y - q}" width="${2 * q + 10}" height="${2 * q}" rx="6" ${at}/>` : `<circle cx="${x}" cy="${y}" r="${q}" ${at}/>`;
    h += `<g ${c ? `class="can" data-c="${id}"` : ''}>` + (c ? sh(43, `class="ring" fill="none" stroke="${c === 'hot' ? 'var(--red)' : 'var(--me)'}" stroke-width="7" ${c === 'hot' ? 'stroke-dasharray="13 8"' : ''}`) : '')
      + sh(r, `fill="${o.sel === id ? '#fff' : ex ? 'var(--red)' : shut ? '#8d7f70' : 'var(--paper)'}" stroke="#191412" stroke-width="3"`) + (cc ? sh(r - 6, 'fill="none" stroke="#191412" stroke-width="2.500"') : '')
      + `<text x="${x}" y="${y + 10}" text-anchor="middle" font-size="29" font-weight="700" fill="#1c1512">${id}</text></g>`;
  }
  const tag = (c, t, y = 47, w = 60) => isOpen(c, o.k) ? `<g transform="translate(${XY[c].x} ${XY[c].y + y})"><rect x="${-w / 2}" y="-13" width="${w}" height="25" rx="12" fill="#191412" stroke="var(--me)" stroke-width="2"/><text y="6" text-anchor="middle" font-size="18" fill="var(--me)">${t}</text></g>` : '';
  if (o.me) { if (o.me.spawn) h += tag(o.me.spawn, '스폰'); const fd = o.all ? [] : o.me.found || []; if (o.me.known && o.me.known !== o.me.spawn && !fd.some(f => f.c === o.me.known)) h += tag(o.me.known, '자료'); for (const f of fd) h += tag(f.c, `자료 ${f.r}R`, f.c === o.me.spawn ? 73 : 47, 84); }
  const n = {}; (o.beasts || []).forEach((c, t) => { if (c && t !== o.mt) { const i = n[c] = (n[c] ?? -1) + 1; h += beast(XY[c].x + 40 + i * 30, XY[c].y - 34 - i * 6, 'var(--red)', t + 1, .84); } });
  for (const q of o.see || []) if (XY[q.c]) h += q.p === 'R' ? person(XY[q.c].x - 6, XY[q.c].y + 42, '#ffc9bd', .95, Number(q.u) + 1 + '조') : beast(XY[q.c].x + 44, XY[q.c].y + 34, '#ffa594', Number(q.u) + 1, .8);
  if (o.all) {                              // 모든 조의 말과 자료 (관리자, 혼자 플레이의 전체 보기)
    for (const [c, l] of Object.entries(o.all.items)) if (l.length && XY[c]) { const g = l.filter(x => x === RULES.secret).length, w = l.length - g; h += `<g transform="translate(${XY[c].x} ${XY[c].y + 48})"><rect x="${w && g ? -54 : -32}" y="-13" width="${w && g ? 108 : 64}" height="26" rx="5" fill="#fff6df" stroke="#191412" stroke-width="2"/><text y="6" text-anchor="middle" font-size="18" font-weight="700" fill="#1c1512">${[w && `일반${w > 1 ? w : ''}`, g && `기밀${g > 1 ? g : ''}`].filter(Boolean).join('·')}</text></g>`; }
    const q = {}, w = {}; o.all.T.forEach((T, t) => { if (T.esc || !T.R || t === o.mt) return; const i = q[T.R] = (q[T.R] ?? -1) + 1; h += person(XY[T.R].x - 46 - i * 24, XY[T.R].y - 2, '#ffc9bd', .85, nm(t)); if (o.allM) { const j = w[T.M] = (w[T.M] ?? -1) + 1; h += beast(XY[T.M].x + 40 + j * 30, XY[T.M].y - 34 - j * 6, 'var(--red)', t + 1, .84); } });
  }
  if (o.me?.M) h += beast(XY[o.me.M].x - 6, XY[o.me.M].y - 52, 'var(--me)', '', .84);
  if (o.me?.R) h += person(XY[o.me.R].x - 45, XY[o.me.R].y - 4, 'var(--me)', .95);
  return `<div class="mapbox"><svg class="map" viewBox="8 38 1396 878" role="img" aria-label="캠퍼스 맵">${h}</svg></div>`;
}
const teamStrip = (v, mine) => `<div class="teams">${(v.order.length ? [...v.order, ...[0, 1, 2, 3, 4, 5].filter(t => !v.order.includes(t))] : [0, 1, 2, 3, 4, 5]).map(t => `<div class="tm ${v.turn === t ? 'on' : ''} ${mine === t ? 'mine' : ''} ${v.esc[t] ? 'end' : ''}">${nm(t)}<b>${v.pub ? fmt(v.pub.s[t]) + '점' : '0점'}</b><span class="sm dim">${v.esc[t] ? `${v.esc[t]}번째 탈출` : v.turn === t ? '지금 차례' : v.done.includes(t) ? '차례 끝' : v.order.includes(t) ? `${v.order.indexOf(t) + 1}번째` : e(ZONES[v.zones[t]])}</span></div>`).join('')}</div>`;

// ── 조 화면 ──
let sel = null, tab = 'move';
function teamView(t) {
  const S = H.G.S, T = S.T[t];
  return { t, g: H.seed, r: S.r, k: S.k, stage: S.stage, turn: S.turn, order: S.order, done: S.done, pub: S.pub, esc: S.T.map(x => x.esc), zones: S.T.map(x => x.z), rank: S.rank,
    T: { z: T.z, R: T.R, M: T.M, spawn: T.spawn, known: T.known, found: T.found, bag: T.bag, cap: T.cap, caps: T.caps, esc: T.esc, safe: T.safe, see: T.see },
    news: T.news.slice(-14), ears: T.ears.slice(-24), ps: H.G.pending().filter(p => p.who === t), };
}
function promptOf(v) {
  const p = v.ps[0]; if (!p) return { p: null };
  const cells = {}; if (p.kind === 'research') { p.walk.forEach(c => cells[c] = 'ok'); p.run.forEach(c => cells[c] = 'hot'); }
  else if (p.kind === 'beast') { p.cells.forEach(c => cells[c] = tab === 'attack' ? 'hot' : 'ok'); if (tab === 'attack') cells[p.from] = 'hot'; } else p.cells?.forEach(c => cells[c] = 'ok');
  return { p, cells };
}
const chips = (l, k) => `<div class="cells">${l.map(c => btn(`${k}:${e(c)}`, e(c), '', `aria-pressed="${sel === `${k}:${c}`}"`)).join('')}</div>`;
function promptHTML(v, p) {
  const N = RULES.noise, T = v.T;
  if (!p) { const wait = v.stage === 'end' ? `<h2>${v.rank.find(x => x.t === v.t).rank}위로 끝났어요</h2><p>총점 ${fmt(v.rank.find(x => x.t === v.t).s)}점입니다.</p>` : T.esc ? '<h2>탈출했어요</h2><p>남은 조의 경기가 끝날 때까지 기다려 주세요.</p>' : v.stage === 'setup' ? '<h2>스폰 지점을 냈어요</h2><p>다른 조가 고르면 시작합니다.</p>' : v.stage === 'order' ? '<h2>순서 정하기</h2><p>미니게임으로 진행 순서를 정합니다.</p>' : v.stage === 'reveal' ? `<h2>${v.r}라운드 공개</h2><p>괴생명체 위치와 점수를 확인하고 상의하세요.</p>` : v.turn >= 0 ? `<h2>${nm(v.turn)} 차례</h2><p>${v.done.includes(v.t) ? '이번 라운드 차례를 마쳤어요.' : v.turn === v.t ? '결과를 처리하고 있어요.' : `우리는 ${v.order.slice(v.order.indexOf(v.turn)).indexOf(v.t)}번째 뒤예요. 소리를 듣고 미리 상의하세요.`}</p>` : '<h2>판정 중</h2>'; return wait; }
  let h = '', go = '';
  if (p.kind === 'research') {
    const [a, c] = (sel || '').split(':');
    h = `<h2>연구팀 액션</h2><p class="dim">지금 ${e(T.R)}에 있어요.${T.safe >= v.r ? ' 이번 라운드가 끝날 때까지 잡히지 않아요.' : ''}</p><div class="acts"><div><div class="tip"><span>걷기</span><span class="dim">소리 ${N.walk}칸</span></div>${chips(p.walk, 'walk')}</div>
    <div><div class="tip"><span>달리기</span><span class="dim">소리 ${N.run}칸</span></div>${p.run.length ? chips(p.run, 'run') : '<p class="dim">갈 수 있는 칸이 없어요.</p>'}</div>
    <div class="g2">${btn('stay', '대기<br><span class="sm">소리 없음</span>', '', `aria-pressed="${sel === 'stay'}"`)}${btn('search', `수색<br><span class="sm">소리 ${N.search}칸</span>`, '', `aria-pressed="${sel === 'search'}"`)}${btn('detect', `탐지<br><span class="sm">가까운 자료 위치, 소리 ${N.detect}칸</span>`, 'w', `aria-pressed="${sel === 'detect'}"`)}</div>
    ${p.cctv ? `<div><div class="tip"><span>CCTV로 볼 구역</span><span class="dim">소리 ${N.cctv}칸</span></div><div class="cells">${ZONES.map((z, i) => btn('cctv:' + i, z, '', `aria-pressed="${sel === 'cctv:' + i}"`)).join('')}</div></div>` : ''}</div>`;
    go = a === 'walk' ? `${euro(c)} 걷기` : a === 'run' ? `${euro(c)} 달리기` : a === 'stay' ? '대기하기' : a === 'search' ? `${T.R} 수색하기` : a === 'detect' ? `${T.R}에서 탐지하기` : a === 'cctv' ? `${ZONES[c]} CCTV 보기` : '';
    if (a === 'run') h += `<p class="warn">도착한 칸에서 1칸 이내에 다른 조 괴생명체가 있으면 바로 잡혀요.</p>`;
  } else if (p.kind === 'beast') {
    const [a, c] = (sel || '').split(':');
    h = `<h2>괴생명체 액션</h2><p class="dim">괴생명체는 ${e(p.from)}에 있어요. 명령하면 연구팀이 있는 ${e(T.R)}에서 ${N.command}칸짜리 소리가 나요.</p><div class="acts">${btn('auto', '자율 행동<br><span class="sm">절반은 대기, 절반은 무작위로 1칸 이동</span>', '', `aria-pressed="${sel === 'auto'}"`)}
    <div class="g2">${btn('tab:move', '직접 이동', '', `aria-pressed="${tab === 'move'}"`)}${btn('tab:attack', '공격', '', `aria-pressed="${tab === 'attack'}"`)}</div>${chips(tab === 'move' ? p.cells : [p.from, ...p.cells], tab)}</div>`;
    go = a === 'auto' ? '자율 행동으로 두기' : a === 'move' ? `${euro(c)} 이동 명령` : a === 'attack' ? `${c} 공격 명령` : '';
  } else if (p.kind === 'foe') { h = `<h2>싸울 상대 고르기</h2><div class="cells acts">${p.teams.map(t => btn('foe:' + t, nm(t) + ' 괴생명체', '', `aria-pressed="${sel === 'foe:' + t}"`)).join('')}</div>`; go = sel ? `${nm(+sel.split(':')[1])}와 싸우기` : ''; }
  else {
    const q = { spawn: ['연구팀 시작 칸 고르기', `연구팀이 여기서 시작하고, 잡히면 이 칸으로 돌아와요. 번호가 큰 칸은 일찍 봉쇄돼요. ${p.beast ? `우리 괴생명체는 구역 가운데인 ${p.beast}에서 시작해요.` : '연구팀과 괴생명체가 여기서 함께 시작합니다.'}`], relocate: [`${p.piece === 'R' ? '연구팀' : '괴생명체'} 옮기기`, `${iga(p.from)} 봉쇄됐어요. 옮길 칸을 고르세요.`], respawn: ['돌아올 칸 고르기', '잡혔는데 스폰 지점이 봉쇄됐어요. 돌아올 칸을 고르세요.'], push: ['싸움에서 이겼어요', `${nm(p.loser)} 괴생명체(${p.from})를 어디로 보낼까요?`] }[p.kind];
    const c = sel?.split(':')[1]; h = `<h2>${q[0]}</h2><p class="dim">${e(q[1])}</p><div class="acts">${chips(p.cells, 'cell')}</div>`; go = c ? `${euro(c)} 정하기` : '';
  }
  return h + btn('ok', e(go || '고르면 여기를 누르세요'), sel?.startsWith('run') || sel?.startsWith('attack') ? 'hot' : 'go', go ? '' : 'disabled');
}
function answerOf(p) { const [a, c] = sel.split(':'); if (p.kind === 'research') return a === 'cctv' ? { a, z: +c } : c ? { a, v: c } : { a }; if (p.kind === 'beast') return c ? { b: a, v: c } : { b: a }; return p.kind === 'foe' ? +c : c; }
let lastP = null, lastScroll = '';
function drawTeam(v, close) {
  const { p, cells } = promptOf(v); const pk = p ? p.id + '-' + v.g : null; if (sel && p && !valid(p, answerOf(p))) sel = null; if (pk !== lastP) { sel = null; tab = 'move'; lastP = pk; }
  const T = v.T, sc = sel?.split(':')[1], old = app.querySelector('.mapbox')?.scrollLeft, mine = T.bag;
  const ears = v.ears.slice().reverse(), news = v.news.slice().reverse();
  render(`<div class="team"><header><h1 class="me">${nm(v.t)}</h1><p>${v.r ? `${v.r}라운드 · ${v.k}페이즈` : e(ZONES[T.z]) + '에서 시작'}</p><span class="clock big" id="clk"></span>${close.h ?? close}</header>${close.bar || ''}${teamStrip(v, v.t)}
  <div class="cols"><div class="stack">${map({ k: v.k, close: v.pub?.close, beasts: close.all ? null : v.pub?.M, all: close.all, allM: 1, me: T.esc ? null : T, mt: v.t, mz: v.r ? -1 : T.z, cells: cells, sel: XY[sc] ? sc : null, see: T.see?.l, zone: v.pub?.z })}<p class="sm dim">하늘색은 우리 말, ${close.all ? '나머지는 다른 조의 말과 자료의 지금 위치입니다.' : '붉은 괴생명체는 라운드를 시작할 때 공개된 위치입니다.'}</p>
  <section class="pan"><h3>우리 조 기록</h3><p style="margin-bottom:8px">일반 자료 ${mine.filter(x => x === 2).length}개, 기밀 자료 ${mine.filter(x => x === 5).length}개, 포획 ${fmt(T.cap)}점</p><div class="list">${news.map((n, i) => `<p class="${n.hot && i < 3 ? 'new' : n.hot ? '' : 'dim'}"><span class="dim sm">${n.r || '준비'}${n.r ? 'R' : ''}</span> ${e(n.m)}</p>`).join('')}</div></section></div>
  <div class="stack"><section class="pan stack" aria-live="polite">${close.panel || promptHTML(v, p)}</section><section class="pan"><h3>들은 소리</h3><div class="list">${ears.length ? ears.map(x => x.l.length ? `<div class="ear"><div class="h"><span>${nm(x.t)} 차례</span><span class="dim sm">${x.r}R</span></div>${x.l.map(q => `<div class="h"><span>연구팀(${e(q.R)}) <b>${q.a === null ? '못 들음' : q.a + '칸'}</b></span><span>괴생명체(${e(q.M)}) <b>${q.b === null ? '못 들음' : q.b + '칸'}</b></span></div>`).join('')}</div>` : `<p class="ear none dim sm">${x.r}R ${nm(x.t)} 차례: 들리지 않음</p>`).join('') : '<p class="dim">다른 조가 움직이면 소리가 난 칸까지의 거리가 나와요.</p>'}</div></section></div></div></div>`);
  const m = app.querySelector('.mapbox'), foc = T.M && p?.kind === 'beast' ? T.M : T.R || cells && Object.keys(cells)[0], key = pk + foc;
  if (m.scrollWidth > m.clientWidth) m.scrollLeft = key !== lastScroll && foc ? XY[foc].x / 1396 * m.scrollWidth - m.clientWidth / 2 : old || 0; lastScroll = key;
  onB = b => { if (b === 'ok') { if (!p || !sel) return; const a = answerOf(p); advance(p.id, a); return; }
    if (b.startsWith('tab:')) { tab = b.slice(4); sel = null; } else if (b.startsWith('c:')) { const c = b.slice(2); sel = p.kind === 'research' ? (p.walk.includes(c) ? 'walk:' : 'run:') + c : p.kind === 'beast' ? tab + ':' + c : 'cell:' + c; } else if (/^(walk|run|stay|search|detect|cctv|auto|move|attack|foe|cell)/.test(b)) sel = b; else return hostB(b); draw(); };
}

// ── 진행 ──
function save() { store.set({ seed: H.seed, v: H.v, log: H.log, el: H.el, rt: H.rt, timer: H.timer, all: H.all, me: H.me, fast: H.fast, fin: H.fin }); }
function start(s, me = s?.me ?? null) {     // me: 내가 맡은 조. null이면 여섯 조를 모두 직접 움직인다
  H = { seed: s?.seed ?? (Math.random() * 2 ** 31 | 0), v: s?.seed === undefined ? AQK.VERSION : s.v || 1, log: s?.log || [], el: s?.el || 0, rt: s?.rt || {}, tm: null, pause: false, order: [], timer: !!s?.timer, all: !!s?.all, admin: false, tool: 'R', at: 0, cell: null, msg: '', me, fast: !!s?.fast, fin: s?.fin || 0 };
  mode = 'play'; rebuild(); sync();
}
const isBot = p => H.me !== null && p.who !== 'host' && p.who !== H.me;
let botT = 0;
function runBots() {                       // 컴퓨터 조의 차례를 하나씩 진행. 관리자 모드에서는 멈춘다
  clearTimeout(botT); const p = H?.G.pending().find(isBot); if (!p || H.pause || H.admin) return;
  const g = H, wait = p.kind === 'research' ? (H.fast ? 150 : 1300) : p.kind === 'beast' ? (H.fast ? 60 : 500) : 0;
  botT = setTimeout(() => { if (H === g && !H.pause && !H.admin && H.G.pending().includes(p)) advance(p.id, BOT.choose(BOT.view(H.G.S, p.who), p), 1); }, wait);
}
function rebuild() { H.G = create(H.seed, H.v); for (const [i, v] of H.log) i ? H.G.answer(i, v) : H.G.edit(v); }
function edit(o) { H.msg = H.G.edit(o); if (!H.msg) { H.log.push([0, o]); H.order = H.order.filter(t => !H.G.S.T[t].esc); const S = H.G.S; if (S.stage === 'end' && !H.rt.end) { H.rt.end = H.el; H.fin = Date.now(); } if (!H.rt[S.r]) H.rt[S.r] = H.el; } sync(); }
function advance(id, v, bot) {
  if (!H.G.answer(id, v)) return; H.log.push(bot ? [id, v, 1] : [id, v]); H.order = [];
  const S = H.G.S; if (S.r && !H.rt[S.r]) H.rt[S.r] = H.el; if (S.stage === 'end' && !H.rt.end) { H.rt.end = H.el; H.fin = Date.now(); }
  sync();
}
function sync() {                          // 지금 단계에 맞는 제한 시간
  const S = H.G.S, p = H.G.pending()[0], kind = p?.kind === 'reveal' ? 'reveal' : p?.kind === 'research' || p?.kind === 'beast' ? 'turn' : null, key = kind && `${kind}-${S.r}-${S.turn}`;
  if (!kind) H.tm = null; else if (H.tm?.key !== key) { const total = 1000 * (kind === 'reveal' ? RULES.revealSec : RULES.turnSec(S.r)); H.tm = { key, kind, left: total }; }
  save(); draw(); runBots();
}
let last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = now - last; last = now;
  if (H && mode === 'play' && !H.pause && H.G.S.stage !== 'end') {
    if (H.G.S.r) H.el += dt;
    if (H.tm && H.timer && !isBot(H.G.pending()[0])) { H.tm.left -= dt; if (H.tm.left <= 0) { const p = H.G.pending()[0]; advance(p.id, fallback(p)); } }
  }
  const tm = H?.tm, k = document.getElementById('clk'); if (k) { k.textContent = tm && H.timer && !isBot(H.G.pending()[0]) ? clock(tm.left) : ''; k.classList.toggle('low', !!tm && H.timer && tm.left < 10000); }
}, 200);
function hostPanel() {
  const S = H.G.S, p = H.G.pending()[0];
  if (S.stage === 'end') { const x = S.rank, win = x.filter(q => q.rank === 1).map(q => nm(q.t)).join(', '), T = H.rt;
    return `<h2>${win} 우승</h2><table><tr><th>순위</th><th>자료</th><th>포획</th><th>탈출</th>${x.some(q => q.adj) ? '<th>조정</th>' : ''}<th>총점</th></tr>${x.map(q => `<tr><td>${q.rank}위 ${nm(q.t)}</td><td>${q.bag}</td><td>${fmt(q.cap)}</td><td>${q.e}</td>${x.some(q => q.adj) ? `<td>${fmt(q.adj)}</td>` : ''}<td><b>${fmt(q.s)}</b></td></tr>`).join('')}</table><h3 style="margin-top:8px">걸린 시간</h3><p>본게임 <b>${clock(T.end - (T[1] || 0))}</b> </p><p class="sm dim">${Object.keys(T).filter(k => k !== 'end').map(k => `${k}R ${clock((T[+k + 1] ?? T.end) - T[k])}`).join(' · ')}</p>`; }
  if (p.kind === 'order') return `<h2>${S.k}페이즈 진행 순서</h2><p class="dim">미니게임을 하고, 빠른 조부터 차례로 누르세요.</p><div class="g3">${p.teams.map(t => btn('ord:' + t, nm(t) + (H.order.includes(t) ? `<br><span class="sm">${H.order.indexOf(t) + 1}번째</span>` : ''), '', `aria-pressed="${H.order.includes(t)}"`)).join('')}</div>${btn('ordok', '이 순서로 진행', 'go', H.order.length === p.teams.length ? '' : 'disabled')}${btn('rand', '무작위로 정하기', 'sub')}`;
  if (p.kind === 'fight' && H.me !== null) { const u = p.a === H.me ? p.b : p.a; return `<h2>괴생명체 싸움</h2><p>${nm(u)} 괴생명체와 싸웁니다. 미니게임이 아직 정해지지 않아서 결과를 직접 고르거나 무작위로 정해요.</p>${btn('rand', '무작위로 정하기', 'go')}<div class="g2">${btn('win:' + H.me, '우리가 이김')}${btn('win:' + u, '우리가 짐')}</div>`; }
  if (p.kind === 'reveal') return `<h2>${S.r}라운드 공개</h2><p>괴생명체 위치와 점수를 확인하세요.${S.pub.close ? ' 회색 칸은 다음 라운드에 봉쇄됩니다.' : ''}${S.r >= RULES.escapeFrom ? ' 이번 라운드 끝에 A3이나 F1에 있으면 탈출합니다.' : ''}</p>${btn('next', `${nm(S.order[0])} 차례 시작`, 'go')}`;
  if (p.kind === 'fight') return `<h2>괴생명체 싸움</h2><p>${nm(p.a)}와 ${nm(p.b)}가 미니게임을 합니다. 이긴 조를 누르세요.</p><div class="g2">${btn('win:' + p.a, nm(p.a) + ' 승리', 'hot')}${btn('win:' + p.b, nm(p.b) + ' 승리', 'hot')}</div>${btn('rand', '무작위로 정하기', 'sub')}`;
}
function drawPlay() {
  const S = H.G.S, p = H.G.pending()[0]; if (H.admin) return drawAdmin();
  if (H.me !== null && p) {
    const mine = H.G.pending().some(q => q.who === H.me), last = S.T[H.me].ears.at(-1), bar = soloBar(), sound = last && last.r === S.r && !S.T[H.me].esc ? `<div class="ear"><b>방금 ${nm(last.t)} 차례</b>${last.l.length ? last.l.map(q => `<div>연구팀 ${q.a === null ? '못 들음' : q.a + '칸'}, 괴생명체 ${q.b === null ? '못 들음' : q.b + '칸'}</div>`).join('') : '<div class="dim">들린 소리 없음</div>'}</div>` : '';
    return drawTeam(teamView(H.me), { h: '', bar, all: H.all ? { T: S.T, items: S.items } : null, panel: p.who === 'host' ? hostPanel() : mine ? '' : `${promptHTML(teamView(H.me), null)}${sound}` });
  }
  if (p && p.who !== 'host') return drawTeam(teamView(p.who), { h: '', bar: soloBar(), all: H.all ? { T: S.T, items: S.items } : null });
  const v = teamView(0), wasOpen = [...app.querySelectorAll('details[open]')].map(d => d.id);
  render(`<header><h1>A Quiet KAIST</h1><p class="big" style="font-size:24px">${S.r} / ${RULES.rounds}라운드 · ${S.k}페이즈</p><span class="clock big" id="clk"></span></header>${soloBar()}${teamStrip(v, -1)}
  <div class="board ${S.stage === 'end' ? 'over' : ''}"><div class="stack">${map({ k: S.k, close: S.pub?.close, beasts: S.pub?.M, all: H.all ? { T: S.T, items: S.items } : null, allM: 0, zone: S.pub?.z, mz: -1 })}</div><div class="stack"><section class="pan stack" aria-live="polite">${hostPanel()}</section>${S.stage === 'end' ? certPanel() : ''}
  <section class="pan"><details id="dr"><summary>모든 조의 행동 기록 (비밀 포함)</summary>${btn('copy', '기록 복사', 'sub')}<div class="log">${e(logText())}</div></details><details id="dn"><summary>새 게임</summary><p class="sm dim" style="margin-bottom:8px">지금 판의 기록이 지워집니다.</p>${btn('new', '새 게임 시작', 'hot')}</details></section></div></div>`);
  for (const d of app.querySelectorAll('details')) d.open = wasOpen.includes(d.id);
  onB = hostB; if (S.stage === 'end') makeCert();
}
// ── 플레이 결과 ──
let cert = null, certN = 0, certT = 0;      // cert: 다 그려진 사진 파일. 공유 창은 누른 즉시 열어야 해서 미리 만들어 둔다
const certPanel = () => `<section class="pan stack"><h2>플레이 결과</h2><label class="stack" style="gap:6px">이름<input id="cname" maxlength="20" autocomplete="name" placeholder="이름을 적으면 사진에 들어가요" value="${e(myName.get() || '')}"></label>
  <img id="cimg" class="cert" alt="플레이 결과 사진" hidden><p id="cmsg" class="sm dim" role="status">사진을 만들고 있어요.</p>${btn('csave', '결과 사진 저장', 'go', 'disabled')}${btn('cshare', '사진 공유하기', '', 'hidden')}${btn('clog', '게임 로그 저장', 'sub')}</section>`;
function certData() {
  const S = H.G.S, mine = H.me === null ? null : S.rank.find(x => x.t === H.me), edits = H.log.filter(x => !x[0]).length, css = getComputedStyle(document.documentElement);
  const svg = map({ k: S.k, all: { T: S.T, items: S.items }, allM: 1, mz: -1, mt: H.me ?? undefined, me: mine && !S.T[H.me].esc ? { R: S.T[H.me].R, M: S.T[H.me].M } : null }).replace(/^<div[^>]*>|<\/div>$/g, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1396" height="878" font-family="sans-serif" ').replace(/var\((--\w+)\)/g, (_, k) => css.getPropertyValue(k).trim());
  return { name: (myName.get() || '').trim(), title: mine ? `${nm(H.me)} ${mine.rank}위` : `${S.rank.filter(x => x.rank === 1).map(x => nm(x.t)).join(', ')} 우승`, mode: mine ? '컴퓨터 다섯 조와 플레이' : '여섯 조를 모두 직접 플레이',
    rows: S.rank.map(q => ({ rank: q.rank, team: nm(q.t), bag: q.bag, cap: fmt(q.cap), esc: q.e, sum: fmt(q.s), me: q.t === H.me })),
    facts: [['끝낸 시각', H.fin ? CERT.when(H.fin) : '기록 없음'], ['플레이 시간', CERT.span(H.rt.end || 0)], ['진행', `${S.r}라운드까지`], ['직접 선택', `${H.log.filter(x => x[0] && !x[2]).length}번`], ...(edits ? [['관리자 수정', `${edits}번`]] : [])], code: CERT.code(H.seed, H.log), map: svg };
}
const certFile = (d, ext) => `AQuietKAIST_플레이결과_${d.name.replace(/[^\p{L}\p{N}]+/gu, '_') || '이름없음'}_${d.code}.${ext}`;
async function makeCert() {
  const n = ++certN, d = certData(), q = i => document.getElementById(i), b = k => app.querySelector(`[data-b=${k}]`); cert = null; b('csave').disabled = true;
  try {
    const cv = await CERT.draw(d), blob = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (n !== certN || !q('cimg')) return;
    cert = new File([blob], certFile(d, 'png'), { type: 'image/png' }); q('cimg').src = cv.toDataURL('image/png'); q('cimg').hidden = false;
    q('cmsg').textContent = CERT.kakao ? '카카오톡 안에서는 저장 버튼이 안 될 수 있어요. 안 되면 사진을 길게 누르거나 화면을 캡처하세요.' : '버튼으로 저장이 안 되면 사진을 길게 눌러 저장하세요.';
    b('csave').disabled = false; b('cshare').hidden = CERT.ios || !CERT.canShare(cert);
  } catch { if (n === certN && q('cmsg')) q('cmsg').textContent = '사진을 만들지 못했어요. 이 화면을 캡처하거나 게임 로그를 저장하세요.'; }
}
function certB(b) {
  if (b === 'clog') { const d = certData(); return CERT.download(new Blob(['\ufeff' + [`A Quiet KAIST 게임 로그`, `이름: ${d.name || '이름 없음'}`, `결과: ${d.title} (${d.mode})`, ...d.facts.map(f => f.join(': ')), `게임 번호: ${d.code}`, '', ...d.rows.map(r => `${r.rank}위 ${r.team}: 자료 ${r.bag}, 포획 ${r.cap}, 탈출 ${r.esc}, 총점 ${r.sum}`), '', logText(), '', '다시 재생할 때 쓰는 기록', JSON.stringify({ seed: H.seed, v: H.v, me: H.me, log: H.log })].join('\r\n')], { type: 'text/plain' }), certFile(d, 'txt')); }
  if (!cert) return;
  // 아이폰은 내려받으면 사진첩이 아니라 파일 앱에 들어가서 공유 창의 "이미지 저장"을 쓴다
  if ((b === 'cshare' || CERT.ios) && CERT.canShare(cert)) navigator.share({ files: [cert] }).catch(x => { if (x.name !== 'AbortError') CERT.download(cert, cert.name); }); else CERT.download(cert, cert.name);
}
app.addEventListener('input', ev => { if (ev.target.id !== 'cname') return; myName.set(ev.target.value); certN++; cert = null; app.querySelector('[data-b=csave]').disabled = true; clearTimeout(certT); certT = setTimeout(() => { if (document.getElementById('cname')) makeCert(); }, 350); });
const soloBar = () => `<div class="bar row">${H.me === null ? '' : btn('fast', H.fast ? '컴퓨터 빠르게' : '컴퓨터 보통 속도', 'sub', `aria-pressed="${H.fast}"`)}${btn('soloall', H.all ? '모든 조 정보 보는 중' : '모든 조 정보 보기', 'sub', `aria-pressed="${H.all}"`)}${btn('timer', H.timer ? '제한 시간 켜짐' : '제한 시간 꺼짐', 'sub', `aria-pressed="${H.timer}"`)}${H.G.S.stage === 'setup' ? (H.me === null ? btn('rand', '스폰 모두 무작위로', 'sub') : '') : ''}${btn('undo', '되돌리기', 'sub', H.log.length ? '' : 'disabled')}${btn('admin', '관리자 모드', 'sub')}${btn('home', '나가기', 'sub')}</div>${H.all && H.G.S.log.length ? `<p class="last sm">${H.G.S.log.slice(-3).map(l => e(l.m)).join('<br>')}</p>` : ''}`;
// ── 관리자 모드 ──
const TOOLS = { R: '연구팀 옮기기', M: '괴생명체 옮기기', spawn: '스폰 바꾸기', items: '자료 놓기' };
const step = (label, val, dn, up) => `<div class="step"><span>${label}</span>${btn(dn, '−', '', `aria-label="${label} 줄이기"`)}<b>${val}</b>${btn(up, '+', '', `aria-label="${label} 늘리기"`)}</div>`;
function drawAdmin() {
  const S = H.G.S, t = H.at, T = S.T[t];
  if (!S.r) { render(`<div class="cover"><h2>아직 고칠 것이 없어요</h2><p>여섯 조가 스폰 지점을 모두 고르면 수정할 수 있어요. 그 전에는 되돌리기를 쓰세요.</p>${btn('adclose', '돌아가기', 'go')}</div>`); onB = hostB; return; }
  const nn = T.bag.filter(x => x === RULES.normal).length, ns = T.bag.length - nn, cells = {}, c = H.cell, it = c ? S.items[c] || [] : [], cn = it.filter(x => x === RULES.normal).length, cs = it.length - cn;
  for (const n of NODES) if (H.tool === 'spawn' || isOpen(n.id, S.k)) cells[n.id] = 'ok';
  const safe = T.safe >= S.r ? T.safe : 0, end = S.stage === 'end', b = (o, l, cls = '', x = '') => btn('ed:' + e(JSON.stringify(o)), l, cls, x);
  const turnNow = H.G.pending().some(p => p.kind === 'research' || p.kind === 'beast');
  render(`<header><h1>관리자 모드</h1><p>${S.r}라운드 · ${S.k}페이즈${S.turn >= 0 ? ` · ${nm(S.turn)} 차례` : ''}</p>${btn('adclose', '관리자 모드 닫기', 'hot')}</header>
  <div class="board"><div class="stack"><div class="row tools">${Object.entries(TOOLS).map(([k, l]) => btn('adtool:' + k, k === 'items' ? l : `${nm(t)} ${l}`, '', `aria-pressed="${H.tool === k}"`)).join('')}</div>
  ${map({ k: S.k, close: S.pub?.close, all: { T: S.T, items: S.items }, allM: 1, mt: t, me: T.esc ? null : { R: T.R, M: T.M, spawn: T.spawn }, cells: H.tool !== 'items' && T.esc ? null : cells, sel: H.tool === 'items' ? c : null, mz: -1 })}
  <p class="${H.msg ? 'warn' : 'dim'}" role="status">${e(H.msg || (H.tool === 'items' ? '자료를 놓거나 뺄 칸을 누르세요.' : `맵에서 칸을 누르면 ${nm(t)}의 말이 바로 옮겨져요. 하늘색이 ${nm(t)}예요.`))}</p>
  <section class="pan"><h3>최근 기록</h3><div class="log">${e(logText().split('\n').slice(-12).reverse().join('\n'))}</div></section></div>
  <div class="stack">${H.tool === 'items' ? `<section class="pan stack"><h2>${c ? `${c}의 자료` : '맵의 자료'}</h2>${c ? step('일반', cn, `edi:${cn - 1}:${cs}`, `edi:${cn + 1}:${cs}`) + step('기밀', cs, `edi:${cn}:${cs - 1}`, `edi:${cn}:${cs + 1}`) : '<p class="dim">맵에서 칸을 먼저 누르세요.</p>'}</section>` : ''}
  <section class="pan stack"><div class="g3">${[0, 1, 2, 3, 4, 5].map(x => btn('adt:' + x, nm(x), '', `aria-pressed="${x === t}"`)).join('')}</div><p><b>${nm(t)} ${fmt(AQK.score(T))}점</b> <span class="dim sm">포획 ${fmt(T.cap)}점 포함</span></p>
  ${step('일반 자료', nn, `edb:${nn - 1}:${ns}`, `edb:${nn + 1}:${ns}`)}${step('기밀 자료', ns, `edb:${nn}:${ns - 1}`, `edb:${nn}:${ns + 1}`)}${step('점수 조정', (T.adj > 0 ? '+' : '') + fmt(T.adj), `eda:${T.adj - 1}`, `eda:${T.adj + 1}`)}
  <div><p class="tip">잡히지 않게 보호</p><div class="g3">${b({ op: 'safe', t, r: S.r - 1 }, '없음', '', `aria-pressed="${!safe}"`)}${b({ op: 'safe', t, r: S.r }, '이번 라운드', '', `aria-pressed="${safe === S.r}"`)}${b({ op: 'safe', t, r: S.r + 1 }, '다음 라운드까지', '', `aria-pressed="${safe > S.r}"`)}</div></div>
  <div><p class="tip">이번 라운드 차례</p><div class="g2">${b({ op: 'done', t, v: false }, '남음', '', `aria-pressed="${!S.done.includes(t)}" ${end ? 'disabled' : ''}`)}${b({ op: 'done', t, v: true }, '끝남', '', `aria-pressed="${S.done.includes(t)}" ${end ? 'disabled' : ''}`)}</div></div>
  <div><p class="tip">탈출</p><div class="cells row">${[0, 1, 2, 3, 4, 5, 6].map(n => b({ op: 'esc', t, n }, n ? n + '번째' : '안 함', '', `aria-pressed="${T.esc === n}"`)).join('')}</div></div></section>
  <section class="pan stack"><h3>진행 바꾸기</h3>${b({ op: 'skip' }, S.turn >= 0 ? `${nm(S.turn)} 차례 건너뛰기` : '지금 차례 건너뛰기', '', turnNow ? '' : 'disabled')}${b({ op: 'endRound' }, '이번 라운드 바로 끝내기', '', turnNow || S.stage === 'reveal' ? '' : 'disabled')}
  <div><p class="tip">이번 라운드가 끝나면</p><div class="cells row">${b({ op: 'jump', r: 0 }, '그대로', '', `aria-pressed="${!S.jump}" ${end ? 'disabled' : ''}`)}${Array.from({ length: RULES.rounds }, (_, i) => b({ op: 'jump', r: i + 1 }, i + 1 + 'R', '', `aria-pressed="${S.jump === i + 1}" ${end ? 'disabled' : ''}`)).join('')}${b({ op: 'jump', r: RULES.rounds + 1 }, '게임 종료', '', `aria-pressed="${S.jump > RULES.rounds}" ${end ? 'disabled' : ''}`)}</div></div>
  ${H.tm && H.timer ? `<p class="tip">남은 시간 ${clock(H.tm.left)}</p><div class="g2">${btn('adtime:30', '30초 더하기')}${btn('adtime:0', '처음부터 다시')}</div>` : ''}
  ${b({ op: 'pub' }, '공개 화면을 지금 위치와 점수로 갱신')}<p class="sm dim">말과 점수를 고쳐도 공개 화면은 다음 라운드에 바뀝니다. 바로 보여주려면 위 버튼을 누르세요.</p>${btn('undo', '직전 수정이나 선택 되돌리기', 'sub', H.log.length ? '' : 'disabled')}</section></div></div>`);
  onB = hostB;
}
const logText = () => H.G.S.log.map(l => `${l.r ? l.r + 'R' : '준비'} ${l.m}`).join('\n');
function hostB(b) {
  if (/^c(save|share|log)$/.test(b)) return certB(b);
  const [a, c, c2] = b.split(':'), p = H?.G.pending()[0], t = H?.at;
  if (H && a !== 'c' && !a.startsWith('ed')) H.msg = '';
  if (a === 'admin') { H.admin = true;  H.was = H.pause; H.pause = true; H.at = H.me ?? (p && p.who !== 'host' ? p.who : H.at); H.cell = null; }
  if (a === 'adclose') { H.admin = false; H.pause = H.was; draw(); return runBots(); }
  if (a === 'adtool') H.tool = c; if (a === 'adt') { H.at = +c; if (H.tool === 'items') H.tool = 'R'; }
  if (a === 'adtime' && H.tm) { H.tm.left = +c ? H.tm.left + 1000 * c : 1000 * (H.tm.kind === 'reveal' ? RULES.revealSec : RULES.turnSec(H.G.S.r)); }
  if (a === 'c' && H.admin) { if (H.tool === 'items') H.cell = c; else return edit({ op: 'piece', t, p: H.tool, c }); }
  if (a === 'ed') return edit(JSON.parse(b.slice(3)));
  if (a === 'edi') return edit({ op: 'items', c: H.cell, n: +c, s: +c2 }); if (a === 'edb') return edit({ op: 'bag', t, n: +c, s: +c2 }); if (a === 'eda') return edit({ op: 'adj', t, v: +c });
  if (a === 'soloall') { H.all = !H.all; save(); } if (a === 'timer') { H.timer = !H.timer; if (H.tm) H.tm.left = 1000 * (H.tm.kind === 'reveal' ? RULES.revealSec : RULES.turnSec(H.G.S.r)); save(); }
  if (a === 'fast') { H.fast = !H.fast; save(); draw(); return runBots(); }
  if (a === 'home') { clearTimeout(botT); save(); H = null; mode = 'home'; return draw(); }
  if (a === 'undo') { while (H.log.length > 1 && H.log.at(-1)[2]) H.log.pop(); H.log.pop(); rebuild(); H.tm = null; for (const k in H.rt) if (k === 'end' ? H.G.S.stage !== 'end' : +k > H.G.S.r) delete H.rt[k]; if (!H.rt.end) H.fin = 0; return sync(); }
  if (a === 'next' && p?.kind === 'reveal') { H.pause = false; return advance(p.id, 1); }
  if (a === 'win' && p?.kind === 'fight') return advance(p.id, +c);
  if (a === 'ord') { const t = +c; H.order = H.order.includes(t) ? H.order.filter(x => x !== t) : [...H.order, t]; }
  if (a === 'ordok' && p?.kind === 'order') return advance(p.id, H.order);
  if (a === 'rand') { for (const q of H.G.pending()) advance(q.id, fallback(q)); return; }
  if (a === 'copy') navigator.clipboard?.writeText(logText()).then(() => { const q = app.querySelector('[data-b=copy]'); if (q) q.textContent = '복사했어요'; }).catch(() => {}); if (a === 'copy') return;
  if (a === 'new') { H.seed = Math.random() * 2 ** 31 | 0; H.v = AQK.VERSION; H.log = []; H.el = 0; H.rt = {}; H.fin = 0; H.tm = null; H.pause = false; H.order = []; rebuild(); return sync(); }
  draw();
}

// ── 시작 화면 ──
function drawHome() {
  const so = store.get(), win = (x, y, n, m, w = 26, h = 30) => Array.from({ length: n * m }, (_, i) => `<rect x="${x + i % n * (w + 14)}" y="${y + Math.floor(i / n) * (h + 18)}" width="${w}" height="${h}" fill="${i === 9 ? '#ffd9a0' : '#1b1614'}"/>`).join('');
  render(`<div class="home"><div class="art"><svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1200" height="460" fill="#15100e"/><circle cx="930" cy="96" r="46" fill="#efe3cc"/><circle cx="950" cy="84" r="42" fill="#15100e"/><path d="M0 250H140V200H330V260H520V230H700V280H1200V460H0Z" fill="#211a17"/><path d="M560 120H900V460H560Z" fill="#2b221e"/><path d="M860 120H900V460H860Z" fill="#231b18"/>${win(590, 150, 6, 5)}<path d="M0 400Q300 376 620 398T1200 388V460H0Z" fill="#3a2e27"/><path d="M496 392L830 326V430Z" fill="#ffe7b8" opacity=".22"/>${person(470, 386, '#86dcee', 1.5)}${beast(1010, 352, '#ff5a3c', '', 2.7)}</svg><h1>A Quiet<br>KAIST</h1></div>
  <div class="in">${CERT.kakao ? `<section class="stack w"><h2>다른 브라우저로 열어 주세요</h2><p>카카오톡 안에서는 결과 사진이 저장되지 않을 수 있어요. 시작하기 전에 아래 버튼을 누르거나, 카카오톡 메뉴에서 다른 브라우저로 열기를 고르세요.</p><a class="btn" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">다른 브라우저로 열기</a></section>` : ''}${so?.log?.length ? `<section class="stack w"><h2>하던 게임</h2>${btn('resume', `${so.me == null ? '여섯 조 모두 직접' : `${nm(so.me)}로 컴퓨터와`} 하던 게임 이어하기`, 'go')}</section>` : ''}<section class="stack"><h2>컴퓨터와 하기</h2><p>내가 맡을 조를 고르세요. 나머지 다섯 조는 컴퓨터가 움직여요. 컴퓨터도 자기 조가 들은 소리와 공개된 정보만 보고 둡니다.</p><div class="g3">${[0, 1, 2, 3, 4, 5].map(t => btn('vs:' + t, nm(t), 'go')).join('')}</div></section>
  <section class="stack"><h2>여섯 조 모두 직접</h2><p>한 사람이 여섯 조를 차례대로 움직이며 룰을 시험합니다.</p>${btn('start', '시작', 'go')}</section>
  <section class="stack"><h2>목표</h2><p>다른 조의 괴생명체를 피해 자료를 모으고, 13라운드부터 A3이나 F1로 탈출하세요. 일반 자료 ${RULES.normal}점, 기밀 자료 ${RULES.secret}점, 포획 ${RULES.capture}점, 탈출은 순서대로 ${RULES.escape.join(', ')}점입니다. 게임이 끝나면 플레이 결과 사진을 저장할 수 있어요.</p></section></div></div>`);
  onB = b => b === 'resume' ? start(so) : start(null, b === 'start' ? null : +b.slice(3));
}
function render(h) { const f = document.activeElement?.dataset?.b, ls = [...app.querySelectorAll('.list,.log')].map(x => x.scrollTop); app.innerHTML = h; if (f) app.querySelector(`[data-b="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); app.querySelectorAll('.list,.log').forEach((x, i) => { x.scrollTop = ls[i] || 0; }); }
function draw() { mode === 'home' ? drawHome() : drawPlay(); }
app.addEventListener('click', ev => { const b = ev.target.closest('[data-b]'), c = ev.target.closest('[data-c]'); if (b) onB?.(b.dataset.b); else if (c) onB?.('c:' + c.dataset.c); });
draw();
}
