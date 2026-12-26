// 게임이 끝나면 내려받는 플레이 결과 사진과 기록 파일
const CERT = (() => {
const W = 1080, HT = 1500, HEAD = '"Do Hyeon","IBM Plex Sans KR","Noto Sans CJK KR",sans-serif', BODY = '"IBM Plex Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif';
const C = { bg: '#191412', pan: '#28211d', ink: '#f6eee1', dim: '#bcae9d', line: '#54473c', red: '#ff5a3c', me: '#86dcee' };
const two = n => String(n).padStart(2, '0');
const when = ms => { const d = new Date(ms); return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const span = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`; };
// 같은 판이면 같은 번호. 다른 사람의 사진을 그대로 낸 경우를 가려낸다
function code(seed, log) { let h = 0x811c9dc5; for (const c of seed + JSON.stringify(log)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16).toUpperCase().padStart(8, '0').replace(/^(.{4})/, '$1-'); }
const picture = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const late = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(ok => setTimeout(ok, ms))]);

// d: name, title, win, mode, rows[{rank,team,bag,cap,esc,sum,me}], facts[[이름, 값]], code, map(SVG 문자열)
async function draw(d) {
  const all = JSON.stringify([d.name, d.title, d.mode, d.rows, d.facts]) + '플레이 결과게임 번호순위조자료포획탈출총점A Quiet KAIST';
  if (document.fonts) await late(Promise.all([document.fonts.load('40px "Do Hyeon"', all), document.fonts.load('400 30px "IBM Plex Sans KR"', all), document.fonts.load('700 30px "IBM Plex Sans KR"', all)]), 3000);
  const art = await late(picture('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.map)), 3000);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = HT; const g = cv.getContext('2d');
  const text = (s, x, y, size, o = {}) => { g.textAlign = o.a || 'left'; g.fillStyle = o.c || C.ink; const f = z => { g.font = `${o.w || 400} ${z}px ${o.h ? HEAD : BODY}`; }; f(size); while (o.max && size > 16 && g.measureText(s).width > o.max) f(--size); g.fillText(s, x, y); };
  g.fillStyle = C.bg; g.fillRect(0, 0, W, HT); g.fillStyle = C.red; g.fillRect(0, 0, W, 14);
  text('A Quiet KAIST', 60, 104, 58, { h: 1 }); text('플레이 결과', W - 60, 104, 44, { h: 1, a: 'right', c: C.red });
  text(d.name || '이름 없음', 60, 214, 76, { h: 1, c: d.name ? C.me : C.dim, max: 560 }); text(d.title, W - 60, 214, 76, { h: 1, a: 'right', max: 380 });
  text(d.mode, 60, 264, 28, { c: C.dim });
  d.facts.forEach(([k, v], i) => { const x = 60 + i % 2 * 490, y = 322 + Math.floor(i / 2) * 50; text(k, x, y, 28, { c: C.dim }); text(v, x + 160, y, 30, { w: 700, max: 300 }); });
  const top = 322 + Math.ceil(d.facts.length / 2) * 50, X = [84, 500, 660, 820, 996];
  g.fillStyle = C.pan; g.fillRect(60, top, W - 120, 54 + d.rows.length * 50);
  ['순위', '자료', '포획', '탈출', '총점'].forEach((s, i) => text(s, X[i], top + 38, 25, { c: C.dim, a: i ? 'right' : 'left' }));
  d.rows.forEach((r, i) => { const y = top + 88 + i * 50, c = r.me ? C.me : C.ink; g.fillStyle = C.line; g.fillRect(84, y - 36, W - 168, 1); [`${r.rank}위  ${r.team}`, r.bag, r.cap, r.esc, r.sum].forEach((s, j) => text(String(s), X[j], y, 30, { c, w: r.me || j === 4 ? 700 : 400, a: j ? 'right' : 'left' })); });
  const y = top + 54 + d.rows.length * 50 + 24; if (art) { const h = Math.min(HT - 74 - y, 960 * 878 / 1396), w = h * 1396 / 878; g.drawImage(art, (W - w) / 2, y, w, h); }
  text(`게임 번호 ${d.code}`, 60, HT - 28, 26, { c: C.dim }); text('audwls72.github.io/a-quiet-kaist', W - 60, HT - 28, 24, { c: C.dim, a: 'right' });
  return cv;
}
function download(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
const ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
const canShare = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
return { draw, code, when, span, download, canShare, ios, kakao: /KAKAOTALK/i.test(ua) };
})();
