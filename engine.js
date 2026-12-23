// A Quiet KAIST 1차 룰북 엔진. 화면 코드와 분리되어 있고, 같은 seed와 같은 답이면 항상 같은 판이 된다.
const AQK = (() => {
  // ── 룰 값: 룰을 고칠 때는 여기부터 바꾸면 된다 ──
  const RULES = {
    rounds: 16, phaseLen: 4, escapeFrom: 13, zoneCountFrom: 9, lowScoreFirstFrom: 13,
    noise: { stay: 0, walk: 2, run: 4, search: 3, detect: 3, cctv: 3, command: 4, beastMove: 1, drop: 4 },
    beastEar: [0, 1, 2, 3, 4],            // 페이즈별 괴생명체 추가 청취
    normal: 2, secret: 5, capture: 3, escape: [10, 8, 6, 5, 4, 3],
    autoMoveChance: 0.5,
    turnSec: r => r <= 8 ? 45 : r <= 12 ? 35 : 25,
    revealSec: 30,
  };
  const ZONES = ['기숙사', '카이마루', '창의학습관', '연구동', '본관', '도서관'];
  const NODES = 'A1:82,329 A2:358,211 A3:408,329 A4:240,408 A5:240,157 A6:243,275 A7:116,107 A8:107,213 B1:545,223 B2:706,145 B3:831,112 B4:706,236 B5:545,358 B6:706,327 B7:867,358 B8:867,223 B9:581,112 C1:1029,213 C2:1162,408 C3:1166,275 C4:1330,329 C5:1163,157 C6:1281,211 C7:1004,329 C8:1287,107 D1:82,617 D2:246,671 D3:250,538 D4:383,733 D5:131,735 D6:249,789 D7:408,617 D8:125,839 E1:581,834 E2:706,801 E3:867,723 E4:706,710 E5:545,588 E6:706,619 E7:867,588 E8:545,723 E9:831,834 F1:1004,617 F2:1054,735 F3:1330,617 F4:1172,538 F5:1169,671 F6:1172,789 F7:1296,839 F8:1305,733'
    .split(' ').map(s => { const [id, p] = s.split(':'), [x, y] = p.split(',').map(Number); return { id, x, y }; });
  const EDGES = 'A1-A4 A1-A6 A1-D1 A2-A4 A2-A5 A2-B1 A2-B9 A3-A4 A3-B1 A3-B5 A3-D3 A4-D1 A5-A6 A5-A7 A6-A7 A6-A8 A7-A8 B1-B2 B1-B4 B1-B9 B2-B3 B2-B4 B2-B9 B3-C1 B3-C7 B4-B5 B4-B8 B5-B6 B5-E5 B6-B7 B6-B8 B7-C2 B7-C7 B7-E7 C1-C3 C1-C5 C1-C7 C2-C3 C2-C4 C2-F1 C3-C4 C3-C6 C3-C7 C4-F3 C4-F4 C5-C6 C5-C8 C6-C8 D1-D2 D1-D3 D2-D3 D2-D4 D2-D5 D2-D7 D3-E5 D4-D6 D4-D7 D4-E1 D5-D6 D5-D8 D6-D8 D7-E1 D7-E5 E1-E2 E2-E3 E2-E4 E2-E9 E3-E4 E3-E9 E3-F1 E3-F2 E4-E7 E4-E8 E5-E6 E6-E7 E6-E8 E7-F1 E9-F2 F1-F4 F2-F4 F2-F6 F3-F4 F3-F5 F5-F6 F5-F7 F5-F8 F6-F7 F7-F8'
    .split(' ').map(e => e.split('-'));
  // 페이즈 k를 시작할 때 닫히는 칸
  const CLOSE = { 2: 'A8 B8 B9 C8 D8 E8 E9 F8'.split(' '), 3: 'A7 B5 B6 B7 C7 D7 E5 E6 E7 F7'.split(' '), 4: 'A5 A6 B4 C5 C6 D5 D6 E4 F5 F6'.split(' ') };
  const EXITS = ['A3', 'F1'], CCTV = ['A4', 'F4'];
  const CENTER = ['A6', 'B4', 'C3', 'D2', 'E4', 'F5'];   // 괴생명체가 시작하는 구역 가운데 칸 (ZONES 순서). 구역 안 다른 칸까지의 거리 합이 가장 작은 칸
  const VERSION = 3;                                     // 룰 번호. 저장된 판은 만들 때의 번호로 재생한다. 1: 괴생명체도 스폰 지점에서 시작, 2: 탐지가 거리만 알려 줌
  const ids = NODES.map(n => n.id), zoneOf = c => 'ABCDEF'.indexOf(c[0]);
  const closedAt = {}; for (const k in CLOSE) for (const c of CLOSE[k]) closedAt[c] = +k;
  const isOpen = (c, k) => !closedAt[c] || k < closedAt[c];
  const ADJ = {}, DIST = {};
  for (let k = 1; k <= 4; k++) {
    const a = ADJ[k] = {}, D = DIST[k] = {};
    for (const c of ids) if (isOpen(c, k)) a[c] = [];
    for (const [p, q] of EDGES) if (a[p] && a[q]) { a[p].push(q); a[q].push(p); }
    for (const s in a) { const d = D[s] = { [s]: 0 }, q = [s]; for (const u of q) for (const v of a[u]) if (!(v in d)) { d[v] = d[u] + 1; q.push(v); } }
  }
  const phaseOf = r => Math.min(4, Math.floor((r - 1) / RULES.phaseLen) + 1);
  const opened = k => Object.keys(ADJ[k]);
  function nearest(c, k) {                 // 닫힌 칸에서 가장 가까운 열린 칸들 (닫히기 직전 맵 기준)
    if (isOpen(c, k)) return [c];
    const d = DIST[closedAt[c] - 1][c], o = opened(k), m = Math.min(...o.map(v => d[v]));
    return o.filter(v => d[v] === m);
  }
  const rngOf = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const nm = t => `${t + 1}조`;
  const fmt = x => Number.isInteger(x) ? String(x) : String(+x.toFixed(2));
  const batchim = c => /[13678]$/.test(c), ro = c => c + (/[36]$/.test(c) ? '으로' : '로'), eul = c => c + (batchim(c) ? '을' : '를'), iga = c => c + (batchim(c) ? '이' : '가');
  const score = T => T.bag.reduce((a, b) => a + b, 0) + T.cap + T.adj + (T.esc ? RULES.escape[T.esc - 1] : 0);

  function create(seed, v = VERSION) {
    const rnd = rngOf(seed), ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const zones = shuffle([0, 1, 2, 3, 4, 5]);
    const S = { v, r: 0, k: 1, order: [], done: [], turn: -1, stage: 'setup', pub: null, items: {}, jump: 0, log: [], rank: null, evN: 0, n: 0, hist: [],
      T: zones.map(z => ({ z, R: null, M: v > 1 ? CENTER[z] : null, spawn: null, known: null, bag: [], cap: 0, adj: 0, caps: 0, caught: 0, esc: 0, escR: 0, safe: 0, news: [], ears: [], facts: [], found: [], see: null })) };
    const all = [0, 1, 2, 3, 4, 5], alive = () => all.filter(t => !S.T[t].esc);
    const log = m => S.log.push({ r: S.r, m });
    const tell = (t, m, hot) => S.T[t].news.push({ r: S.r, m, hot: !!hot, n: ++S.evN });
    // 컴퓨터 조가 읽는 기록: 그 조가 화면으로 알게 되는 사실만 넣는다. n은 지금까지 시작한 차례 수
    const fact = (t, f) => S.T[t].facts.push({ n: S.n, r: S.r, ...f });
    let pid = 0;
    const P = (who, kind, x) => ({ id: ++pid, who, kind, ...x });

    function hear(from, cell, range, skip = []) {
      const d = DIST[S.k], out = {};
      for (const x of alive()) if (x !== from && !skip.includes(x)) {
        const T = S.T[x], a = d[T.R][cell], b = d[T.M][cell], h = { a: a <= range ? a : null, b: b <= range + RULES.beastEar[S.k] ? b : null, R: T.R, M: T.M };
        if (h.a !== null || h.b !== null) out[x] = h;
      }
      return out;
    }
    function* capture(u, by, auto, sounds) {
      const V = S.T[u], cell = V.R, each = RULES.capture / by.length; let what = '';
      for (const t of by) { S.T[t].cap += each; S.T[t].caps++; }
      V.caught++; for (const t of by) fact(t, { f: 'catch', u, c: cell, drop: V.bag.length > 0 }); fact(u, { f: 'caught', c: cell, drop: V.bag.length > 0 });
      if (V.bag.length) {
        const g = V.bag.splice(ri(V.bag.length), 1)[0]; (S.items[cell] ??= []).push(g); what = g === RULES.secret ? '기밀 자료' : '일반 자료';
        sounds.push(hear(u, cell, RULES.noise.drop, by));
      }
      log(`${by.map(nm).join(', ')} 괴생명체가 ${cell}에서 ${nm(u)} 연구팀을 ${auto ? '자동 공격으로 ' : ''}잡음 (+${fmt(each)}점)${what ? `, ${what} 떨어짐` : ''}`);
      for (const t of by) tell(t, `${cell}에서 ${nm(u)} 연구팀을 ${auto ? '자동 공격으로 ' : ''}잡았어요. +${fmt(each)}점${what ? `, ${what}가 떨어졌어요` : ''}`, 1);
      tell(u, `${cell}에서 ${by.map(nm).join(', ')} 괴생명체에게 ${auto ? '자동 공격으로 ' : ''}잡혔어요.${what ? ` ${what} 1개를 떨어뜨렸어요.` : ''} 스폰 지점으로 돌아가고, 다음 라운드가 끝날 때까지 잡히지 않아요.`, 1);
      const c = nearest(V.spawn, S.k);
      V.R = c.length === 1 ? c[0] : (yield [P(u, 'respawn', { cells: c })])[0];
      V.safe = S.r + 1;
    }
    function* battle(t, cell, why) {
      const foes = alive().filter(u => u !== t && S.T[u].M === cell); if (!foes.length) return;
      const u = foes.length === 1 ? foes[0] : (yield [P(t, 'foe', { teams: foes })])[0];
      const w = (yield [P('host', 'fight', { a: t, b: u, why })])[0], l = w === t ? u : t;
      const to = (yield [P(w, 'push', { loser: l, from: S.T[l].M, cells: ADJ[S.k][S.T[l].M] })])[0];
      log(`${cell}에서 ${nm(t)}와 ${nm(u)} 괴생명체가 싸움(${why === 'meet' ? '만남' : '공격'}). ${nm(w)} 승리, ${nm(l)} 괴생명체는 ${ro(to)} 이동`);
      fact(w, { f: 'beast', u: l, c: to }); fact(l, { f: 'beast', u: w, c: S.T[w].M });
      tell(w, `${nm(l)} 괴생명체와 싸워 이겼어요. ${ro(to)} 밀어냈어요.`, 1); tell(l, `${nm(w)} 괴생명체와 싸워 졌어요. 우리 괴생명체가 ${ro(to)} 밀려났어요.`, 1);
      S.T[l].M = to;
    }
    // 괴생명체와 상대 연구팀이 새로 같은 칸이 되면 두 조에 알림
    let near = new Set();
    function together() {
      const now = new Set();
      for (const m of alive()) for (const r of alive()) if (m !== r && S.T[m].M && S.T[m].M === S.T[r].R) {
        const key = `${m}-${r}-${S.T[m].M}`; now.add(key); fact(m, { f: 'team', u: r, c: S.T[m].M }); fact(r, { f: 'beast', u: m, c: S.T[m].M });
        if (!near.has(key)) { tell(m, `우리 괴생명체가 ${nm(r)} 연구팀과 ${S.T[m].M}에 같이 있어요.`, 1); tell(r, `우리 연구팀이 ${nm(m)} 괴생명체와 ${S.T[m].M}에 같이 있어요.`, 1); }
      }
      near = now;
    }
    function* turn(t) {
      const T = S.T[t], N = RULES.noise, k = S.k, d = DIST[k]; T.see = null;
      S.turn = t; S.stage = 'turn'; S.n++;
      const at = c => opened(k).filter(v => d[T.R][v] === c);
      const a = (yield [P(t, 'research', { walk: at(1), run: at(2), cctv: CCTV.includes(T.R) })])[0];
      let loud = N[a.a]; const sounds = [];
      const deliver = () => {
        for (const x of all) if (x !== t && !S.T[x].esc) { const l = shuffle(sounds.map(s => s[x]).filter(Boolean)); S.T[x].ears.push({ r: S.r, t, l, n: S.n, R: S.T[x].R, M: S.T[x].M }); }
      };
      if (a.a === 'walk' || a.a === 'run') { T.R = a.v; log(`${nm(t)} 연구팀 ${a.a === 'walk' ? '걷기' : '달리기'} → ${a.v}`); tell(t, `${ro(a.v)} ${a.a === 'walk' ? '걸었어요' : '달렸어요'}.`); }
      if (a.a === 'stay') { log(`${nm(t)} 연구팀 대기 (${T.R})`); tell(t, `${T.R}에서 대기했어요.`); }
      if (a.a === 'run' && T.safe < S.r) {
        const by = alive().filter(u => u !== t && d[S.T[u].M][T.R] <= 1);
        if (by.length) { sounds.push(hear(t, T.R, loud)); yield* capture(t, by, true, sounds); deliver(); together(); return; }
      }
      if (a.a === 'search') {
        T.found = T.found.filter(f => f.c !== T.R);
        const it = S.items[T.R];
        if (it?.length) {
          const g = it.splice(ri(it.length), 1)[0], w = g === RULES.secret ? '기밀 자료' : '일반 자료'; T.bag.push(g); fact(t, { f: 'got', c: T.R });
          log(`${nm(t)} 연구팀 수색 (${T.R}): ${w} 획득`); tell(t, `${T.R}에서 ${w}(${g}점)를 찾았어요!`, 1);
        } else {
          log(`${nm(t)} 연구팀 수색 (${T.R}): 자료 없음`); fact(t, { f: 'empty', c: T.R }); tell(t, `${T.R}에 자료가 없어요.`, 1);
        }
      }
      if (a.a === 'detect') {              // 자료를 얻지 않고 가장 가까운 자료의 칸만 안다. 거리가 같으면 무작위로 하나, 종류는 알려 주지 않는다
        const cs = opened(k).filter(c => S.items[c]?.length), m = cs.length ? Math.min(...cs.map(c => d[T.R][c])) : null, at = v > 2 && m !== null ? pick(cs.filter(c => d[T.R][c] === m)) : null;
        log(`${nm(t)} 연구팀 탐지 (${T.R}): ${m === null ? '남은 자료 없음' : `가장 가까운 자료 ${at ? `${at}, ` : ''}${m}칸`}`); fact(t, { f: 'near', c: T.R, d: m, ...(at && { at }) });
        // found: 맵에 표시할 칸. 이번 결과보다 가까운 옛 표시는 이미 없어진 자료다
        if (v > 2) T.found = m === null ? [] : [...T.found.filter(f => f.c !== at && !(d[T.R][f.c] < m)), { c: at, r: S.r }];
        tell(t, m === null ? '탐지했지만 맵에 남은 자료가 없어요.' : at && m ? `가장 가까운 자료는 ${at}에 있어요. (${m}칸 거리)` : m ? `${T.R}에서 가장 가까운 자료까지 ${m}칸이에요.` : `지금 있는 ${T.R}에 자료가 있어요. (0칸)`, 1);
      }
      if (a.a === 'cctv') {
        T.see = { z: a.z, r: S.r, l: alive().filter(u => u !== t).flatMap(u => [['R', S.T[u].R], ['M', S.T[u].M]].filter(q => zoneOf(q[1]) === a.z).map(q => ({ u, p: q[0], c: q[1] }))) };
        fact(t, { f: 'cctv', z: a.z, l: T.see.l });
        const txt = T.see.l.map(q => `${nm(q.u)} ${q.p === 'R' ? '연구팀' : '괴생명체'} ${q.c}`).join(', ') || '다른 조의 말이 없어요';
        log(`${nm(t)} 연구팀 CCTV (${T.R}): ${ZONES[a.z]} 확인`); tell(t, `CCTV ${ZONES[a.z]}: ${txt}.`, 1);
      }
      const b = (yield [P(t, 'beast', { cells: ADJ[k][T.M], from: T.M })])[0]; let moved = false;
      if (b.b === 'auto') { if (rnd() < RULES.autoMoveChance) { T.M = pick(ADJ[k][T.M]); moved = true; } log(`${nm(t)} 괴생명체 자율 행동: ${moved ? `${ro(T.M)} 이동` : '대기'}`); tell(t, moved ? `괴생명체가 스스로 ${ro(T.M)} 움직였어요.` : '괴생명체가 제자리에 머물렀어요.'); }
      if (b.b === 'move') { T.M = b.v; moved = true; loud = Math.max(loud, N.command); log(`${nm(t)} 괴생명체 직접 이동 → ${b.v}`); tell(t, `괴생명체를 ${ro(b.v)} 옮겼어요.`); }
      if (b.b === 'attack') { loud = Math.max(loud, N.command); log(`${nm(t)} 괴생명체 공격 → ${b.v}`); }
      if (loud) sounds.push(hear(t, T.R, loud));
      if (moved) sounds.push(hear(t, T.M, N.beastMove));
      if (b.b === 'attack') {
        const hit = alive().filter(u => u !== t && S.T[u].R === b.v && S.T[u].safe < S.r), foe = alive().some(u => u !== t && S.T[u].M === b.v);
        if (!hit.length) fact(t, { f: 'miss', c: b.v });
        if (!hit.length) tell(t, `${eul(b.v)} 공격했어요. 잡힌 연구팀은 없어요.${foe ? '' : ' 괴생명체도 없어요.'}`, 1);
        for (const u of hit) yield* capture(u, [t], false, sounds);
        deliver(); yield* battle(t, b.v, 'attack');
      } else { deliver(); if (moved) yield* battle(t, T.M, 'meet'); }
      together();
    }
    function* closePhase() {
      const k = S.k, qs = [];
      for (const t of alive()) for (const p of ['R', 'M']) { const c = nearest(S.T[t][p], k); if (c.length === 1) S.T[t][p] = c[0]; else qs.push(P(t, 'relocate', { piece: p, from: S.T[t][p], cells: c })); }
      for (const c of Object.keys(closedAt).filter(c => !isOpen(c, k))) { const its = S.items[c] || []; delete S.items[c]; for (const g of its) (S.items[pick(nearest(c, k))] ??= []).push(g); }
      if (qs.length) (yield qs).forEach((v, i) => { S.T[qs[i].who][qs[i].piece] = v; });
      log(`${k}페이즈 시작. 봉쇄: ${CLOSE[k]?.join(', ') || '없음'}`); together();
    }
    const SKIP = {};
    function publish() {                   // 라운드를 시작할 때 모두에게 공개되는 정보
      const r = S.r;
      S.pub = { M: S.T.map(T => T.esc ? null : T.M), s: S.T.map(score), z: r >= RULES.zoneCountFrom ? ZONES.map((_, z) => alive().filter(t => zoneOf(S.T[t].R) === z).length) : null, close: r % RULES.phaseLen === 0 && S.k < 4 ? CLOSE[S.k + 1] : null };
    }
    function ranking() {
      const row = all.map(t => { const T = S.T[t]; return { t, s: score(T), sec: T.bag.filter(x => x === RULES.secret).length, esc: T.esc || 99, bag: T.bag.reduce((a, b) => a + b, 0), cap: T.cap, adj: T.adj, e: T.esc ? RULES.escape[T.esc - 1] : 0, n: T.esc }; });
      const cmp = (a, b) => Math.abs(b.s - a.s) > 1e-9 ? b.s - a.s : b.sec - a.sec || a.esc - b.esc;
      row.sort(cmp); row.forEach((x, i) => { x.rank = i && cmp(row[i - 1], x) === 0 ? row[i - 1].rank : i + 1; });
      S.rank = row;
    }
    function* play() {
      // 준비: 구역 배정은 create에서 끝남. 스폰은 여섯 조가 동시에 비공개로
      const sp = yield all.map(t => P(t, 'spawn', { cells: ids.filter(c => zoneOf(c) === S.T[t].z && !EXITS.includes(c)), ...(v > 1 && { beast: S.T[t].M }) }));
      sp.forEach((c, t) => { const T = S.T[t]; T.spawn = T.R = c; if (v === 1) T.M = c; log(`${nm(t)} ${ZONES[T.z]} 배정, 스폰 ${c}${v > 1 ? `, 괴생명체 ${T.M}` : ''}`); });
      for (let z = 0; z < 6; z++) {
        const c = shuffle(ids.filter(v => zoneOf(v) === z)); S.items[c[0]] = [RULES.normal]; S.items[c[1]] = [RULES.normal]; S.items[c[2]] = [RULES.secret];
        const t = S.T.findIndex(T => T.z === z); S.T[t].known = c[0]; tell(t, `우리 구역의 일반 자료 1개가 ${c[0]}에 있어요.`, 1);
        log(`${ZONES[z]} 자료: 일반 ${c[0]}, ${c[1]} / 기밀 ${c[2]}`);
      }
      for (let r = 1; r <= RULES.rounds; r = S.jump || r + 1) {
        const k = phaseOf(r), first = r === 1 || k !== S.k; S.r = r; S.k = k; S.jump = 0; S.done = []; S.turn = -1; S.stage = 'reveal';
        for (const T of S.T) T.see = null;
        if (first && r > 1) yield* closePhase();
        if (first && r < RULES.lowScoreFirstFrom) { S.stage = 'order'; S.order = (yield [P('host', 'order', { teams: alive() })])[0]; log(`진행 순서: ${S.order.map(nm).join(' → ')}`); }
        S.order = S.order.filter(t => !S.T[t].esc);
        if (r >= RULES.lowScoreFirstFrom) { S.order = S.order.map((t, i) => [t, i]).sort((a, b) => score(S.T[a[0]]) - score(S.T[b[0]]) || a[1] - b[1]).map(a => a[0]); log(`진행 순서(점수 낮은 조부터): ${S.order.map(nm).join(' → ')}`); }
        publish(); S.hist.push({ n: S.n, r, k, order: S.order.slice(), M: S.pub.M, z: S.pub.z });
        S.stage = 'reveal'; yield [P('host', 'reveal', {})];
        for (let t; (t = S.order.find(x => !S.T[x].esc && !S.done.includes(x))) !== undefined;) { try { yield* turn(t); } catch (e) { if (e !== SKIP) throw e; } S.done.push(t); }
        S.turn = -1; S.stage = 'judge';
        if (r >= RULES.escapeFrom) for (const t of S.order) { const T = S.T[t]; if (EXITS.includes(T.R)) { T.esc = [1, 2, 3, 4, 5, 6].find(n => !S.T.some(x => x.esc === n)); T.escR = r; log(`${nm(t)} ${T.esc}번째로 탈출 (+${RULES.escape[T.esc - 1]}점)`); tell(t, `${T.R}에서 ${T.esc}번째로 탈출했어요! +${RULES.escape[T.esc - 1]}점`, 1); } }
        if (!alive().length) break;
      }
      ranking(); S.stage = 'end'; S.turn = -1;
    }
    const gen = play(); let ask = gen.next().value, got = {};
    const pending = () => ask ? ask.filter(p => !(p.id in got)) : [];
    function answer(id, v) {
      const p = pending().find(q => q.id === id); if (!p || !valid(p, v)) return false;
      got[id] = v;
      if (ask.every(q => q.id in got)) { const n = gen.next(ask.map(q => got[q.id])); got = {}; ask = n.done ? null : n.value; }
      return true;
    }
    // ── 관리자 수정: 바꿀 수 없으면 이유를 돌려주고, 바꿨으면 '' ──
    const WAIT = '이 조가 고르는 중인 선택을 먼저 끝내 주세요.';
    function edit(o) {
      const T = S.T[o.t], ps = pending(), mine = ps.filter(p => p.who === o.t), who = T && nm(o.t), whole = n => Number.isInteger(n) && n >= 0;
      if (!S.r) return '스폰 지점을 모두 고른 뒤부터 수정할 수 있어요.';
      const note = (m, t) => { log(`[관리자] ${m}`); if (t !== undefined) tell(t, `관리자가 수정했어요: ${m}`, 1); };
      if (o.op === 'piece') {
        if (!T || !['R', 'M', 'spawn'].includes(o.p) || !ids.includes(o.c)) return '바꿀 수 없는 값이에요.';
        if (T.esc) return '탈출한 조의 말은 맵에 없어요.';
        if (o.p !== 'spawn' && !isOpen(o.c, S.k)) return '봉쇄된 칸이에요.';
        if (o.p !== 'spawn' && mine.some(p => p.kind === 'respawn' || p.kind === 'relocate')) return WAIT;
        note(`${who} ${{ R: '연구팀', M: '괴생명체', spawn: '스폰 지점' }[o.p]} ${T[o.p]} → ${o.c}`, o.t); T[o.p] = o.c;
      } else if (o.op === 'bag') {
        if (!T || !whole(o.n) || !whole(o.s) || o.n + o.s > 18) return '바꿀 수 없는 값이에요.';
        T.bag = [...Array(o.n).fill(RULES.normal), ...Array(o.s).fill(RULES.secret)]; note(`${who} 자료를 일반 ${o.n}개, 기밀 ${o.s}개로 변경`, o.t);
      } else if (o.op === 'adj') {
        if (!T || !Number.isFinite(o.v) || Math.abs(o.v) > 99) return '바꿀 수 없는 값이에요.';
        T.adj = o.v; note(`${who} 점수 조정 ${o.v > 0 ? '+' : ''}${fmt(o.v)}점`, o.t);
      } else if (o.op === 'safe') {
        if (!T || !whole(o.r) || o.r > 17) return '바꿀 수 없는 값이에요.';
        T.safe = o.r; note(o.r >= S.r ? `${who} 연구팀은 ${o.r}라운드가 끝날 때까지 잡히지 않음` : `${who} 연구팀 보호 해제`, o.t);
      } else if (o.op === 'esc') {
        if (!T || !whole(o.n) || o.n > 6) return '바꿀 수 없는 값이에요.'; if (mine.length || S.turn === o.t) return '지금 차례이거나 고르는 중인 조는 바꿀 수 없어요. 차례가 끝난 뒤 바꿔 주세요.';
        if (o.n && S.T.some((x, i) => i !== o.t && x.esc === o.n)) return '이미 그 순서로 탈출한 조가 있어요.';
        T.esc = o.n; T.escR = o.n ? S.r : 0;
        if (!o.n) { for (const p of ['R', 'M']) T[p] = nearest(T[p], S.k)[0]; if (S.order.length && !S.order.includes(o.t)) S.order.push(o.t); }
        note(o.n ? `${who} ${o.n}번째 탈출로 처리` : `${who} 탈출 취소`, o.t);
      } else if (o.op === 'done') {
        if (!T || S.turn === o.t) return '지금 차례인 조는 "이 차례 건너뛰기"를 써 주세요.'; if (S.stage === 'end') return '게임이 끝났어요.';
        S.done = S.done.filter(x => x !== o.t); if (o.v) S.done.push(o.t); note(`${who} ${S.r}라운드 차례를 ${o.v ? '끝난 것' : '남은 것'}으로 변경`, o.t);
      } else if (o.op === 'items') {
        if (!ids.includes(o.c) || !isOpen(o.c, S.k) || !whole(o.n) || !whole(o.s) || o.n + o.s > 18) return '바꿀 수 없는 칸이에요.';
        S.items[o.c] = [...Array(o.n).fill(RULES.normal), ...Array(o.s).fill(RULES.secret)]; note(`${o.c}의 자료를 일반 ${o.n}개, 기밀 ${o.s}개로 변경`);
      } else if (o.op === 'jump') {
        if (!whole(o.r) || o.r > RULES.rounds + 1 || S.stage === 'end') return '바꿀 수 없는 값이에요.';
        S.jump = o.r; note(!o.r ? '다음 라운드를 원래대로 진행' : o.r > RULES.rounds ? '이번 라운드가 끝나면 게임 종료' : `이번 라운드 다음에 ${o.r}라운드로 이동`);
      } else if (o.op === 'skip' || o.op === 'endRound') {
        const turnNow = ps.some(p => p.kind === 'research' || p.kind === 'beast');
        if (!turnNow && !(o.op === 'endRound' && ps[0]?.kind === 'reveal')) return '조의 차례 중에만 할 수 있어요. 지금 선택을 먼저 끝내 주세요.';
        if (o.op === 'endRound') S.done = [...new Set([...S.done, ...S.order.filter(t => t !== S.turn)])];
        note(o.op === 'skip' ? `${nm(S.turn)} 차례 건너뛰기` : `${S.r}라운드의 남은 차례를 모두 건너뛰기`);
        if (turnNow) { const n = gen.throw(SKIP); got = {}; ask = n.done ? null : n.value; }
      } else if (o.op === 'pub') note('공개된 괴생명체 위치와 점수를 지금 값으로 갱신');
      else return '알 수 없는 수정이에요.';
      if (S.pub && (o.op === 'pub' || S.stage === 'reveal' || S.stage === 'end')) publish();
      if (S.stage === 'end') ranking();
      for (const p of pending()) {         // 열려 있는 선택지를 바뀐 상태에 맞춘다
        const X = S.T[p.who], d = X && DIST[S.k][X.R];
        if (p.kind === 'research') { p.walk = opened(S.k).filter(c => d[c] === 1); p.run = opened(S.k).filter(c => d[c] === 2); p.cctv = CCTV.includes(X.R); }
        if (p.kind === 'beast') { p.from = X.M; p.cells = ADJ[S.k][X.M]; }
        if (p.kind === 'push') { p.from = S.T[p.loser].M; p.cells = ADJ[S.k][p.from]; }
        if (p.kind === 'order') p.teams = alive();
      }
      return '';
    }
    return { S, pending, answer, edit };
  }
  function valid(p, v) {
    if (p.cells && p.kind !== 'beast') return p.cells.includes(v);
    if (p.kind === 'foe') return p.teams.includes(v);
    if (p.kind === 'fight') return v === p.a || v === p.b;
    if (p.kind === 'reveal') return true;
    if (p.kind === 'order') return Array.isArray(v) && v.length === p.teams.length && p.teams.every(t => v.includes(t));
    if (!v || typeof v !== 'object') return false;
    if (p.kind === 'research') return v.a === 'stay' || v.a === 'search' || v.a === 'detect' || (v.a === 'walk' && p.walk.includes(v.v)) || (v.a === 'run' && p.run.includes(v.v)) || (v.a === 'cctv' && p.cctv && Number.isInteger(v.z) && v.z >= 0 && v.z < 6);
    if (p.kind === 'beast') return v.b === 'auto' || (v.b === 'move' && p.cells.includes(v.v)) || (v.b === 'attack' && (v.v === p.from || p.cells.includes(v.v)));
    return false;
  }
  // 시간 초과 때의 답: 룰북대로 연구팀 대기, 괴생명체 자율 행동. 나머지는 무작위
  function fallback(p) {
    const one = a => a[Math.floor(Math.random() * a.length)];
    if (p.kind === 'research') return { a: 'stay' }; if (p.kind === 'beast') return { b: 'auto' };
    if (p.kind === 'foe') return one(p.teams); if (p.kind === 'fight') return one([p.a, p.b]); if (p.kind === 'reveal') return 1;
    if (p.kind === 'order') return p.teams.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    return one(p.cells);
  }
  return { ro, iga, RULES, ZONES, NODES, EDGES, CLOSE, EXITS, CCTV, CENTER, VERSION, ids, ADJ, DIST, isOpen, zoneOf, nearest, phaseOf, opened, score, fmt, nm, create, fallback, valid };
})();
if (typeof module !== 'undefined') module.exports = AQK;
