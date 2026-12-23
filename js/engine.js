/* The rules and the physics: a ball on a tilting board with walls, holes, felt, bumpers, buttons and gates, slopes and trapdoors.
   Also makes boards from a seed, finds the way through, and plays them with a robot to prove they can be finished.
   No drawing and no page here. Fixed steps and seeded, so the same seed always makes the same board.
   Units: a square of the board is 10 across. x goes right, y goes down. */
const TW=(()=>{
  const S=10,BR=1.75,HR=2.1,WT=.55,STEP=1/240;                 // square, ball, hole, half a wall
  const K=900,DRAG=1.1,ROLL=5,BOUNCE=.36,MAXT=.36,MAXV=170;     // how hard a tilt pulls, slowing down, wall bounce, steepest tilt that counts
  const LID=3.8,LIDOPEN=1.5,FELT=4.2,SLOPE=52;                  // trapdoors: seconds for a round, seconds open; felt drag; slope pull
  const READY=.75,FALLT=.7,WINT=1.1,HUNT=60,HUNTFALL=5,FALLPEN=5;

  /* ---------- random numbers from a word ---------- */
  function hash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return(h^h>>>15)>>>0}
  function rng(seed){let s=hash(seed)|0;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    f.int=n=>Math.floor(f()*n);f.pick=a=>a[f.int(a.length)];f.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=f.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};return f}

  /* ---------- geometry ---------- */
  function near(s,x,y){const dx=s[2]-s[0],dy=s[3]-s[1],l=dx*dx+dy*dy;let t=l?((x-s[0])*dx+(y-s[1])*dy)/l:0;t=t<0?0:t>1?1:t;return[s[0]+dx*t,s[1]+dy*t]}
  const segDist=(s,x,y)=>{const p=near(s,x,y);return Math.hypot(x-p[0],y-p[1])};
  /* is the lid of a trapdoor open? also how far (0 shut, 1 open) */
  function lid(h,t){const p=((t+h[3])%LID+LID)%LID,e=.22;if(p>=LIDOPEN+e)return p>LID-.0?1:0;return p<e?p/e:p<LIDOPEN?1:1-(p-LIDOPEN)/e}
  const lidWait=(h,t)=>{const p=((t+h[3])%LID+LID)%LID;return p<LIDOPEN+.22?0:LID-p}; // seconds until it opens (0: open now)
  /* how much room the ball has at x,y: from hole edges, and from walls. gates: which gates are still shut */
  function room(B,x,y,open){
    let h=9;for(const o of B.holes){const d=Math.hypot(x-o[0],y-o[1])-o[2];if(o.length<4&&d<h)h=d}
    let w=Math.min(x,y,B.C*S-x,B.R*S-y)-BR;for(const s of B.walls){const d=segDist(s,x,y)-WT-BR;if(d<w)w=d}
    B.gates.forEach((g,i)=>{if(i>=open){const d=segDist(g.w,x,y)-WT-BR;if(d<w)w=d}});
    for(const b of B.bumps){const d=Math.hypot(x-b[0],y-b[1])-b[2]-BR;if(d<w)w=d}
    return[h,w];
  }

  /* ---------- the way through: shortest safe route on a fine grid, then smoothed ---------- */
  function leg(B,a,b,open){
    const W=B.C*S,H=B.R*S,n=W*H,cost=new Float32Array(n),id=(x,y)=>Math.min(H-1,Math.max(0,Math.floor(y)))*W+Math.min(W-1,Math.max(0,Math.floor(x)));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const[h,w]=room(B,x+.5,y+.5,open);cost[y*W+x]=w<.02||h<.3?-1:1+(h<2.4?Math.pow(2.4-h,2)*1.6:0)+(w<.8?(.8-w)*.6:0)}
    const s=id(...a),e=id(...b);if(cost[s]<0)cost[s]=3;if(cost[e]<0)return null;
    const D=new Float64Array(n).fill(1e9),P=new Int32Array(n).fill(-1),heap=[[0,s]];D[s]=0;
    const push=v=>{let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p}heap[i]=v},pop=()=>{const r=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=v[0])break;heap[i]=heap[c];i=c}heap[i]=v}return r};
    while(heap.length){const[d,i]=pop();if(d>D[i])continue;if(i===e)break;const x=i%W,y=(i-x)/W;
      for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(cost[j]<0||dx&&dy&&(cost[y*W+X]<0||cost[Y*W+x]<0))continue;const q=d+(cost[i]+cost[j])/2*(dx&&dy?1.4142:1);if(q<D[j]){D[j]=q;P[j]=i;push([q,j])}}}
    if(P[e]<0&&e!==s)return null;
    let L=[];for(let i=e;i>=0;i=P[i])L.push([i%W+.5,Math.floor(i/W)+.5]);L.reverse();L[0]=a.slice();L[L.length-1]=b.slice();
    for(let k=0;k<14;k++){const M=L.map(p=>p.slice());for(let i=1;i<L.length-1;i++){const x=(M[i-1][0]+M[i][0]*2+M[i+1][0])/4,y=(M[i-1][1]+M[i][1]*2+M[i+1][1])/4,[h,w]=room(B,x,y,open),[h0]=room(B,M[i][0],M[i][1],open);if(w>.05&&(h>1.6||h>=h0-.02))L[i]=[x,y]}}
    return L;
  }
  /* the whole way: start, then each button in turn, then the finish */
  function route(B){const L=[];let a=B.start;for(let i=0;i<=B.gates.length;i++){const b=i<B.gates.length?B.gates[i].b:B.goal,l=leg(B,a,b,i);if(!l)return null;L.push(l);a=b}return L}
  /* how nerve-racking a route is: every stretch close to a hole adds up */
  function risk(B,L){let r=0;L.forEach((l,k)=>l.forEach(p=>{const h=room(B,p[0],p[1],k)[0];r+=1/(Math.max(0,h)+.6)}));return r/10+B.holes.filter(h=>h.length>3).length*1.5}

  /* ---------- making a board ----------
     o: {C,R size; len [min,max] squares on the way; side, turn, mouth, dead: chances of a hole beside a straight, in the outer
     corner of a bend, in the mouth of a side path, in a dead end; braid; felt, bump, gates, slopes, lids: how many; marks} */
  const DIR=[[1,0],[0,1],[-1,0],[0,-1]];
  function make(seed,o){o=Object.assign({},o);for(let k=0;k<600;k++){const B=attempt(seed+'/'+k,o);if(B)return B;
    if(k%30===29){o.len=[Math.max(6,o.len[0]-2),o.len[1]];if(o.side){o.side*=.85;o.turn*=.85}if(o.holes)o.holes=[Math.max(2,o.holes[0]-1),99]} // too much to ask: ease off, so there is always a board
    if(k===90)for(const e of['gates','lids','slopes'])if(o[e]>1)o[e]--;if(k===240)o.gates=0;if(k===360)o.lids=o.slopes=0}
    throw Error('no board for '+seed)}
  function maze(q,C,R,bias){ // open[i] = bit per direction
    const n=C*R,open=new Uint8Array(n),seen=new Uint8Array(n),st=[q.int(n)];seen[st[0]]=1;
    while(st.length){const i=q()<bias?st[st.length-1]:st[q.int(st.length)],x=i%C,y=(i-x)/C,ds=[0,1,2,3].filter(d=>{const X=x+DIR[d][0],Y=y+DIR[d][1];return X>=0&&Y>=0&&X<C&&Y<R&&!seen[Y*C+X]});
      if(!ds.length){st.splice(st.indexOf(i),1);continue}const d=q.pick(ds),j=i+DIR[d][0]+DIR[d][1]*C;open[i]|=1<<d;open[j]|=1<<((d+2)%4);seen[j]=1;st.push(j)}
    return open;
  }
  function walk(open,C,a){const D=new Int16Array(open.length).fill(-1),P=new Int16Array(open.length).fill(-1),Q=[a];D[a]=0;for(const i of Q)for(let d=0;d<4;d++)if(open[i]>>d&1){const j=i+DIR[d][0]+DIR[d][1]*C;if(D[j]<0){D[j]=D[i]+1;P[j]=i;Q.push(j)}}return{D,P}}
  /* walls between squares, joined into long pieces */
  function wallsOf(open,C,R){const W=[];
    for(let y=1;y<R;y++){let s=-1;for(let x=0;x<=C;x++){const w=x<C&&!(open[(y-1)*C+x]>>1&1);if(w&&s<0)s=x;if(!w&&s>=0){W.push([s*S,y*S,x*S,y*S]);s=-1}}}
    for(let x=1;x<C;x++){let s=-1;for(let y=0;y<=R;y++){const w=y<R&&!(open[y*C+x-1]&1);if(w&&s<0)s=y;if(!w&&s>=0){W.push([x*S,s*S,x*S,y*S]);s=-1}}}
    return W}
  const mid=(i,C)=>[(i%C+.5)*S,(Math.floor(i/C)+.5)*S];
  function attempt(seed,o){
    const q=rng(seed),{C,R}=o,open=maze(q,C,R,o.bias||.8),start=q.int(C),T=walk(open,C,start);
    let goal=-1;const ends=[];for(let i=0;i<C*R;i++)if(T.D[i]>=o.len[0]&&T.D[i]<=o.len[1]&&(o.calm||Math.floor(i/C)>=R-3))ends.push(i);if(!ends.length)return null;goal=q.pick(ends);
    const path=[];for(let i=goal;i>=0;i=T.P[i])path.unshift(i);const on=new Map(path.map((c,i)=>[c,i])),n=path.length;
    // where each square off the way joins it
    const root=new Map();for(let i=0;i<C*R;i++)if(!on.has(i)){let j=i;while(!on.has(j))j=T.P[j];root.set(i,on.get(j))}
    const off=[...root.keys()];
    // rooms: knock out some walls between squares that hang off the same part of the way, so there is never a short cut past a gate or a trapdoor
    for(const i of off)for(const d of[0,1]){const x=i%C+DIR[d][0],y=Math.floor(i/C)+DIR[d][1],j=y*C+x;if(x<C&&y<R&&root.has(j)&&!(open[i]>>d&1)&&q()<(o.braid||0)&&(o.calm||root.get(i)===root.get(j))){open[i]|=1<<d;open[j]|=1<<((d+2)%4)}}
    const B={C,R,start:mid(start,C),goal:mid(goal,C),walls:[],holes:[],felt:[],slopes:[],bumps:[],gates:[],marks:[],beads:[]};
    const deg=i=>[0,1,2,3].filter(d=>open[i]>>d&1).length,dirOf=(a,b)=>[0,1,2,3].find(d=>a+DIR[d][0]+DIR[d][1]*C===b),keep=new Set([0,1,n-1]),used=new Set();
    // rest points: brass rings to start again from
    if(o.marks)for(let k=1;k<=o.marks;k++){const i=Math.round(n*k/(o.marks+1));B.marks.push(mid(path[i],C));keep.add(i)}
    // buttons and gates: the button is up a side path before the gate
    if(o.gates){let from=2;for(let g=0;g<o.gates;g++){const to=Math.floor(n*(g+1)/(o.gates+.35)),cs=off.filter(i=>root.get(i)>=from&&root.get(i)<to-1&&T.D[i]-root.get(i)<=4&&!used.has(i));if(!cs.length)return null;
        cs.sort((a,b)=>T.D[b]-root.get(b)-T.D[a]+root.get(a));const c=cs[q.int(Math.min(3,cs.length))],r=root.get(c),k=Math.min(n-2,r+1+q.int(Math.max(1,to-r-1)));let j=c;while(!on.has(j)){used.add(j);j=T.P[j]}keep.add(r);
        const a=path[k],b=path[k+1],d=dirOf(a,b),[x,y]=mid(a,C),X=x+DIR[d][0]*S/2,Y=y+DIR[d][1]*S/2;B.gates.push({w:DIR[d][0]?[X,Y-S/2,X,Y+S/2]:[X-S/2,Y,X+S/2,Y],b:mid(c,C)});from=k+1}
    }
    B.walls=wallsOf(open,C,R);
    const free=[];for(let i=1;i<n-1;i++)if(!keep.has(i))free.push(i);
    const straight=i=>i>0&&i<n-1&&dirOf(path[i-1],path[i])===dirOf(path[i],path[i+1]);
    const take=(k,f)=>{const L=q.shuffle(free.filter(i=>!used.has('p'+i)&&f(i)));const r=[];for(const i of L){if(r.length>=k)break;if(r.some(j=>Math.abs(i-j)<3))continue;r.push(i);used.add('p'+i)}return r};
    if(o.lids){const L=take(o.lids,i=>straight(i)&&i>2);if(L.length<o.lids)return null;L.forEach(i=>B.holes.push([...mid(path[i],C),2.6,Math.round(q()*LID*10)/10]))}
    if(o.slopes){const L=take(o.slopes,i=>straight(i)&&i<n-2);if(L.length<o.slopes)return null;L.forEach(i=>{const[x,y]=mid(path[i],C),d=dirOf(path[i],path[i+1]),s=q()<.5?(d+(q()<.5?1:3))%4:(d+(q()<.35?0:2))%4;B.slopes.push([x-S/2+WT,y-S/2+WT,S-2*WT,S-2*WT,DIR[s][0],DIR[s][1]]);used.delete('p'+i);if(s%2===d%2)used.add('p'+i)})}
    if(o.felt){take(o.felt,()=>true).forEach(i=>{const[x,y]=mid(path[i],C);B.felt.push([x-S/2+WT,y-S/2+WT,S-2*WT,S-2*WT]);used.delete('p'+i)})}
    if(!o.calm){
      for(const i of free){if(used.has('p'+i))continue;const[x,y]=mid(path[i],C),a=dirOf(path[i-1],path[i]),b=dirOf(path[i],path[i+1]),e=2.25;
        if(a===b){if(q()<o.side){const s=q()<.5?1:-1;B.holes.push([x+(DIR[a][0]?0:s*e),y+(DIR[a][0]?s*e:0),HR])}}
        else if(q()<o.turn)B.holes.push([x+(DIR[a][0]-DIR[b][0])*e,y+(DIR[a][1]-DIR[b][1])*e,HR])}
      for(const i of off){if(used.has(i))continue;const j=T.P[i],[x,y]=mid(i,C);if(on.has(j)&&q()<o.mouth){const d=dirOf(j,i);if(!used.has('p'+on.get(j))||true)B.holes.push([x-DIR[d][0]*1.6,y-DIR[d][1]*1.6,HR])}else if(!on.has(j)&&q()<(deg(i)===1?o.dead:o.dead*.6))B.holes.push([x,y,HR])}
      if(o.bump){let k=0;for(const i of q.shuffle(off.slice())){if(k>=o.bump)break;const[x,y]=mid(i,C);if(used.has(i)||B.holes.some(h=>Math.hypot(h[0]-x,h[1]-y)<5))continue;B.bumps.push([x,y,1.5]);k++}
        for(const i of take(o.bump-k,i=>!straight(i))){const[x,y]=mid(path[i],C),a=dirOf(path[i-1],path[i]),b=dirOf(path[i],path[i+1]);if(B.holes.some(h=>Math.hypot(h[0]-x,h[1]-y)<5))continue;B.bumps.push([x+(DIR[a][0]-DIR[b][0])*2.6,y+(DIR[a][1]-DIR[b][1])*2.6,1.3])}}
    }else{const D=off.filter(i=>deg(i)===1);q.shuffle(D);for(const i of[...D,...q.shuffle(path.slice(3,-1))])if(B.beads.length<(o.beads||5))B.beads.push(mid(i,C));
      if(o.bump)for(const i of q.shuffle(off.slice())){if(B.bumps.length>=o.bump)break;const[x,y]=mid(i,C);if(deg(i)<3||B.beads.some(b=>b[0]===x&&b[1]===y))continue;B.bumps.push([x,y,1.4])}}
    B.holes=B.holes.map(h=>h.map(v=>Math.round(v*100)/100));B.slopes=B.slopes.map(h=>h.map(v=>Math.round(v*100)/100));
    if(o.holes&&(B.holes.length<o.holes[0]||B.holes.length>o.holes[1]))return null;
    const L=route(B);if(!L)return null;
    if(!o.calm){const r=robot(B,L,{});if(!r.done||r.falls)return null;B.secs=Math.round(r.t)}
    return B;
  }
  /* an open board for Bead Hunt: short walls and scattered holes, every bead can be reached */
  function arena(seed){
    for(let k=0;;k++){const q=rng(seed+'/'+k),C=6,R=9,W=C*S,H=R*S,B={C,R,start:[W/2,H/2],goal:null,walls:[],holes:[],felt:[],slopes:[],bumps:[],gates:[],marks:[],beads:[]};
      for(let i=0;i<9;i++){const h=q()<.5,x=1+q.int(C-(h?2:1)),y=1+q.int(R-(h?1:2));B.walls.push(h?[x*S,y*S,x*S+S,y*S]:[x*S,y*S,x*S,y*S+S])}
      if(B.walls.some(s=>segDist(s,...B.start)<6))continue;
      for(let i=0;i<200&&B.holes.length<9;i++){const x=5+q.int(W-9),y=5+q.int(H-9);if(Math.hypot(x-W/2,y-H/2)<12||B.holes.some(h=>Math.hypot(h[0]-x,h[1]-y)<11)||B.walls.some(s=>segDist(s,x,y)<HR+WT+.3))continue;B.holes.push([x,y,HR])}
      if(B.holes.length<9)continue;let bad=0;for(const p of[[5,5],[W-5,5],[5,H-5],[W-5,H-5]])if(room(B,...p,0)[0]>.5&&!leg(B,B.start,p,0))bad++;if(!bad)return B}
  }
  function newBead(G){const q=G.q,B=G.B;for(let i=0;i<300;i++){const x=4+q()*(B.C*S-8),y=4+q()*(B.R*S-8),[h,w]=room(B,x,y,0);if(h<1.9||w<.6||Math.hypot(x-G.x,y-G.y)<14||G.beads.some(b=>Math.hypot(b[0]-x,b[1]-y)<12))continue;if(i<200&&!leg(B,B.start,[x,y],0))continue;return[Math.round(x*10)/10,Math.round(y*10)/10]}return[B.start[0],B.start[1]]}

  /* ---------- how hard: d from 0 (first board) to 1 ---------- */
  function plan(d,q,f){ // f: which extras may appear: felt, bump, gates, slopes, lids
    const C=d<.12?5:d<.55?6:7,R=C===5?8:C===6?9:11,l=Math.round(9+d*23+(C-5)*2);
    const o={C,R,len:[l-2,l+4],side:.08+d*.5,turn:.1+d*.55,mouth:.35+d*.5,dead:.4+d*.45,braid:.25+d*.1,marks:l>17?(l>25?2:1):0,holes:[3+Math.round(d*6),40]};
    const has=k=>f&&f.includes(k);if(has('felt'))o.felt=1+q.int(3);if(has('bump'))o.bump=1+q.int(3);if(has('gates'))o.gates=d>.5&&q()<.5?2:1;if(has('slopes'))o.slopes=1+q.int(d>.5?3:2);if(has('lids'))o.lids=1+q.int(d>.6?3:2);
    return o;
  }
  const EXTRAS=['felt','bump','gates','slopes','lids'];
  function boardFor(G){
    if(G.mode==='boards')return JSON.parse(JSON.stringify(LV[G.lv]));if(G.mode==='lesson')return JSON.parse(JSON.stringify(G.lesson));
    const s=G.seed+':'+G.k,q=rng('plan'+s);
    if(G.mode==='hunt')return arena(s);
    if(G.mode==='calm'){const C=Math.min(7,5+Math.floor(G.k/4)),R=C===5?8:C===6?9:11;return make(s,{C,R,len:[C*2,C*R],calm:true,braid:.1,bias:.7,beads:5,bump:G.k%3===2?3:0})}
    if(G.mode==='daily'){const x=q.shuffle(EXTRAS.slice()).slice(0,1+q.int(2));return make(s,plan(.42+q()*.25,q,x))}
    const d=Math.min(1,.02+G.k*.05),x=G.k<3?[]:q.shuffle(EXTRAS.slice(0,Math.min(5,1+Math.floor(G.k/2)))).slice(0,G.k>10?2:1);return make(s,plan(d,q,x)); // endless
  }
  let LV=[];

  /* ---------- a game ---------- */
  function create(o){
    const G={v:1,mode:o.mode,lv:o.lv||0,day:o.day||'',id:o.id||'',seed:o.mode==='daily'?'daily-'+o.day:o.seed!=null?String(o.seed):String(Math.random()).slice(2),k:0,lesson:o.lesson||null,
      clock:0,falls:0,balls:3,got:0,boards:0,score:0,left:HUNT,over:false,result:'',ev:[],tx:0,ty:0};
    load(G);return G;
  }
  function load(G){G.B=boardFor(G);G.q=rng(G.seed+'beads'+G.k+G.got);G.t=0;G.mark=-1;G.open=0;G.ob=0;G.seenL=0;place(G,G.B.start);G.beads=[];if(G.mode==='hunt'){for(let i=0;i<3;i++)G.beads.push(newBead(G))}else G.beads=G.B.beads.map(b=>b.slice())}
  function place(G,p){G.x=p[0];G.y=p[1];G.vx=G.vy=0;G.phase='ready';G.pt=0}
  const starsFor=f=>f===0?3:f<=2?2:1;
  const lvl=(a,b)=>{let x=a||0,y=b||0;const l=Math.hypot(x,y);if(l>MAXT){x*=MAXT/l;y*=MAXT/l}return[x,y]};
  /* the tilt: how far the board leans right (x) and towards you (y), as the sine of the angle */
  function tilt(G,x,y){[G.tx,G.ty]=lvl(x,y)}
  function update(G,dt){
    if(G.over)return;const B=G.B,E=G.ev;G.pt+=dt;G.t+=dt;
    if(G.phase==='ready'){if(G.pt>=READY){G.phase='play';G.pt=0}return}
    if(G.phase==='fall'){const h=G.hole,k=Math.min(1,dt*14);G.x+=(h[0]-G.x)*k;G.y+=(h[1]-G.y)*k;if(G.pt>=FALLT)afterFall(G);return}
    if(G.phase==='won'){const k=Math.min(1,dt*12);G.x+=(B.goal[0]-G.x)*k;G.y+=(B.goal[1]-G.y)*k;if(G.pt>=WINT)afterWin(G);return}
    G.clock+=dt;
    if(G.mode==='hunt'){G.left-=dt;if(G.left<=0){G.left=0;G.over=true;G.result='done';E.push({t:'time'});return}}
    let ax=G.tx*K,ay=G.ty*K,c=DRAG;
    for(const f of B.felt)if(G.x>f[0]&&G.y>f[1]&&G.x<f[0]+f[2]&&G.y<f[1]+f[3])c+=FELT;
    for(const s of B.slopes)if(G.x>s[0]&&G.y>s[1]&&G.x<s[0]+s[2]&&G.y<s[1]+s[3]){ax+=s[4]*SLOPE;ay+=s[5]*SLOPE}
    // a hole's edge: once the middle of the ball is past it, the ball tips in; a quick ball can still skim the rim
    for(const h of B.holes){const o=h.length<4?1:lid(h,G.t);if(o<.5)continue;const dx=h[0]-G.x,dy=h[1]-G.y,d=Math.hypot(dx,dy);if(d>=h[2])continue;
      if(d<h[2]*.55||o<1&&d<h[2]*.8){G.phase='fall';G.pt=0;G.hole=h;G.falls++;E.push({t:'fall',x:h[0],y:h[1]});return}
      const p=(70+420*(1-d/h[2]))/(d||1);ax+=dx*p;ay+=dy*p}
    const sp=Math.hypot(G.vx,G.vy),a=Math.hypot(ax,ay);
    if(sp<.4&&a<ROLL){G.vx=G.vy=0}
    else{if(sp>0){const f=Math.min(sp/dt,ROLL+c*sp);ax-=G.vx/sp*f;ay-=G.vy/sp*f}G.vx+=ax*dt;G.vy+=ay*dt}
    const v=Math.hypot(G.vx,G.vy);if(v>MAXV){G.vx*=MAXV/v;G.vy*=MAXV/v}
    G.x+=G.vx*dt;G.y+=G.vy*dt;
    const W=B.C*S,H=B.R*S,hit=(nx,ny,pen,e=BOUNCE)=>{G.x+=nx*pen;G.y+=ny*pen;const u=G.vx*nx+G.vy*ny;if(u<0){const k=-u<4?1:1+e;G.vx-=k*u*nx;G.vy-=k*u*ny;if(-u>5)E.push({t:'hit',v:-u,x:G.x-nx*BR,y:G.y-ny*BR})}};
    if(G.x<BR)hit(1,0,BR-G.x);if(G.x>W-BR)hit(-1,0,G.x-W+BR);if(G.y<BR)hit(0,1,BR-G.y);if(G.y>H-BR)hit(0,-1,G.y-H+BR);
    const wall=s=>{const p=near(s,G.x,G.y),dx=G.x-p[0],dy=G.y-p[1],d=Math.hypot(dx,dy);if(d<WT+BR&&d>1e-6)hit(dx/d,dy/d,WT+BR-d)};
    for(const s of B.walls)wall(s);for(let i=G.open;i<B.gates.length;i++)wall(B.gates[i].w);
    for(let i=0;i<B.bumps.length;i++){const b=B.bumps[i],dx=G.x-b[0],dy=G.y-b[1],d=Math.hypot(dx,dy);if(d<b[2]+BR&&d>1e-6){const nx=dx/d,ny=dy/d,u=G.vx*nx+G.vy*ny;G.x+=nx*(b[2]+BR-d);G.y+=ny*(b[2]+BR-d);if(u<0){const k=-u<6?-u*.2:Math.min(75,Math.max(34,-u*1.05));G.vx+=(k-u)*nx;G.vy+=(k-u)*ny;if(-u>=6)E.push({t:'bump',i})}}}
    // things to roll over
    if(G.open<B.gates.length){const b=B.gates[G.open].b;if(Math.hypot(G.x-b[0],G.y-b[1])<2.4){E.push({t:'button',i:G.open});G.open++;G.ob=G.t}}
    for(let i=G.mark+1;i<B.marks.length;i++)if(Math.hypot(G.x-B.marks[i][0],G.y-B.marks[i][1])<3.6){G.mark=i;E.push({t:'mark',i})}
    for(let i=G.beads.length-1;i>=0;i--)if(Math.hypot(G.x-G.beads[i][0],G.y-G.beads[i][1])<BR+1.3){const[b]=G.beads.splice(i,1);G.got++;E.push({t:'bead',x:b[0],y:b[1],n:G.got});if(G.mode==='hunt'){G.score=G.got;G.beads.push(newBead(G))}}
    if(B.goal&&Math.hypot(G.x-B.goal[0],G.y-B.goal[1])<2.2){G.phase='won';G.pt=0;G.boards++;E.push({t:'goal'})}
  }
  function afterFall(G){
    if(G.mode==='endless'){G.balls--;if(G.balls<=0){G.balls=0;G.over=true;G.result='over';G.ev.push({t:'over'});return}}
    if(G.mode==='hunt')G.left=Math.max(.01,G.left-HUNTFALL);
    place(G,G.mark>=0?G.B.marks[G.mark]:G.B.start);G.ev.push({t:'back'});
  }
  function afterWin(G){
    if(G.mode==='endless'||G.mode==='calm'){G.k++;if(G.mode==='endless'){G.score=G.boards;if(G.boards%5===0){G.balls++;G.ev.push({t:'extra'})}}load(G);G.ev.push({t:'next'});return}
    if(G.mode==='daily')G.score=Math.round((G.clock+G.falls*FALLPEN)*10)/10;
    G.over=true;G.result='done';G.ev.push({t:'done'});
  }
  /* saving: the board itself is made again from its seed */
  function snapshot(G){const{B,q,ev,...s}=G;void B;void q;void ev;return JSON.parse(JSON.stringify(s))}
  function restore(s){if(!s||s.v!==1||s.over)return null;const G=JSON.parse(JSON.stringify(s));G.ev=[];if(G.mode==='boards'&&!LV[G.lv])return null;G.B=boardFor(G);G.q=rng(G.seed+'beads'+G.k+G.got+'r');G.tx=G.ty=0;
    if(G.phase==='won'){G.x=G.B.goal[0];G.y=G.B.goal[1]}else if(G.phase==='fall')afterFall(G);else{G.vx=G.vy=0;G.phase='ready';G.pt=0}G.ev=[];return G.over?null:G}

  /* ---------- the robot: follows the way with a slightly late, slightly shaky hand ---------- */
  function driver(L,o={}){
    let k=0,i=0,ax=0,ay=0,nx=0,ny=0,n=0;const q=rng(o.seed||'bot'),shake=o.shake||0,lag=o.lag||.07,pace=o.pace||1;
    return function(G,dt){
      const B=G.B;if(G.phase!=='play'){i=-1;tilt(G,0,0);ax=ay=0;return}
      if(G.open!==k||i<0){k=G.open;i=-1}
      const l=L[Math.min(k,L.length-1)];
      if(i<0){let b=1e9;l.forEach((p,j)=>{const d=Math.hypot(p[0]-G.x,p[1]-G.y);if(d<b){b=d;i=j}})}
      while(i<l.length-1&&Math.hypot(l[i+1][0]-G.x,l[i+1][1]-G.y)<=Math.hypot(l[i][0]-G.x,l[i][1]-G.y))i++;
      const sp=Math.hypot(G.vx,G.vy);let j=Math.min(l.length-1,i+3),t=l[j];
      // slow down near holes, bends and the end
      let v=34*pace,m=9;for(let a=i;a<Math.min(l.length,i+9);a++){if(l[a].h==null)l[a].h=room(B,l[a][0],l[a][1],k)[0];m=Math.min(m,l[a].h)}v=Math.min(v,(9+m*8)*pace);
      const e=l[Math.min(l.length-1,i+8)],f=l[Math.min(l.length-1,i+4)],d1=Math.atan2(f[1]-l[i][1],f[0]-l[i][0]),d2=Math.atan2(e[1]-f[1],e[0]-f[0]);if(i<l.length-8&&Math.cos(d1-d2)<.8)v=Math.min(v,16*pace);
      let tx=t[0]-G.x,ty=t[1]-G.y;const d=Math.hypot(tx,ty)||1;let gx=tx/d*v,gy=ty/d*v;
      // wait in front of a trapdoor until there is time to cross it
      for(const h of B.holes){if(h.length<4)continue;const dd=Math.hypot(h[0]-G.x,h[1]-G.y);let ahead=false;for(let a=i;a<Math.min(l.length,i+9);a++)if(Math.hypot(l[a][0]-h[0],l[a][1]-h[1])<1.5)ahead=true;
        if(ahead&&dd>h[2]+.4&&dd<h[2]+4&&lidWait(h,G.t)<1.5){const p=(h[2]+2.4-dd)*4;gx=-(h[0]-G.x)/dd*p;gy=-(h[1]-G.y)/dd*p}else if(ahead||dd<h[2]+2){gx*=1.3;gy*=1.3}}
      let sx=0,sy=0;for(const s of B.slopes)if(G.x>s[0]&&G.y>s[1]&&G.x<s[0]+s[2]&&G.y<s[1]+s[3]){sx=s[4]*SLOPE;sy=s[5]*SLOPE}
      if(shake&&(n+=dt)>.12){n=0;nx=nx*.6+(q()-.5)*shake;ny=ny*.6+(q()-.5)*shake}
      const wx=((gx-G.vx)*7+G.vx*DRAG+(sp>.3?G.vx/sp:gx/v)*ROLL-sx)/K+nx,wy=((gy-G.vy)*7+G.vy*DRAG+(sp>.3?G.vy/sp:gy/v)*ROLL-sy)/K+ny,z=Math.min(1,dt/lag);ax+=(Math.max(-.3,Math.min(.3,wx))-ax)*z;ay+=(Math.max(-.3,Math.min(.3,wy))-ay)*z;tilt(G,ax,ay)};
  }
  function robot(B,L,o){const G={mode:'test',B,beads:[],clock:0,falls:0,got:0,boards:0,over:false,ev:[],tx:0,ty:0,t:0,mark:-1,open:0,q:null};place(G,B.start);const go=driver(L,o);let t=0;const max=o.max||150,mf=o.falls||1;
    while(!G.over&&t<max&&G.falls<mf+(o.on?999:0)){go(G,STEP*4);for(let i=0;i<4;i++)update(G,STEP);G.ev.length=0;t+=STEP*4}return{done:G.over,falls:G.falls,t:G.clock}}

  return{S,BR,HR,WT,STEP,K,MAXT,LID,LIDOPEN,READY,FALLT,WINT,HUNT,HUNTFALL,FALLPEN,EXTRAS,hash,rng,segDist,lid,lidWait,room,leg,route,risk,make,arena,plan,create,load,update,tilt,starsFor,snapshot,restore,driver,robot,setLevels(l){LV=l}};
})();
if(typeof module!=='undefined')module.exports=TW;
