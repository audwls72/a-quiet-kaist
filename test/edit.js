// 무작위 관리자 수정을 섞어도 게임이 멈추지 않고, 다시 재생하면 같은 상태인지 검사
const A=require('../engine.js'),as=require('assert'),pick=a=>a[Math.floor(Math.random()*a.length)],ri=n=>Math.floor(Math.random()*n);
const ok={},no={};
for(let g=0;g<400;g++){const G=A.create(g+9),S=G.S,L=[];let n=0;
 const ed=o=>{const b=JSON.stringify(S),m=G.edit(o);as(typeof m==='string');if(m){as.equal(JSON.stringify(S),b);no[o.op]=(no[o.op]||0)+1}else{L.push([0,o]);ok[o.op]=(ok[o.op]||0)+1;
   if(o.op==='piece')as(o.p!=='M'||!A.isSafe(o.c)),as.equal(S.T[o.t][o.p],o.c)
   if(o.op==='esc')as.equal(S.T[o.t].esc,o.n)}};
 while(G.pending().length&&n++<6000){
  if(Math.random()<.06)ed(pick([{op:'piece',t:ri(6),p:pick(['R','M','spawn']),c:pick(A.ids)},{op:'bag',t:ri(6),n:ri(4),s:ri(3)},{op:'adj',t:ri(6),v:ri(9)-4},{op:'safe',t:ri(6),r:ri(17)},{op:'esc',t:ri(6),n:ri(7)},{op:'done',t:ri(6),v:Math.random()<.5},{op:'items',c:pick(A.ids),n:ri(3),s:ri(2)},{op:'jump',r:Math.random()<.2?17:ri(17)},{op:'skip'},{op:'endRound'},{op:'pub'}]));
  const p=pick(G.pending()||[]);if(!p)break;let v=A.fallback(p);if(p.kind==='research'&&Math.random()<.8)v=pick([{a:'search'},{a:'detect'},{a:'walk',v:pick(p.walk)},...(p.run.length?[{a:'run',v:pick(p.run)}]:[])]);if(p.kind==='beast'&&Math.random()<.8)v=pick([{b:'move',v:pick(p.cells)},{b:'attack',v:pick([p.from,...p.cells])}]);
  as(G.answer(p.id,v));L.push([p.id,v]);
  if(S.r&&!G.pending().some(q=>/relocate|respawn/.test(q.kind)))for(const T of S.T)if(!T.esc)as(A.isOpen(T.R,S.k)&&A.isOpen(T.M,S.k));
  const e=S.T.map(T=>T.esc).filter(Boolean);as.equal(new Set(e).size,e.length)}
 as.equal(S.stage,'end','멈춤 '+n+' '+S.r);ed({op:'adj',t:0,v:90});as.equal(S.rank[0].t,0);
 const H=A.create(g+9);for(const[i,v]of L)i?as(H.answer(i,v)):as.equal(H.edit(v),'');as.deepEqual(H.S,S)}
console.log('편집 OK',ok,'거절',no);
