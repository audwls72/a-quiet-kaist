// 컴퓨터 조. 화면과 서버 어디서나 쓸 수 있는 순수 함수이고, 기억을 따로 갖지 않는다.
//   const v = BOT.view(G.S, t);                     // t조가 실제로 알 수 있는 정보만 추린다
//   G.answer(p.id, BOT.choose(v, p));               // p: G.pending() 중 p.who === t 인 선택
// 상대 위치는 들은 거리, 마주침, CCTV 등으로 추리한다. 룰 3까지는 라운드마다 공개되는 괴생명체 위치도 쓴다.
const BOT = (() => {
  const A = typeof AQK !== 'undefined' ? AQK : require('./engine.js');
  const { RULES, mapOf, rulesOf } = A, N = RULES.noise;
  function view(S, t) {
    const T = S.T[t];
    return JSON.parse(JSON.stringify({ t, v: S.v, r: S.r, k: S.k, order: S.order, done: S.done, turn: S.turn, pub: S.pub, hist: S.hist, zones: S.T.map(x => x.z), esc: S.T.map(x => x.esc),
      T: { z: T.z, R: T.R, M: T.M, spawn: T.spawn, known: T.known, bag: T.bag, safe: T.safe, ears: T.ears, facts: T.facts } }));
  }
  const norm = b => { let s = 0; for (const c in b) s += b[c]; if (!(s > 1e-12)) return false; for (const c in b) b[c] /= s; return true; };
  const point = c => ({ [c]: 1 });
  const best = (l, f) => { let m = -1e9, r = l[0]; for (const x of l) { const y = f(x) + Math.random() * .08; if (y > m) { m = y; r = x; } } return r; };
  const DETECT = .3;                                             // 조사를 얼마나 자주 할지. 한 판에 조마다 두 번쯤 한다
  const goal = v => RULES.escapeFrom + (v.t + v.zones[0]) % 3;     // 조마다 탈출을 노리는 라운드가 다르다

  // 맵마다 판단 함수를 한 벌씩 만든다
  function make(map) {
  const { ids, ADJ, BADJ, DIST, EXITS, isOpen, isSafe, zoneOf, nearest, opened, CENTER } = map;
  const shut = (b, k, cap) => { for (const c of Object.keys(b)) if (!isOpen(c, k)) { const q = nearest(c, k), m = b[c]; delete b[c]; for (const w of q) b[w] = Math.min(cap || 9, (b[w] || 0) + m / q.length); } };
  const NEXT = {}; for (const k in ADJ) { NEXT[k] = {}; for (const c in ADJ[k]) NEXT[k][c] = opened(k).filter(w => DIST[k][c][w] === 2); }

  // 우리 말 둘이 들은 거리 h가 v칸에서 난 크기 L의 소리와 맞는지
  const hears = (k, h, v, L) => { const D = DIST[k], ear = RULES.beastEar[k], x = D[h.R][v], y = D[h.M][v]; return (h.a === null ? x > L : x === h.a && x <= L) && (h.b === null ? y > L + ear : y === h.b && y <= L + ear); };
  // 괴생명체가 한 차례를 한 뒤의 위치 분포. 움직이면 도착한 칸에서 소리가 난다
  function crept(b, k, l) {
    const n = {}, L = N.beastMove, none = l.l.length ? .7 : 1, silent = { R: l.R, M: l.M, a: null, b: null };
    for (const c in b) {
      const w = BADJ[k][c] || []; n[c] = (n[c] || 0) + b[c] * .45 * none;
      for (const x of w) n[x] = (n[x] || 0) + b[c] * .55 / w.length * (l.l.some(h => hears(k, h, x, L)) ? 1 : !l.R || hears(k, silent, x, L) ? none : .02);
    }
    return norm(n) ? n : b;
  }
  // 상대가 한 차례를 한 뒤의 위치 분포. l은 그 차례에 들은 소리, M0은 그 조 괴생명체가 있을 만한 칸들
  function moved(b, k, l, M0) {
    const D = DIST[k], ear = RULES.beastEar[k], out = {}, me = l.R && l;
    const fit = (h, v, L) => hears(k, h, v, L), beastOk = h => M0.some(w => fit(h, w, N.beastMove));
    const memo = l.l.map(beastOk);
    const lik = (v, L) => {
      if (!me) return 1; const quiet = !L || (D[me.R][v] > L && D[me.M][v] > L + ear), rest = skip => l.l.reduce((s, _, i) => i === skip ? s : s * (memo[i] ? .5 : .02), 1);
      if (quiet) return rest(-1); let best = 1e-5; l.l.forEach((h, i) => { if (fit(h, v, L)) best = Math.max(best, rest(i)); }); return best;
    };
    const cache = {}, L = (v, n) => cache[v + n] ??= lik(v, n), add = (v, p) => { out[v] = (out[v] || 0) + p; };
    for (const c in b) {
      const p = b[c]; if (p < 1e-5) continue; const w = ADJ[k][c] || [], q = NEXT[k][c] || [];
      add(c, p * (.07 * L(c, 0) + .14 * L(c, 3) + .16 * L(c, 4)));
      for (const v of w) add(v, p * .37 / w.length * (.5 * L(v, 2) + .5 * L(v, 4)));
      for (const v of q) add(v, p * .26 / q.length * L(v, 4));
    }
    return norm(out) ? out : { ...b };
  }
  // 스폰 지점은 비공개라, 출구를 뺀 구역 전체에서 늦게 닫히는 칸을 더 그럴듯하게 본다
  const start = z => { const b = {}; for (const c of ids) if (zoneOf(c) === z && !EXITS.includes(c)) b[c] = isOpen(c, 3) ? 2 : 1; norm(b); return b; };
  function think(v) {
    const T = v.T, team = {}, beast = {}, item = {}, others = [0, 1, 2, 3, 4, 5].filter(u => u !== v.t); let k = 1, round = v.hist[0], home = {};
    for (const c of ids) item[c] = isSafe(c) ? 0 : 3 / ids.filter(x => zoneOf(x) === zoneOf(c)).length; if (T.known) item[T.known] = 1;
    for (const u of others) { const c = v.v > 3 ? CENTER[v.zones[u]] : v.hist[0].M[u]; beast[u] = c ? point(c) : {}; home[u] = c ? v.v === 1 ? point(c) : start(v.zones[u]) : {}; team[u] = { ...home[u] }; }
    const ev = [...T.ears.map(e => ({ ...e, o: 0 })), ...T.facts.map(e => ({ ...e, o: 1 })), ...v.hist.map(e => ({ ...e, o: 2 }))].sort((a, b) => a.n - b.n || a.o - b.o);
    const back = u => { const b = {}; for (const s in home[u]) { const q = nearest(s, k); for (const c of q) b[c] = (b[c] || 0) + home[u][s] / q.length; } return b; };
    for (const e of ev) {
      if (e.o === 2) {                     // 라운드 시작: 봉쇄, 괴생명체 공개, 구역별 팀 수
        round = e; if (e.k !== k) { k = e.k; for (const u of others) { shut(team[u], k); if (v.v > 3) shut(beast[u], k); } shut(item, k, 1); if (v.v > 3 && k === 4) { const l = opened(k).filter(c => !isSafe(c)); for (const c of l) item[c] = Math.min(1, (item[c] || 0) + RULES.drops * RULES.secret / RULES.normal / l.length); } }   // 떨어진 기밀 자료
        for (const u of others) if (v.v > 3 ? !v.esc[u] : e.M[u]) {
          if (v.v < 4) beast[u] = point(e.M[u]); const b = team[u]; for (const c in b) b[c] *= .97; const h = back(u); for (const c in h) b[c] = (b[c] || 0) + .03 * h[c];
          if (e.z) for (const c in b) if (e.z[zoneOf(c)] === 0) b[c] *= .001;
          if (!norm(b)) for (const c of opened(k)) b[c] = 1 / opened(k).length;
        }
        for (const c in item) item[c] *= .985; if (T.known && item[T.known] !== undefined && !T.facts.some(f => f.n <= e.n && f.c === T.known && (f.f === 'got' || f.f === 'empty' || f.f === 'near' && f.d !== 0))) item[T.known] = Math.max(item[T.known], .8 - .03 * e.r);
      } else if (e.o === 0) {
        const u = e.t, h = e.l[0], heard = { l: e.l, R: h?.R ?? e.R, M: h?.M ?? e.M }, near1 = c => [c, ...(BADJ[k][c] || [])];
        const M0 = v.v > 3 ? [...new Set(Object.keys(beast[u]).filter(c => beast[u][c] > .04).flatMap(near1))] : round.M[u] ? near1(round.M[u]).flatMap(near1) : [];
        team[u] = moved(team[u], k, heard, M0);
        if (v.v > 3) { beast[u] = crept(beast[u], k, heard); continue; }
        const b = beast[u], n = {}; for (const c in b) { n[c] = (n[c] || 0) + b[c] * .45; const w = BADJ[k][c] || []; for (const x of w) n[x] = (n[x] || 0) + b[c] * .55 / w.length; } if (norm(n)) beast[u] = n;
      } else if (e.f === 'catch') { team[e.u] = back(e.u); if (e.drop) item[e.c] = 1; }
      else if (e.f === 'caught') { if (e.drop) item[e.c] = 1; }
      else if (e.f === 'team') team[e.u] = point(e.c);
      else if (e.f === 'beast') beast[e.u] = point(e.c);
      else if (e.f === 'miss') { for (const u of others) if (team[u][e.c]) { const b = { ...team[u] }; b[e.c] *= .08; if (norm(b)) team[u] = b; } }
      else if (e.f === 'got') item[e.c] = .06;
      else if (e.f === 'empty') item[e.c] = 0;
      else if (e.f === 'near') {
        const d = DIST[k][e.c]; if (e.d === null) for (const c in item) item[c] = 0;
        else { for (const c in item) if (d[c] < e.d) item[c] = 0; const on = Object.keys(item).filter(c => d[c] === e.d); for (const c of on) item[c] = Math.max(item[c], 1 / on.length); if (e.at) item[e.at] = 1; }
      } else if (e.f === 'cctv') for (const u of others) {
        const R = e.l.find(q => q.u === u && q.p === 'R'), M = e.l.find(q => q.u === u && q.p === 'M'); if (R) team[u] = point(R.c); else { const b = { ...team[u] }; for (const c in b) if (zoneOf(c) === e.z) b[c] = 0; if (norm(b)) team[u] = b; }
        if (M) beast[u] = point(M.c);
      }
    }
    if (v.k !== k) { k = v.k; for (const u of others) { shut(team[u], k); shut(beast[u], k); } shut(item, k, 1); }
    for (const u of others) if (v.esc[u]) { team[u] = {}; beast[u] = {}; }
    return { team, beast, item, k, others };
  }
  function research(v, p, m) {
    const T = v.T, k = v.k, D = DIST[k], safe = T.safe >= v.r, cells = opened(k), gain = rulesOf(v.v).normal + 1;
    const bag = T.bag.length ? T.bag.reduce((a, b) => a + b, 0) / T.bag.length : 0, loss = safe ? 0 : 2.5 + bag;
    const left = goal(v) - v.r, exit = c => Math.min(...EXITS.map(x => D[x][c])), late = v.r >= RULES.escapeFrom;
    const danger = (c, w) => { if (isSafe(c)) return 0; let s = 0; for (const u of m.others) for (const x in m.beast[u]) if (D[c][x] <= w) s += m.beast[u][x]; return Math.min(1, s); };
    const worth = c => {
      let x = 0; if (left > 0) for (const w of cells) x = Math.max(x, m.item[w] * gain * Math.pow(.66, D[c][w] / 1.4));
      return x - 1.6 * Math.max(0, exit(c) - 2 * Math.max(0, left)) + (late && left <= 0 && EXITS.includes(c) ? 6 : 0);
    };
    const o = [{ a: 'stay', v: T.R, x: worth(T.R) - .15 }, ...p.walk.map(c => ({ a: 'walk', v: c, x: worth(c) - .05 })), ...p.run.map(c => ({ a: 'run', v: c, x: worth(c) - .12 - loss * danger(c, 1) }))];
    for (const q of o) q.x -= loss * (.32 * danger(q.v, 1) + .06 * danger(q.v, 2));
    const loud = loss * (.36 * danger(T.R, 1) + .08 * danger(T.R, 2));
    if (!(late && left <= 0 && EXITS.includes(T.R))) o.push({ a: 'search', v: T.R, x: m.item[T.R] * gain * 1.25 + .3 * worth(T.R) - loud });
    // 조사: 어디 있는지 확실하지 않을수록 값지다. 같은 칸에서 두 라운드 안에 다시 하지 않는다
    if (left > 1 && !T.facts.some(f => f.f === 'near' && f.c === T.R && f.r >= v.r - 2)) o.push({ a: 'detect', v: T.R, x: worth(T.R) + DETECT * gain * (1 - Math.max(...cells.map(c => m.item[c] * Math.pow(.8, D[T.R][c])))) - loud });
    if (v.v < 4 && p.cctv && left > 0) o.push({ a: 'cctv', z: best([0, 1, 2, 3, 4, 5], z => m.others.reduce((s, u) => s + Object.keys(m.team[u]).reduce((q, c) => q + (zoneOf(c) === z && D[T.M][c] <= 3 ? m.team[u][c] : 0), 0), 0)), x: worth(T.R) - .1 - loss * .36 * danger(T.R, 1) });
    const b = best(o, q => q.x); return b.a === 'cctv' ? { a: b.a, z: b.z } : b.a === 'walk' || b.a === 'run' ? { a: b.a, v: b.v } : { a: b.a };
  }
  function monster(v, p, m) {
    const D = DIST[v.k], hot = {}, sure = v.T.facts.filter(f => f.f === 'catch' && f.r >= v.r - 1).map(f => f.u);
    for (const u of m.others) if (!sure.includes(u)) for (const c in m.team[u]) hot[c] = (hot[c] || 0) + m.team[u][c];
    const reach = [p.from, ...p.cells], a = best(reach, c => hot[c] || 0), pull = c => { let s = 0; for (const x in hot) s += hot[x] * Math.pow(.5, D[c][x]); return s; };
    if ((hot[a] || 0) > .26) return { b: 'attack', v: a };
    if (p.cctv && v.r > 4) {                // 공격할 곳이 애매할 때, 가까이 있을 법한 구역을 CCTV로 본다
      const w = [0, 1, 2, 3, 4, 5].map(z => reach.reduce((s, c) => s + (zoneOf(c) === z ? hot[c] || 0 : 0), 0)), z = w.indexOf(Math.max(...w)); if (w[z] > .45 || v.r > 12) return { b: 'cctv', z };
    }
    let near = 0; for (const u of m.others) for (const c in m.beast[u]) if (D[v.T.R][c] <= 2) near += m.beast[u][c];
    const c = best(p.cells, pull); return pull(c) > pull(p.from) + .1 + (v.T.safe >= v.r ? 0 : .25 * near) ? { b: 'move', v: c } : { b: 'auto' };
  }
  function choose(v, p) {
    if (p.kind === 'spawn') { const deep = p.cells.filter(c => isOpen(c, 3)); return A.fallback({ kind: 'spawn', cells: deep.length && Math.random() < .75 ? deep : p.cells }); }
    if (!v.hist.length || p.kind === 'foe') return A.fallback(p);
    const m = think(v), D = DIST[v.k]; let x;
    if (p.kind === 'research') x = research(v, p, m); else if (p.kind === 'beast') x = monster(v, p, m);
    else if (p.kind === 'push') x = best(p.cells, c => D[v.T.R][c]);          // 우리 연구팀에게서 먼 쪽으로
    else x = best(p.cells, c => p.piece === 'M' ? 0 : m.item[c] || 0);
    return A.valid(p, x) ? x : A.fallback(p);
  }
  return { choose, think };
  }
  const brains = new Map(), brain = v => { const m = mapOf(v.v); if (!brains.has(m)) brains.set(m, make(m)); return brains.get(m); };
  return { view, choose: (v, p) => brain(v).choose(v, p), think: v => brain(v).think(v) };
})();
if (typeof module !== 'undefined') module.exports = BOT;
