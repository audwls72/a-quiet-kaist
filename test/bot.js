// 컴퓨터 조 검사: 숨은 정보를 바꿔도 판단 재료가 같은지, 무작위 조보다 잘하는지, 위치 추리가 맞는지
const A=require('../engine.js'),B=require('../bot.js'),as=require('assert');const pick=a=>a[Math.floor(Math.random()*a.length)];
const rand=p=>{if(p.kind==='research')return pick([{a:'search'},{a:'detect'},{a:'walk',v:pick(p.walk)},{a:'walk',v:pick(p.walk)},...(p.run.length?[{a:'run',v:pick(p.run)}]:[])]);if(p.kind==='beast')return pick([{b:'auto'},{b:'move',v:pick(p.cells)},{b:'attack',v:pick([p.from,...p.cells])}]);return A.fallback(p)};
const games=+process.argv[2]||60,mix=process.argv[3]!=='all',sum=[0,0],cnt=[0,0],st={cap:0,fight:0,esc:0,got:0,win:0};let ms=0,mx=0,calls=0,hit=0,base=0,q=0;const sc=[];const er={};
for(let g=0;g<games;g++){const G=A.create(g*31+7),S=G.S,bots=mix?[0,2,4]:[0,1,2,3,4,5];
 while(G.pending().length){const p=G.pending()[0];let x;if(p.who==='host'){if(p.kind==='fight')st.fight++;x=A.fallback(p)}else if(!bots.includes(p.who))x=rand(p);else{
   const v=B.view(S,p.who);
   if(S.r&&Math.random()<.03){const Z=JSON.parse(JSON.stringify(S));Z.T.forEach((T,t)=>{if(t!==p.who){T.R='D1';T.M='D2';T.bag=[5,5];T.facts=[];T.ears=[]}});Z.items={};as.deepEqual(B.view(Z,p.who),v)}
   if(p.kind==='beast'&&S.r>1){const m=B.think(v);for(const u of m.others)if(!S.T[u].esc){hit+=m.team[u][S.T[u].R]||0;base+=1/A.opened(S.k).length;q++}}
   const t0=performance.now();x=B.choose(v,p);const d=performance.now()-t0;ms+=d;mx=Math.max(mx,d);calls++;as(A.valid(p,x))}
  as(G.answer(p.id,x))}
 S.rank.forEach(x=>{const i=bots.includes(x.t)?0:1;sum[i]+=x.s;cnt[i]++;if(!i&&x.rank===1)st.win++;sc.push(x.s)});st.cap+=S.T.reduce((s,T)=>s+T.caught,0)/games;st.esc+=S.T.filter(T=>T.esc).length/games;S.T.forEach(T=>{if(T.esc)er[T.escR]=(er[T.escR]||0)+1});st.got+=S.T.reduce((s,T)=>s+T.bag.length,0)/games}
st.fight/=games;console.log(mix?'컴퓨터 3 대 무작위 3':'컴퓨터 6',{botAvg:+(sum[0]/cnt[0]).toFixed(2),randAvg:cnt[1]?+(sum[1]/cnt[1]).toFixed(2):null,...st,escRound:er,trueCellProb:+(hit/q).toFixed(3),uniform:+(base/q).toFixed(3),msAvg:+(ms/calls).toFixed(2),msMax:+mx.toFixed(1)});
if(mix)as(sum[0]/cnt[0]>sum[1]/cnt[1]);
