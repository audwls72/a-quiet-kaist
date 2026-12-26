// 맵 그림: 구역 땅, 길, 칸, 범례. 두 버전(조별 서버용, 혼자 플레이용)이 같은 파일을 쓴다. 말은 app.js가 이 위에 그린다.
const BOARD = (() => {
  const INK = '#0d1015', TONE = ['#2b3340', '#38414f'], SAFE = '#12543a', R = 50, LAND = 128;
  const CELL = { open: ['#f3f5f8', '#11151b'], 2: ['#e5383b', '#fff'], 3: ['#ffb020', '#11151b'], 4: ['#ffb020', '#11151b'], safe: ['#1fbf75', '#06180f'], exit: ['#7dffbd', '#06180f'] };
  const cache = new Map();
  // 룰 번호에 맞는 맵의 그림 자료. 칸마다 가장 가까운 땅을 다각형으로 나누고, 다른 구역과 맞닿은 변은 경계로 모은다
  // tall: 핸드폰용. 위아래로 늘리고 칸을 키워 좁은 화면을 채운다
  function of(v, tall = false) {
    const M = AQK.mapOf(v), key = `${v > 3}${tall}`; if (cache.has(key)) return cache.get(key);
    const s = v > 3 ? 1 : 1.5, POS = Object.fromEntries(M.NODES.map(n => [n.id, { x: n.x * s, y: n.y * s * (tall ? v > 3 ? 1.28 : 1.1 : 1) }])), { ids } = M, group = c => M.isSafe(c) ? 6 : M.zoneOf(c), land = {}, edge = [];
    for (const i of ids) {
      const { x, y } = POS[i]; let q = Array.from({ length: 48 }, (_, k) => ({ p: [x + Math.cos(k / 24 * Math.PI) * LAND, y + Math.sin(k / 24 * Math.PI) * LAND], n: null }));
      for (const j of ids) if (j !== i) {
        const a = POS[j].x, b = POS[j].y, side = p => (p[0] - (x + a) / 2) * (a - x) + (p[1] - (y + b) / 2) * (b - y), o = [];
        q.forEach((c, k) => { const e = q[(k + 1) % q.length], f = side(c.p), g = side(e.p), cut = () => [0, 1].map(m => c.p[m] + (e.p[m] - c.p[m]) * f / (f - g)); if (f <= 0) { o.push(c); if (g > 0) o.push({ p: cut(), n: j }); } else if (g <= 0) o.push({ p: cut(), n: c.n }); });
        q = o;
      }
      const at = p => p.map(n => n.toFixed(1)).join(' '); land[i] = q.map(c => at(c.p)).join(' ');
      q.forEach((c, k) => { if (c.n && i < c.n && group(c.n) !== group(i)) edge.push(`M${at(c.p)}L${at(q[(k + 1) % q.length].p)}`); });
    }
    // 구역 이름은 맵 가운데에서 그 구역 쪽으로 나가다가 땅을 벗어난 곳에 둔다
    const mean = l => ({ x: l.reduce((a, c) => a + POS[c].x, 0) / l.length, y: l.reduce((a, c) => a + POS[c].y, 0) / l.length }), O = mean(ids);
    const LABEL = M.ZONES.map((_, z) => { const c = mean(ids.filter(i => group(i) === z)), L = Math.hypot(c.x - O.x, c.y - O.y); let t = L; const p = () => ({ x: O.x + (c.x - O.x) / L * t, y: O.y + (c.y - O.y) / L * t }); while (ids.some(i => Math.hypot(Math.max(0, Math.abs(p().x - POS[i].x) - 78), Math.max(0, Math.abs(p().y - POS[i].y) - 28)) < LAND + 4)) t += 3; return p(); });
    const xs = ids.map(i => POS[i].x), ys = ids.map(i => POS[i].y), x0 = Math.min(...xs, ...LABEL.map(l => l.x)) - 165, x1 = Math.max(...xs, ...LABEL.map(l => l.x)) + 165, y0 = Math.min(...LABEL.map(l => l.y), ...ys.map(y => y - 90)) - 40, y1 = Math.max(...LABEL.map(l => l.y), ...ys) + 120;
    const B = { tall, R: tall ? 60 : R, M, POS, LABEL, land, edge: edge.join(''), group, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; cache.set(key, B); return B;
  }
  const text = (x, y, t, size, fill, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" ${more}>${t}</text>`;
  // o: k(페이즈), zone(구역별 팀 수), common(공동구역 팀 수), mz(강조할 구역), me(강조 색)
  function ground(B, o) {
    const { M, POS } = B; let h = '';
    for (const i of M.ids) { const c = M.isOpen(i, o.k) ? M.isSafe(i) ? SAFE : TONE[M.zoneOf(i) % 2] : '#161a21'; h += `<polygon points="${B.land[i]}" fill="${c}" stroke="${c}" stroke-width="1.5"/>`; }
    h += `<path d="${B.edge}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;
    const way = M.EDGES.filter(([a, b]) => M.isOpen(a, o.k) && M.isOpen(b, o.k)).map(([a, b]) => `M${POS[a].x} ${POS[a].y}L${POS[b].x} ${POS[b].y}`).join('');
    h += `<path d="${way}" stroke="${INK}" stroke-width="20"/><path d="${way}" stroke="#aeb8c6" stroke-width="11"/>`;
    if (!B.tall) B.LABEL.forEach((l, z) => { h += text(l.x, l.y + 17, M.ZONES[z] + (o.zone ? ` ${Number(o.zone[z])}팀` : ''), 46, o.mz === z ? o.me : '#fff', `class="zn" stroke="${INK}" stroke-width="10" paint-order="stroke"`); });
    if (B.tall) return h;
    // 범례: 이미 닫힌 봉쇄는 뺀다
    const l = [2, 3, 4].filter(k => k > o.k && M.CLOSE[k]).map(k => [CELL[k === 3 ? 4 : k][0], `${(k - 1) * 4 + 1}라운드부터 닫힘`]); if (M.ids.some(i => M.isSafe(i) && !M.EXITS.includes(i))) l.push([CELL.safe[0], `공동구역: 괴생명체 못 들어옴${o.common ? ` (${o.common}팀)` : ''}`]);
    const size = l.map(q => 84 + [...q[1]].reduce((a, c) => a + (c > '~' ? 31 : 19), 0)), y = B.y + B.h - 42; let x = B.x + (B.w - size.reduce((a, b) => a + b, 0)) / 2;
    h += '<g class="lg">'; l.forEach(([c, t], i) => { h += `<circle cx="${x + 22}" cy="${y}" r="20" fill="${c}"/><text x="${x + 54}" y="${y + 12}" font-size="34" font-weight="600" fill="#dfe4ec">${t}</text>`; x += size[i]; });
    return h + '</g>';
  }
  const look = (M, i, sel) => sel ? ['#fff', '#11151b'] : M.EXITS.includes(i) ? CELL.exit : M.isSafe(i) ? CELL.safe : CELL[M.closedAt[i]] || CELL.open;
  // q: can(고를 수 있음: ok, hot), sel(고른 칸), soon(다음 라운드에 닫힘), me, red
  function cell(B, i, k, q = {}) {
    const { M, R } = B, { x, y } = B.POS[i]; if (!M.isOpen(i, k)) return `<path d="M${x - 16} ${y - 16}l32 32m0 -32l-32 32" stroke="#4a5361" stroke-width="8" stroke-linecap="round"/>`;
    const wide = i === 'G0', cc = M.CCTV.includes(i), [bg] = look(M, i, q.sel);
    const sh = (p, at) => wide ? `<rect x="${x - 84 - p}" y="${y - 48 - p}" width="${168 + 2 * p}" height="${96 + 2 * p}" rx="${14 + p}" ${at}/>` : `<circle cx="${x}" cy="${y}" r="${R + p}" ${at}/>`, c = q.can === 'hot' ? q.red : q.me;
    return `<g ${q.can ? `class="can" data-c="${i}"` : ''}>${q.can ? sh(12, `class="ring" fill="${INK}" stroke="${c}" stroke-width="10" ${q.can === 'hot' ? 'stroke-dasharray="22 12"' : ''}`) : ''}${sh(0, `${q.soon ? 'class="soon"' : ''} fill="${bg}" stroke="${q.sel ? c : cc ? '#8fd0ff' : INK}" stroke-width="${q.sel ? 14 : cc ? 9 : 6}"`)}</g>`;
  }
  // 번호는 말보다 위에 따로 그려 가려지지 않게 한다
  function num(B, i, k, sel) {
    const { M } = B, { x, y } = B.POS[i], wide = i === 'G0'; if (!M.isOpen(i, k)) return '';
    return text(x, y + (wide ? 17 : B.R * .36), wide ? '탈출구' : i, wide ? 48 : B.R, look(M, i, sel)[1], 'class="id"');
  }
  // 화면에 담을 범위. 핸드폰에서는 열려 있는 칸에 딱 맞춰, 봉쇄될수록 맵이 커진다
  function frame(B, k) {
    if (!B.tall) return B;
    const l = B.M.opened(k).map(c => B.POS[c]), xs = l.map(p => p.x), ys = l.map(p => p.y), x = Math.min(...xs) - 82, y = Math.min(...ys) - 128;
    return { x, y, w: Math.max(...xs) + 82 - x, h: Math.max(...ys) + 100 - y };
  }
  // 핸드폰에서 맵 아래에 붙이는 한 줄 범례
  const legend = (B, k) => `<p>${[2, 3, 4].filter(q => q > k && B.M.CLOSE[q]).map(q => `<i style="background:${CELL[q === 3 ? 4 : q][0]}"></i>${(q - 1) * 4 + 1}R 닫힘`).join('')}<i style="background:${CELL.safe[0]}"></i>안전구역</p>`;
  const svg = (B, h, f = B) => `<svg class="map" viewBox="${[f.x, f.y, f.w, f.h].map(Math.round).join(' ')}" role="img" aria-label="맵">${h}</svg>`;
  return { of, ground, cell, num, svg, frame, legend, INK };
})();
