{
const { RULES, ZONES, mapOf, rulesOf, score, fmt, nm, create, fallback, ro, iga: iga0, say, valid } = AQK;
const app = document.getElementById('app');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cn = c => e(say(c)), euro = c => say(ro(c)), iga = c => say(iga0(c));   // 칸 이름. G0은 '탈출구'로 쓴다
const exitName = v => v > 3 ? '탈출구' : 'A3이나 F1';
const mem = {}, box = (st, k) => ({ get() { try { return JSON.parse(st()[k] ?? 'null'); } catch { return mem[k] ?? null; } }, set(v) { mem[k] = v; try { v === null ? st().removeItem(k) : st().setItem(k, JSON.stringify(v)); } catch {} } });
const store = box(() => localStorage, 'aqk-solo-v1'), myName = box(() => localStorage, 'aqk-name');
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const btn = (b, t, c = '', x = '') => `<button data-b="${b}" class="${c}" ${x}>${t}</button>`;
let mode = 'home', H = null, onB = null;

// ── 그림 ──
const person = (x, y, c, s = 1, n = '') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 26V6Q-14 -7 0 -7Q14 -7 14 6V26Z" fill="${c}" stroke="#191412" stroke-width="3"/><path d="M-5 -6L0 4L5 -6M0 4V26" fill="none" stroke="#191412" stroke-width="2.500"/><circle cy="-17" r="11" fill="${c}" stroke="#191412" stroke-width="3"/>${n ? `<text y="-34" text-anchor="middle" font-size="24" font-weight="700" fill="${c}" stroke="#191412" stroke-width="6" paint-order="stroke">${n}</text>` : ''}</g>`;
const beast = (x, y, c, n = '', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#191412', 11], [c, 6]].map(([k, w]) => `<path d="M-10 -4L-29 -17L-36 8M10 -4L29 -17L36 8M-10 6L-25 6L-27 29M10 6L25 6L27 29" stroke="${k}" stroke-width="${w}"/>`).join('')}</g><path d="M-17 -8Q-17 -27 0 -27Q17 -27 17 -8Q17 14 0 22Q-17 14 -17 -8Z" fill="${c}" stroke="#191412" stroke-width="3"/>${n ? `<text y="6" text-anchor="middle" font-size="25" font-weight="700" fill="#1f0904">${n}</text>` : '<path d="M-9 -12Q0 -20 9 -12M-9 -3Q0 -11 9 -3M0 -3V12" fill="none" stroke="#191412" stroke-width="3"/>'}</g>`;
// o: v(룰 번호), k, close, beasts[6], me{R,M,spawn,known,found[]}, cells{칸:종류}, sel, see[], zone[6], common, all(모든 조의 말과 자료). 바닥은 board.js가 그린다
function map(o) {
  const B = BOARD.of(o.v, o.tall), { POS, M } = B, big = B.tall ? 1.3 : 1, { x: edge, y: top } = BOARD.frame(B, o.k), at = {}, spot = c => at[c] ??= { M: [], R: [], low: [] }, ME = 'var(--me)', INK = '#0d1015';
  (o.beasts || []).forEach((c, t) => { if (c && t !== o.mt) spot(c).M.push({ c: 'var(--red)', n: t + 1 }); });
  for (const q of o.see || []) if (POS[q.c]) spot(q.c)[q.p].push(q.p === 'R' ? { c: '#ffc9bd', n: nm(+q.u) } : { c: '#ffa594', n: +q.u + 1 });
  if (o.all) {                              // 관리자 모드, 모든 조 정보 보기, 결과 사진
    const { secret } = rulesOf(o.v);
    for (const [c, l] of Object.entries(o.all.items)) if (l.length && POS[c]) { const g = l.filter(x => x === secret).length, w = l.length - g; spot(c).low.push([[w && `일반${w > 1 ? w : ''}`, g && `기밀${g > 1 ? g : ''}`].filter(Boolean).join('·'), '#fff6df', INK]); }
    o.all.T.forEach((T, t) => { if (T.esc || !T.R || t === o.mt) return; spot(T.R).R.push({ c: '#ffc9bd', n: nm(t) }); if (o.allM) spot(T.M).M.push({ c: 'var(--red)', n: t + 1 }); });
  }
  if (o.me) {
    if (o.me.M) spot(o.me.M).M.unshift({ c: ME, n: '' }); if (o.me.R) spot(o.me.R).R.unshift({ c: ME, n: '' });
    const sp = o.me.spawn, low = {}; if (!o.all) { if (o.me.known) low[o.me.known] = '자료'; for (const f of o.me.found || []) low[f.c] = `자료 ${f.r}R`; }   // 조사로 찾은 칸과 알아낸 라운드
    if (sp) low[sp] = low[sp] ? `스폰·${low[sp]}` : '스폰'; for (const c in low) spot(c).low.push([low[c], INK, ME]);
  }
  let h = BOARD.ground(B, { ...o, me: ME }), pieces = '', labels = '';
  for (const { id } of [...M.NODES].sort((a, b) => POS[a.id].y - POS[b.id].y)) {
    const { x, y } = POS[id], q = at[id], r = B.R, out = M.EXITS.includes(id) && M.isSafe(id) ? 34 : 0;
    h += BOARD.cell(B, id, o.k, { can: o.cells?.[id], sel: o.sel === id, soon: o.close?.includes(id), me: ME, red: 'var(--red)' }); labels += BOARD.num(B, id, o.k, o.sel === id);
    if (!q || !M.isOpen(id, o.k)) continue;
    q.M.forEach((m, i) => { pieces += beast(x + (i - (q.M.length - 1) / 2) * 66 * big, Math.max(top + 44 * big, y - r - 20 * big - i % 2 * 10), m.c, m.n, 1.45 * big); });
    q.R.forEach((m, i) => { const side = B.tall && x < edge + 150 ? 1 : -1; pieces += person(x + side * (r + 14 + out + i * 42 * big), y + 4, m.c, 1.65 * big, m.n); });
    q.low.forEach(([t, bg, ink], i) => { const w = [...t].reduce((a, c) => a + (c > '~' ? 27 : 16), 18) * big, v = y + r + 6 + i * 32 * big; labels += `<rect x="${x - w / 2}" y="${v - 17 * big}" width="${w}" height="${34 * big}" rx="6" fill="${bg}" stroke="${INK}" stroke-width="2"/><text x="${x}" y="${v + 9 * big}" text-anchor="middle" font-size="${27 * big}" font-weight="700" fill="${ink}">${t}</text>`; });
  }
  return `<div class="mapbox">${BOARD.svg(B, h + pieces + labels, BOARD.frame(B, o.k))}</div>`;
}
const inCommon = v => v.pub?.z ? v.esc.filter(x => !x).length - v.pub.z.reduce((a, b) => a + b, 0) : 0;   // 구역별 팀 수에 들어가지 않은 팀은 공동구역에 있다
// 다른 조의 점수는 라운드를 시작할 때 공개된 값이고, 우리 조 점수는 바로 바뀐다
const teamStrip = (v, mine) => `<div class="teams">${(v.order.length ? [...v.order, ...[0, 1, 2, 3, 4, 5].filter(t => !v.order.includes(t))] : [0, 1, 2, 3, 4, 5]).map(t => `<div class="tm ${v.turn === t ? 'on' : ''} ${mine === t ? 'mine' : ''} ${v.esc[t] ? 'end' : ''}">${nm(t)}<b>${t === mine && v.r ? fmt(score(v.T, v.v)) + '점' : v.pub ? fmt(v.pub.s[t]) + '점' : '0점'}</b><span class="sm dim">${v.esc[t] ? `${v.esc[t]}번째 탈출` : v.turn === t ? '지금 차례' : v.done.includes(t) ? '차례 끝' : v.order.includes(t) ? `${v.order.indexOf(t) + 1}번째` : e(ZONES[v.zones[t]])}</span></div>`).join('')}</div>`;

// ── 조 화면 ──
let sel = null, tab = '';
function teamView(t) {
  const S = H.G.S, T = S.T[t];
  return { t, g: H.seed, v: S.v, r: S.r, k: S.k, stage: S.stage, turn: S.turn, order: S.order, done: S.done, pub: S.pub, esc: S.T.map(x => x.esc), zones: S.T.map(x => x.z), rank: S.rank,
    T: { z: T.z, R: T.R, M: T.M, spawn: T.spawn, known: T.known, found: T.found, bag: T.bag, cap: T.cap, adj: T.adj, caps: T.caps, esc: T.esc, safe: T.safe, see: T.see, rest: !!T.rest },
    news: T.news.slice(-60), ears: T.ears.slice(-80), ps: H.G.pending().filter(p => p.who === t), };
}
function promptOf(v) {
  const p = v.ps[0]; if (!p) return { p: null };
  const cells = {};
  if (p.kind === 'research') { if (tab !== 'run') p.walk.forEach(c => cells[c] = 'ok'); if (tab !== 'walk') p.run.forEach(c => cells[c] = 'hot'); }
  else if (p.kind === 'beast') { p.cells.forEach(c => cells[c] = tab === 'attack' ? 'hot' : 'ok'); if (tab === 'attack') cells[p.from] = 'hot'; } else p.cells?.forEach(c => cells[c] = 'ok');
  return { p, cells };
}
const chips = (l, k) => `<div class="cells">${l.map(c => btn(`${k}:${e(c)}`, cn(c), '', `aria-pressed="${sel === `${k}:${c}`}"`)).join('')}</div>`;
// 부가 설명은 넣지 않는다. 고르는 데 꼭 필요한 글만 짧게 쓴다
function promptHTML(v, p) {
  const N = RULES.noise, T = v.T;
  if (!p) { const wait = v.stage === 'end' ? `<h2>${v.rank.find(x => x.t === v.t).rank}위로 끝났어요</h2><p>총점 ${fmt(v.rank.find(x => x.t === v.t).s)}점입니다.</p>` : T.esc ? '<h2>탈출했어요</h2>' : v.stage === 'setup' ? '<h2>다른 조를 기다리는 중</h2>' : v.stage === 'order' ? '<h2>순서 정하기</h2>' : v.stage === 'reveal' ? `<h2>${v.r}라운드 공개</h2>${v.pub.drop ? `<p>기밀 자료 ${rulesOf(v.v).drops}개가 떨어졌어요.</p>` : ''}` : v.turn >= 0 ? `<h2>${nm(v.turn)} 차례</h2><p>${v.done.includes(v.t) ? '이번 라운드 차례를 마쳤어요.' : v.turn === v.t ? '' : ago(v) === 1 ? '다음이 우리 차례예요.' : `${ago(v)}번째 뒤가 우리 차례예요.`}</p>` : '<h2>판정 중</h2>'; return wait; }
  const old = v.v < 4, cam = tab === 'cctv' ? `<div class="cells zones">${mapOf(v.v).ZONES.map((z, i) => btn('cctv:' + i, z, '', `aria-pressed="${sel === 'cctv:' + i}"`)).join('')}</div>` : '';
  let h = '', go = ''; const [a, c] = (sel || '').split(':');
  const act = (k, name, note, off) => btn('act:' + k, `${name}<span class="sm">${note}</span>`, '', `aria-pressed="${tab === k}" ${off ? 'disabled' : ''}`);
  if (p.kind === 'research') {
    h = `<h2>연구팀 액션</h2>${T.safe >= v.r ? '<p class="dim sm">이번 라운드에는 잡히지 않아요.</p>' : ''}${T.rest ? '<p class="warn sm">괴생명체는 이번 차례에 쉬어요.</p>' : ''}<div class="acts ${p.cctv ? old ? 'n6' : 'n6 one' : 'n5'}">${act('walk', '걷기', `소리 ${N.walk}칸`)}${act('run', '달리기', `소리 ${N.run}칸`, !p.run.length)}${act('search', '획득', `소리 ${N.search}칸`)}${act('detect', '조사', `소리 ${N.detect}칸`)}${act('stay', '대기', '무음')}${p.cctv ? act('cctv', 'CCTV', old ? `소리 ${N.cctv}칸` : '1회용') : ''}</div>`
      + (tab === 'walk' ? chips(p.walk, 'walk') : tab === 'run' ? chips(p.run, 'run') + (T.safe >= v.r ? '' : '<p class="warn sm">1칸 안에 괴생명체가 있으면 잡혀요.</p>') : cam);
    go = a === 'walk' ? `${euro(c)} 걷기` : a === 'run' ? `${euro(c)} 달리기` : a === 'stay' ? '대기하기' : a === 'search' ? `${say(T.R)}에서 자료 획득하기` : a === 'detect' ? `${say(T.R)}에서 조사하기` : a === 'cctv' ? `${mapOf(v.v).ZONES[c]} CCTV 보기` : '';
  } else if (p.kind === 'beast') {
    h = `<h2>괴생명체 액션</h2><div class="acts ${!old && p.cctv ? 'n4' : 'n3'}">${act('move', '직접 이동', `소리 ${N.command}칸`)}${act('attack', '공격', `소리 ${N.command}칸`)}${act('auto', '자율 행동', '절반 대기')}${!old && p.cctv ? act('cctv', 'CCTV', '1회용') : ''}</div>`
      + (tab === 'cctv' ? cam : tab === 'auto' ? '' : chips(tab === 'attack' ? [p.from, ...p.cells] : p.cells, tab));
    go = a === 'cctv' ? `${mapOf(v.v).ZONES[c]} CCTV 보기` : a === 'auto' ? '자율 행동으로 두기' : a === 'move' ? `${euro(c)} 이동 명령` : a === 'attack' ? `${c} 공격 명령` : '';
  } else if (p.kind === 'foe') { h = `<h2>싸울 상대 고르기</h2><div class="cells">${p.teams.map(t => btn('foe:' + t, nm(t) + ' 괴생명체', '', `aria-pressed="${sel === 'foe:' + t}"`)).join('')}</div>`; go = sel ? `${nm(+sel.split(':')[1])}와 싸우기` : ''; }
  else {
    const q = { spawn: ['연구팀 시작 칸 고르기', `잡히면 이 칸으로 돌아와요.${p.beast ? ` 괴생명체는 ${p.beast}에서 시작해요.` : ''}`], relocate: [`${p.piece === 'R' ? '연구팀' : '괴생명체'} 옮기기`, `${iga(p.from)} 봉쇄됐어요.`], respawn: ['돌아올 칸 고르기', '스폰 지점이 봉쇄됐어요.'], push: ['싸움에서 이겼어요', `${nm(p.loser)} 괴생명체(${p.from})를 어디로 보낼까요?`] }[p.kind];
    h = `<h2>${q[0]}</h2><p class="dim sm">${e(q[1])}</p>${chips(p.cells, 'cell')}`; go = c ? `${euro(c)} 정하기` : '';
  }
  return h + btn('ok', e(go || (p.kind === 'research' && !tab ? '액션을 고르세요' : '칸을 고르세요')), sel?.startsWith('run') || sel?.startsWith('attack') ? 'hot' : 'go', go ? '' : 'disabled');
}
function answerOf(p) { const [a, c] = sel.split(':'); if (a === 'cctv') return p.kind === 'beast' ? { b: a, z: +c } : { a, z: +c }; if (p.kind === 'research') return c ? { a, v: c } : { a }; if (p.kind === 'beast') return c ? { b: a, v: c } : { b: a }; return p.kind === 'foe' ? +c : c; }
// 들은 소리 표: 우리 말 둘이 각각 들은 거리. 번호는 화면에 나온 순서일 뿐 난 순서가 아니다 (룰북 9-3)
const far = (d, c) => `<span class="${d === null ? 'no' : ''}">${d === null ? '못 들음' : `<b>${d}칸</b>`} <i>${cn(c)}</i></span>`;
const earRow = x => x.l.length ? x.l.map((q, i) => `<div class="ear"><span>${nm(x.t)}${x.l.length > 1 ? ` <i>소리 ${i + 1}</i>` : ''}</span>${far(q.a, q.R)}${far(q.b, q.M)}</div>`).join('') : `<div class="ear none"><span>${nm(x.t)}</span><span class="no">들리지 않음</span></div>`;
const byRound = (l, f) => l.map((x, i) => (x.r !== l[i - 1]?.r ? `<h4 class="rd">${x.r ? x.r + '라운드' : '게임 준비'}</h4>` : '') + f(x)).join('');
const ago = v => v.order.indexOf(v.t) - v.order.indexOf(v.turn);
const slim = matchMedia('(max-width:620px)'); slim.addEventListener('change', () => draw());   // 핸드폰에서는 세로로 긴 맵을 쓴다
let pane = 'map', wide = true, menu = false, lastEar = 0, lastP = null, lastScroll = '', center = [.5, .5];   // 핸드폰에서만: 기록 보기, 맵 전체 보기(끄면 확대), 메뉴
function drawTeam(v, close) {
  const { p, cells } = promptOf(v), pk = p ? p.id + '-' + v.g : null; if (sel && p && !valid(p, answerOf(p))) sel = null; if (pk !== lastP) { sel = null; tab = p?.kind === 'beast' ? 'move' : ''; lastP = pk; if (p) pane = 'map'; }
  const T = v.T, sc = sel?.split(':')[1], { normal, secret } = rulesOf(v.v), tall = slim.matches, B = BOARD.of(v.v, tall), count = k => T.bag.filter(x => x === k).length;
  const ears = v.ears.slice().reverse(), news = v.news.slice().reverse(), nowR = p ? v.r : news[0]?.r, now = nowR && !sel ? news.filter(n => n.r === nowR).slice(0, p ? 1 : 2).reverse() : [];
  render(`<div class="team ${wide ? 'wide' : ''}" data-pane="${pane}"><header class="${p ? 'my' : ''}"><h1 class="me">${nm(v.t)}</h1><p>${v.r ? `${v.r}라운드<span class="ph"> · ${v.k}페이즈</span>` : e(ZONES[T.z]) + '에서 시작'}</p>${v.r ? `<p class="bag">일반 <b>${count(normal)}</b> 기밀 <b>${count(secret)}</b></p>` : ''}<span class="clock big" id="clk"></span>${btn('menu', '메뉴', 'sub menub', `aria-expanded="${menu}"`)}${close.h ?? close}</header><div class="barbox ${menu ? 'open' : ''}">${close.bar || ''}</div>${teamStrip(v, v.t)}
  <div class="cols"><div class="p-map">${map({ tall, v: v.v, k: v.k, common: inCommon(v), close: v.pub?.close, beasts: close.all ? null : v.pub?.M, all: close.all, allM: 1, me: T.esc ? null : T, mt: v.t, mz: v.r ? -1 : T.z, cells: cells, sel: B.POS[sc] ? sc : null, see: T.see?.l, zone: v.pub?.z })}${tall ? `<div class="tools2">${btn('pane:log', '기록')}${BOARD.legend(B, v.k)}${btn('wide', wide ? '확대' : '전체')}</div>` : ''}</div>
  <section class="pan p-log"><div class="lh"><h3>우리 조 기록</h3>${btn('pane:map', '닫기', 'sub')}</div><p style="margin-bottom:8px">일반 ${count(normal)}개, 기밀 ${count(secret)}개, 포획 ${fmt(T.cap)}점</p><div class="list">${byRound(news, n => `<p class="${n.hot ? 'new' : 'dim'}">${e(n.m)}</p>`)}</div></section>
  <section class="pan stack dock ${p || close.panel ? 'act' : ''}" aria-live="polite">${now.length ? `<div class="now">${now.map(n => `<p class="${n.hot ? 'new' : 'dim'}">${e(n.m)}</p>`).join('')}</div>` : ''}${close.panel || promptHTML(v, p)}</section>
  <section class="pan p-ear" ${v.r ? '' : 'hidden'}><div class="ear top"><b>들은 소리</b><span>우리 연구팀</span><span>우리 괴생명체</span></div><div class="list">${byRound(ears, earRow)}</div></section></div></div>`);
  // 확대했을 때는 우리 말이 가운데 오게 하고, 손으로 옮긴 뒤에는 그 자리를 지킨다
  const m = app.querySelector('.mapbox'), foc = T.M && p?.kind === 'beast' ? T.M : T.R || cells && Object.keys(cells)[0], key = pk + foc + wide + tall; let hand = false;
  if (foc && key !== lastScroll) { lastScroll = key; const q = B.POS[foc], f = BOARD.frame(B, v.k); center = [(q.x - f.x) / f.w, (q.y - f.y) / f.h]; }
  m.scrollLeft = center[0] * m.scrollWidth - m.clientWidth / 2; m.scrollTop = center[1] * m.scrollHeight - m.clientHeight / 2;
  m.onpointerdown = m.onwheel = () => { hand = true; };
  m.onscroll = () => { if (hand) center = [(m.scrollLeft + m.clientWidth / 2) / m.scrollWidth, (m.scrollTop + m.clientHeight / 2) / m.scrollHeight]; };
  if (lastEar !== ears[0]?.n) { lastEar = ears[0]?.n; app.querySelector('.p-ear .list').scrollTop = 0; }   // 새 소리가 들리면 맨 위(가장 최근)를 보여 준다
  onB = b => {
    const [a, c] = b.split(':');
    if (b === 'ok') { if (p && sel) advance(p.id, answerOf(p)); return; }
    if (a === 'pane') pane = c; else if (b === 'wide') wide = !wide; else if (b === 'menu') menu = !menu;
    else if (a === 'act') { tab = c; sel = c === 'stay' || c === 'search' || c === 'detect' || c === 'auto' ? c : null; }
    else if (a === 'c') { if (!p) return; if (p.kind === 'research') { tab = p.walk.includes(c) ? 'walk' : 'run'; sel = tab + ':' + c; } else if (p.kind === 'beast') { if (tab !== 'attack') tab = 'move'; sel = tab + ':' + c; } else sel = 'cell:' + c; }
    else if (/^(walk|run|cctv|move|attack|foe|cell)$/.test(a)) sel = b; else { menu = false; return hostB(b); }
    draw();
  };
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
  if (p.kind === 'order') return `<h2>${S.k}페이즈 진행 순서</h2><p class="dim">빠른 조부터 누르세요.</p><div class="g3">${p.teams.map(t => btn('ord:' + t, nm(t) + (H.order.includes(t) ? `<br><span class="sm">${H.order.indexOf(t) + 1}번째</span>` : ''), '', `aria-pressed="${H.order.includes(t)}"`)).join('')}</div>${btn('ordok', '이 순서로 진행', 'go', H.order.length === p.teams.length ? '' : 'disabled')}${btn('rand', '무작위로 정하기', 'sub')}`;
  if (p.kind === 'fight' && H.me !== null) { const u = p.a === H.me ? p.b : p.a; return `<h2>괴생명체 싸움</h2><p>상대는 ${nm(u)}예요.</p>${btn('rand', '무작위로 정하기', 'go')}<div class="g2">${btn('win:' + H.me, '우리가 이김')}${btn('win:' + u, '우리가 짐')}</div>`; }
  if (p.kind === 'reveal') return `<h2>${S.r}라운드 공개</h2><p>${S.pub.drop ? `기밀 자료 ${rulesOf(S.v).drops}개가 떨어졌어요.` : ''}${S.pub.close ? '깜빡이는 칸은 다음 라운드에 닫혀요.' : ''}${S.r >= RULES.escapeFrom ? ` 라운드 끝에 ${exitName(S.v)}에 있으면 탈출해요.` : ''}</p>${btn('next', `${nm(S.order[0])} 차례 시작`, 'go')}`;
  if (p.kind === 'fight') return `<h2>괴생명체 싸움</h2><p>${nm(p.a)}와 ${nm(p.b)} 중 이긴 조를 누르세요.</p><div class="g2">${btn('win:' + p.a, nm(p.a) + ' 승리', 'hot')}${btn('win:' + p.b, nm(p.b) + ' 승리', 'hot')}</div>${btn('rand', '무작위로 정하기', 'sub')}`;
}
function drawPlay() {
  const S = H.G.S, p = H.G.pending()[0]; if (H.admin) return drawAdmin();
  if (H.me !== null && p) {
    const mine = H.G.pending().some(q => q.who === H.me), bar = soloBar();
    return drawTeam(teamView(H.me), { h: '', bar, all: H.all ? { T: S.T, items: S.items } : null, panel: p.who === 'host' ? hostPanel() : mine ? '' : `${promptHTML(teamView(H.me), null)}` });
  }
  if (p && p.who !== 'host') return drawTeam(teamView(p.who), { h: '', bar: soloBar(), all: H.all ? { T: S.T, items: S.items } : null });
  const v = teamView(0), wasOpen = [...app.querySelectorAll('details[open]')].map(d => d.id);
  render(`<header><h1>A Quiet KAIST</h1><p class="big" style="font-size:24px">${S.r} / ${RULES.rounds}라운드 · ${S.k}페이즈</p><span class="clock big" id="clk"></span></header>${soloBar()}${teamStrip(v, -1)}
  <div class="board ${S.stage === 'end' ? 'over' : ''}"><div class="stack">${map({ v: S.v, k: S.k, common: inCommon(v), close: S.pub?.close, beasts: S.pub?.M, all: H.all ? { T: S.T, items: S.items } : null, allM: 0, zone: S.pub?.z, mz: -1 })}</div><div class="stack"><section class="pan stack" aria-live="polite">${hostPanel()}</section>${S.stage === 'end' ? certPanel() : ''}
  <section class="pan"><details id="dr"><summary>모든 조의 행동 기록 (비밀 포함)</summary>${btn('copy', '기록 복사', 'sub')}<div class="log">${e(logText())}</div></details><details id="dn"><summary>새 게임</summary><p class="sm dim" style="margin-bottom:8px">지금 판의 기록이 지워져요.</p>${btn('new', '새 게임 시작', 'hot')}</details></section></div></div>`);
  for (const d of app.querySelectorAll('details')) d.open = wasOpen.includes(d.id);
  onB = hostB; if (S.stage === 'end') makeCert();
}
// ── 플레이 결과 ──
let cert = null, certN = 0, certT = 0;      // cert: 다 그려진 사진 파일. 공유 창은 누른 즉시 열어야 해서 미리 만들어 둔다
const certPanel = () => `<section class="pan stack"><h2>플레이 결과</h2><label class="stack" style="gap:6px">이름<input id="cname" maxlength="20" autocomplete="name" placeholder="이름을 적으면 사진에 들어가요" value="${e(myName.get() || '')}"></label>
  <img id="cimg" class="cert" alt="플레이 결과 사진" hidden><p id="cmsg" class="sm dim" role="status">사진을 만들고 있어요.</p>${btn('csave', '결과 사진 저장', 'go', 'disabled')}${btn('cshare', '사진 공유하기', '', 'hidden')}${btn('clog', '게임 로그 저장', 'sub')}</section>`;
function certData() {
  const S = H.G.S, mine = H.me === null ? null : S.rank.find(x => x.t === H.me), edits = H.log.filter(x => !x[0]).length, css = getComputedStyle(document.documentElement);
  const { w, h } = BOARD.of(S.v), svg = map({ v: S.v, k: S.k, all: { T: S.T, items: S.items }, allM: 1, mz: -1, mt: H.me ?? undefined, me: mine && !S.T[H.me].esc ? { R: S.T[H.me].R, M: S.T[H.me].M } : null }).replace(/^<div[^>]*>|<\/div>$/g, '').replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" font-family="sans-serif" `).replace(/var\((--\w+)\)/g, (_, k) => css.getPropertyValue(k).trim());
  return { name: (myName.get() || '').trim(), title: mine ? `${nm(H.me)} ${mine.rank}위` : `${S.rank.filter(x => x.rank === 1).map(x => nm(x.t)).join(', ')} 우승`, mode: mine ? '컴퓨터 다섯 조와 플레이' : '여섯 조를 모두 직접 플레이',
    rows: S.rank.map(q => ({ rank: q.rank, team: nm(q.t), bag: q.bag, cap: fmt(q.cap), esc: q.e, sum: fmt(q.s), me: q.t === H.me })),
    facts: [['끝낸 시각', H.fin ? CERT.when(H.fin) : '기록 없음'], ['플레이 시간', CERT.span(H.rt.end || 0)], ['진행', `${S.r}라운드까지`], ['직접 선택', `${H.log.filter(x => x[0] && !x[2]).length}번`], ...(edits ? [['관리자 수정', `${edits}번`]] : [])], code: CERT.code(H.seed, H.log), map: svg, ratio: w / h };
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
  const S = H.G.S, t = H.at, T = S.T[t], { normal } = rulesOf(S.v), M = mapOf(S.v);
  if (!S.r) { render(`<div class="cover"><h2>아직 고칠 것이 없어요</h2><p>여섯 조가 스폰 지점을 모두 고르면 수정할 수 있어요. 그 전에는 되돌리기를 쓰세요.</p>${btn('adclose', '돌아가기', 'go')}</div>`); onB = hostB; return; }
  const nn = T.bag.filter(x => x === normal).length, ns = T.bag.length - nn, cells = {}, c = H.cell, it = c ? S.items[c] || [] : [], cn = it.filter(x => x === normal).length, cs = it.length - cn;
  for (const i of M.ids) if (H.tool === 'spawn' || M.isOpen(i, S.k) && !(H.tool === 'M' && M.isSafe(i))) cells[i] = 'ok';
  const safe = T.safe >= S.r ? T.safe : 0, end = S.stage === 'end', b = (o, l, cls = '', x = '') => btn('ed:' + e(JSON.stringify(o)), l, cls, x);
  const turnNow = H.G.pending().some(p => p.kind === 'research' || p.kind === 'beast');
  render(`<header><h1>관리자 모드</h1><p>${S.r}라운드 · ${S.k}페이즈${S.turn >= 0 ? ` · ${nm(S.turn)} 차례` : ''}</p>${btn('adclose', '관리자 모드 닫기', 'hot')}</header>
  <div class="board"><div class="stack"><div class="row tools">${Object.entries(TOOLS).map(([k, l]) => btn('adtool:' + k, k === 'items' ? l : `${nm(t)} ${l}`, '', `aria-pressed="${H.tool === k}"`)).join('')}</div>
  ${map({ v: S.v, k: S.k, close: S.pub?.close, all: { T: S.T, items: S.items }, allM: 1, mt: t, me: T.esc ? null : { R: T.R, M: T.M, spawn: T.spawn }, cells: H.tool !== 'items' && T.esc ? null : cells, sel: H.tool === 'items' ? c : null, mz: -1 })}
  <p class="${H.msg ? 'warn' : 'dim'}" role="status">${e(H.msg || (H.tool === 'items' ? '자료를 놓거나 뺄 칸을 누르세요.' : `맵에서 칸을 누르면 ${nm(t)}의 말이 바로 옮겨져요. 하늘색이 ${nm(t)}예요.`))}</p>
  <section class="pan"><h3>최근 기록</h3><div class="log">${e(logText().split('\n').slice(-12).reverse().join('\n'))}</div></section></div>
  <div class="stack">${H.tool === 'items' ? `<section class="pan stack"><h2>${c ? `${say(c)}의 자료` : '맵의 자료'}</h2>${c ? step('일반', cn, `edi:${cn - 1}:${cs}`, `edi:${cn + 1}:${cs}`) + step('기밀', cs, `edi:${cn}:${cs - 1}`, `edi:${cn}:${cs + 1}`) : '<p class="dim">맵에서 칸을 먼저 누르세요.</p>'}</section>` : ''}
  <section class="pan stack"><div class="g3">${[0, 1, 2, 3, 4, 5].map(x => btn('adt:' + x, nm(x), '', `aria-pressed="${x === t}"`)).join('')}</div><p><b>${nm(t)} ${fmt(score(T, S.v))}점</b> <span class="dim sm">포획 ${fmt(T.cap)}점 포함</span></p>
  ${step('일반 자료', nn, `edb:${nn - 1}:${ns}`, `edb:${nn + 1}:${ns}`)}${step('기밀 자료', ns, `edb:${nn}:${ns - 1}`, `edb:${nn}:${ns + 1}`)}${step('점수 조정', (T.adj > 0 ? '+' : '') + fmt(T.adj), `eda:${T.adj - 1}`, `eda:${T.adj + 1}`)}
  <div><p class="tip">잡히지 않게 보호</p><div class="g3">${b({ op: 'safe', t, r: S.r - 1 }, '없음', '', `aria-pressed="${!safe}"`)}${b({ op: 'safe', t, r: S.r }, '이번 라운드', '', `aria-pressed="${safe === S.r}"`)}${b({ op: 'safe', t, r: S.r + 1 }, '다음 라운드까지', '', `aria-pressed="${safe > S.r}"`)}</div></div>
  <div><p class="tip">이번 라운드 차례</p><div class="g2">${b({ op: 'done', t, v: false }, '남음', '', `aria-pressed="${!S.done.includes(t)}" ${end ? 'disabled' : ''}`)}${b({ op: 'done', t, v: true }, '끝남', '', `aria-pressed="${S.done.includes(t)}" ${end ? 'disabled' : ''}`)}</div></div>
  <div><p class="tip">탈출</p><div class="cells row">${[0, 1, 2, 3, 4, 5, 6].map(n => b({ op: 'esc', t, n }, n ? n + '번째' : '안 함', '', `aria-pressed="${T.esc === n}"`)).join('')}</div></div></section>
  <section class="pan stack"><h3>진행 바꾸기</h3>${b({ op: 'skip' }, S.turn >= 0 ? `${nm(S.turn)} 차례 건너뛰기` : '지금 차례 건너뛰기', '', turnNow ? '' : 'disabled')}${b({ op: 'endRound' }, '이번 라운드 바로 끝내기', '', turnNow || S.stage === 'reveal' ? '' : 'disabled')}
  <div><p class="tip">이번 라운드가 끝나면</p><div class="cells row">${b({ op: 'jump', r: 0 }, '그대로', '', `aria-pressed="${!S.jump}" ${end ? 'disabled' : ''}`)}${Array.from({ length: RULES.rounds }, (_, i) => b({ op: 'jump', r: i + 1 }, i + 1 + 'R', '', `aria-pressed="${S.jump === i + 1}" ${end ? 'disabled' : ''}`)).join('')}${b({ op: 'jump', r: RULES.rounds + 1 }, '게임 종료', '', `aria-pressed="${S.jump > RULES.rounds}" ${end ? 'disabled' : ''}`)}</div></div>
  ${H.tm && H.timer ? `<p class="tip">남은 시간 ${clock(H.tm.left)}</p><div class="g2">${btn('adtime:30', '30초 더하기')}${btn('adtime:0', '처음부터 다시')}</div>` : ''}
  ${b({ op: 'pub' }, '공개 화면을 지금 점수로 갱신')}${btn('undo', '직전 수정이나 선택 되돌리기', 'sub', H.log.length ? '' : 'disabled')}</section></div></div>`);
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
  <div class="in">${CERT.kakao ? `<section class="stack w"><h2>다른 브라우저로 열어 주세요</h2><p>카카오톡 안에서는 결과 사진이 저장되지 않을 수 있어요. 시작하기 전에 아래 버튼을 누르거나, 카카오톡 메뉴에서 다른 브라우저로 열기를 고르세요.</p><a class="btn" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">다른 브라우저로 열기</a></section>` : ''}${so?.log?.length ? `<section class="stack w"><h2>하던 게임</h2>${btn('resume', `${so.me == null ? '여섯 조 모두 직접' : `${nm(so.me)}로 컴퓨터와`} 하던 게임 이어하기`, 'go')}</section>` : ''}<section class="stack"><h2>컴퓨터와 하기</h2><p>내가 맡을 조를 고르세요. 나머지는 컴퓨터가 움직여요.</p><div class="g3">${[0, 1, 2, 3, 4, 5].map(t => btn('vs:' + t, nm(t), 'go')).join('')}</div></section>
  <section class="stack"><h2>여섯 조 모두 직접</h2><p>여섯 조를 차례대로 움직여요.</p>${btn('start', '시작', 'go')}</section>
  <section class="stack"><h2>목표</h2><p>다른 조의 괴생명체를 피해 자료를 모으고, 13라운드부터 가운데 탈출구로 나가세요.</p><p>일반 자료 ${RULES.normal}점, 기밀 자료 ${RULES.secret}점, 포획 ${RULES.capture}점, 탈출 순서대로 ${RULES.escape.join('·')}점</p></section></div></div>`);
  onB = b => b === 'resume' ? start(so) : start(null, b === 'start' ? null : +b.slice(3));
}
function render(h) { const f = document.activeElement?.dataset?.b, ls = [...app.querySelectorAll('.list,.log,.barbox')].map(x => x.scrollTop); app.innerHTML = h; if (f) app.querySelector(`[data-b="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); app.querySelectorAll('.list,.log,.barbox').forEach((x, i) => { x.scrollTop = ls[i] || 0; }); }
function draw() { mode === 'home' ? drawHome() : drawPlay(); }
app.addEventListener('click', ev => { const b = ev.target.closest('[data-b]'), c = ev.target.closest('[data-c]'); if (b) onB?.(b.dataset.b); else if (c) onB?.('c:' + c.dataset.c); });
draw();
}
