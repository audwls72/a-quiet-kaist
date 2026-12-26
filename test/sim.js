// 독립 검사: 무작위 조가 두는 판에서 룰북 불변식을 확인
const A=require('../engine.js'),as=require('assert');
const pick=a=>a[Math.floor(Math.random()*a.length)];
const OFF=+process.argv[3]||1;const st={cap:0,auto:0,fight:0,esc:0,multi:0,push:0,relo:0,resp:0,foe:0,split:0,safe:0};let games=+process.argv[2]||1000;
as.equal(A.ids.length,61);[49,49,37].forEach((n,i)=>as.equal(A.opened(i+2).length,n));
for(let g=0;g<games;g++){const G=A.create(g*7+OFF),S=G.S,L=[];let n=0;
 while(G.pending().length){as(++n<6000);const ps=G.pending(),p=pick(ps);let v;const T=p.who==='host'?null:S.T[p.who];
  if(p.kind==='research'){const near=c=>Math.min(...A.EXITS.map(e=>A.DIST[S.k][c][e]));
   as(p.walk.every(c=>A.ADJ[S.k][T.R].includes(c)));as(p.run.every(c=>A.DIST[S.k][T.R][c]===2));as.equal(p.cctv,T.cam>0);
   const o=[{a:'stay'},{a:'search'},{a:'search'},{a:'detect'},{a:'walk',v:pick(p.walk)}];if(p.run.length)o.push({a:'run',v:pick(p.run)},{a:'run',v:pick(p.run)});if(p.cctv)o.push({a:'cctv',z:pick([0,1,2,3,4,5])});v=pick(o);
   if(S.r>12&&Math.random()<.5){const c=[...p.walk,...p.run].sort((a,b)=>near(a)-near(b))[0];v=near(T.R)===0?{a:'stay'}:{a:p.walk.includes(c)?'walk':'run',v:c}}}
  else if(p.kind==='beast')v=pick([...(p.cctv?[{b:'cctv',z:pick([0,1,2,3,4,5])}]:[]),{b:'auto'},{b:'move',v:pick(p.cells)},{b:'attack',v:pick([p.from,...p.cells])}]);
  else v=A.fallback(p);
  as.equal(G.answer(p.id,'엉뚱한 답'),p.kind==='reveal');if(p.kind==='reveal'){L.push([p.id,1]);continue}
  // 상태 직접 예측
  const b4={r:S.r,T:S.T.map(T=>({...T}))};let exp=null;
  if(p.kind==='research'&&v.a==='run'){const by=S.T.map((U,u)=>u).filter(u=>u!==p.who&&!S.T[u].esc&&!A.isSafe(v.v)&&A.DIST[S.k][S.T[u].M][v.v]<=1);exp=by.length&&T.safe<S.r?by:[];if(by.length&&T.safe>=S.r)st.safe++}
  as(G.answer(p.id,v));L.push([p.id,v]);
  if(exp){const d=S.T.map((U,u)=>U.caps-b4.T[u].caps);as.deepEqual(d.map((x,u)=>x?u:-1).filter(u=>u>=0),exp);if(exp.length){st.auto++;if(exp.length>1)st.split++;as(Math.abs(S.T.reduce((s,U,u)=>s+U.cap-b4.T[u].cap,0)-3)<1e-9)}}
  if(p.kind==='beast'&&v.b==='attack'){const hit=b4.T.map((U,u)=>u).filter(u=>u!==p.who&&!b4.T[u].esc&&b4.T[u].R===v.v&&b4.T[u].safe<b4.r);const c=S.T[p.who].caps-b4.T[p.who].caps;as(c===hit.length||(G.pending()[0]?.kind==='respawn'));if(hit.length>1)st.multi++}
  if(p.kind==='fight')st.fight++;if(p.kind==='push')st.push++;if(p.kind==='relocate')st.relo++;if(p.kind==='respawn')st.resp++;if(p.kind==='foe')st.foe++;
  // 불변식
  const tot=Object.values(S.items).flat().concat(...S.T.map(T=>T.bag));if(S.r)as.equal(tot.length,S.r>12?21:18),as.equal(tot.reduce((a,b)=>a+b),S.r>12?69:54);
  if(S.r&&!G.pending().some(q=>q.kind==='relocate'||q.kind==='respawn'))for(const T of S.T)if(!T.esc)as(A.isOpen(T.R,S.k)&&A.isOpen(T.M,S.k));
  for(const c in S.items)if(S.items[c].length)as(A.isOpen(c,S.k));
  for(const U of S.T)for(const e of U.ears.slice(-1))for(const h of e.l){as(h.a!==null||h.b!==null);as(h.a===null||h.a<=4);as(h.b===null||h.b<=8)}
 }
 as.equal(S.stage,'end');as(S.T.every(T=>!T.esc||T.escR>=13));st.cap+=S.T.reduce((s,T)=>s+T.caught,0);st.esc+=S.T.filter(T=>T.esc).length;
 as(Math.abs(S.T.reduce((s,T)=>s+T.cap,0)-3*S.T.reduce((s,T)=>s+T.caught,0))<1e-6);
 if(g%50===0){const H=A.create(g*7+OFF);for(const[i,v]of L)as(H.answer(i,v));as.deepEqual(H.S,S)}
}
// 룰북 예시 (옛 맵)
const O=A.mapOf(3);as.deepEqual(O.ADJ[1].F4.slice().sort(),['C4','F1','F2','F3']);as(O.DIST[1].D2.D4===1&&O.DIST[1].A1.D2===2);
console.log('OK',games,Object.fromEntries(Object.entries(st).map(([k,v])=>[k,+(v/games).toFixed(3)])));
