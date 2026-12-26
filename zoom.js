// 조 화면의 맵 확대: 두 손가락으로 벌리고 오므리기, 한 손가락(마우스)으로 끌어 옮기기, 휠과 트랙패드.
// 화면을 새로 그려도 보던 자리와 크기를 지킨다. 맵만 커지고 페이지는 그대로다. 두 저장소가 같은 파일을 쓴다.
const ZOOM = (() => {
  const MAX = 6, SLOP = 8, BOX = '.team .mapbox';   // SLOP보다 적게 움직이면 끌기가 아니라 누르기로 본다
  let s = 0, cx = 0, cy = 0;                        // s: 맵 좌표 1이 몇 px인지(0이면 전체 보기), cx·cy: 가운데에 보이는 맵 좌표
  let G = null, moved = false, last = 0, wait = null, timer = 0, off = 0, from = null;
  const pts = new Map(), lim = (x, a, b) => Math.min(b, Math.max(a, x));

  // 새로 그린 맵을 재고, 보던 자리를 다시 맞춘다
  function fit() {
    const box = document.querySelector(BOX), svg = box?.querySelector('.map'); if (!svg) { G = null; return; }
    svg.style.transform = ''; const b = box.getBoundingClientRect(), r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, f = Math.min(r.width / v.width, r.height / v.height);
    G = { box, svg, v, f, w: b.width, h: b.height, ox: r.left - b.left, oy: r.top - b.top, px: (r.width - v.width * f) / 2, py: (r.height - v.height * f) / 2 };
    show();
  }
  const mid = (size, o, pad, v0) => v0 + (size / 2 - o - pad) / G.f;
  const keep = (c, v0, len, size) => len * s <= size ? v0 + len / 2 : lim(c, v0 + size / 2 / s, v0 + len - size / 2 / s);
  function show() {
    const { v, f, w, h, svg, box } = G; if (s) s = Math.min(s, f * MAX); if (s < f * 1.02) s = 0;
    box.classList.toggle('zoomed', !!s); if (!s) { svg.style.transform = ''; return; }
    cx = keep(cx, v.x, v.width, w); cy = keep(cy, v.y, v.height, h); const k = s / f;
    svg.style.transform = `translate(${w / 2 - G.ox - k * (G.px + (cx - v.x) * f)}px,${h / 2 - G.oy - k * (G.py + (cy - v.y) * f)}px) scale(${k})`;
  }
  // 화면의 (x, y) 아래에 있는 곳을 붙잡은 채로 q배 키운다
  function by(x, y, q) {
    if (!G) return; const b = G.box.getBoundingClientRect(), dx = x - b.left - G.w / 2, dy = y - b.top - G.h / 2;
    if (!s) { s = G.f; cx = mid(G.w, G.ox, G.px, G.v.x); cy = mid(G.h, G.oy, G.py, G.v.y); }
    const n = lim(s * q, G.f, G.f * MAX); cx += dx / s - dx / n; cy += dy / s - dy / n; s = n; show();
  }
  function pan(dx, dy) { if (s && G) { cx -= dx / s; cy -= dy / s; show(); } }

  const on = (t, f) => document.addEventListener(t, f, { capture: true, passive: false }), inside = ev => ev.target.closest?.(BOX);
  on('pointerdown', ev => {
    if (ev.isPrimary) pts.clear(); if (!inside(ev) || ev.button) return;
    if (!pts.size) { clearTimeout(off); moved = false; from = { x: ev.clientX, y: ev.clientY }; } else moved = true;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); last = performance.now();
  });
  on('pointermove', ev => {
    const p = pts.get(ev.pointerId); if (!p) return; last = performance.now(); const n = { x: ev.clientX, y: ev.clientY };
    if (pts.size === 1) { if (!moved && Math.hypot(n.x - from.x, n.y - from.y) < SLOP) return; moved = true; pts.set(ev.pointerId, n); pan(n.x - p.x, n.y - p.y); return; }
    const o = [...pts].find(([id]) => id !== ev.pointerId)[1], d = q => Math.max(20, Math.hypot(q.x - o.x, q.y - o.y));
    pts.set(ev.pointerId, n); by((p.x + o.x) / 2, (p.y + o.y) / 2, d(n) / d(p)); pan((n.x - p.x) / 2, (n.y - p.y) / 2);
  });
  const up = ev => { if (!pts.delete(ev.pointerId) || pts.size) return; off = setTimeout(() => { moved = false; }, 60); if (wait) { clearTimeout(timer); timer = setTimeout(flush, 80); } };
  on('pointerup', up); on('pointercancel', up);
  on('click', ev => { if (moved && inside(ev)) { ev.stopPropagation(); ev.preventDefault(); } });   // 끌거나 벌린 뒤에는 칸이 골라지지 않게
  on('wheel', ev => {
    if (!inside(ev) || !G) return; const dy = ev.deltaY * (ev.deltaMode ? 16 : 1);
    if (!s && !ev.ctrlKey && (dy > 0 || scrollY > 0)) return;   // 전체 보기에서는 페이지를 내리고 올릴 수 있게 둔다
    ev.preventDefault(); by(ev.clientX, ev.clientY, Math.exp(-lim(dy, -120, 120) * (ev.ctrlKey ? .01 : .002)));
  });
  // 사파리의 트랙패드 벌리기
  let g = 1; on('gesturestart', ev => { if (inside(ev)) { ev.preventDefault(); g = 1; } });
  on('gesturechange', ev => { if (!inside(ev)) return; ev.preventDefault(); if (!pts.size) by(ev.clientX, ev.clientY, ev.scale / g); g = ev.scale; });
  addEventListener('resize', fit);

  // 손가락이 맵 위에 있는 동안에는 새로 그리기를 잠깐 미룬다. 0.6초 넘게 가만히 있으면 그냥 그린다
  const flush = () => { const f = wait; wait = null; f?.(); };
  function hold(f) { const left = 600 - (performance.now() - last); if (!pts.size || left <= 0) { wait = null; clearTimeout(timer); return false; } wait = f; clearTimeout(timer); timer = setTimeout(flush, left + 10); return true; }
  return { fit, hold };
})();
