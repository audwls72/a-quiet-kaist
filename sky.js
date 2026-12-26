// 게임 화면의 배경: 페이즈(1~4)마다 분위기가 바뀐다. 그림은 css의 [data-k]에 있다. 두 저장소가 같은 파일을 쓴다.
const SKY = (() => {
  const root = document.createElement('div'); root.id = 'sky'; root.setAttribute('aria-hidden', 'true'); document.body.prepend(root);
  let now = 0;
  const layer = k => root.querySelector(`i[data-k="${k}"]`) || root.appendChild(Object.assign(document.createElement('i'), { style: 'opacity:0' })) && (root.lastChild.dataset.k = k, root.lastChild);
  // k: 페이즈. 0이면 게임 화면이 아니라서 배경을 치운다
  function set(k) {
    if (k === now) return; const first = !now; now = k; root.dataset.k = k; if (!k) { root.innerHTML = ''; return; }
    const on = layer(k); root.append(on);
    if (first) on.style.cssText = 'transition:none;opacity:1'; else { void on.offsetWidth; on.style.cssText = 'opacity:1'; }
    // 다 바뀌면 지난 그림을 지우고, 다음 페이즈의 그림을 미리 받아 둔다
    setTimeout(() => { if (now !== k) return; for (const i of [...root.children]) if (i !== on) i.remove(); if (k < 4) { layer(k + 1); root.append(on); } }, first ? 1500 : 3500);
  }
  return { set };
})();
