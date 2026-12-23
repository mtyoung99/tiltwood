/* Checks the physics and the rules, and has the robot finish all 40 boards and play every mode. Run: node test/engine.test.js */
const TW=require('../js/engine.js'),LEVELS=require('../js/levels.js'),COACH=require('../js/coach.js');TW.setLevels(LEVELS);
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const run=(G,s,f)=>{for(let t=0;t<s&&!G.over;t+=TW.STEP){if(f)f(G);TW.update(G,TW.STEP)}};
const open=(o={})=>Object.assign({C:6,R:9,start:[30,45],goal:[55,85],walls:[],holes:[],felt:[],slopes:[],bumps:[],gates:[],marks:[],beads:[]},o);
const game=(B)=>{const G=TW.create({mode:'lesson',lesson:B});run(G,TW.READY+.01);G.ev=[];return G};
/* plays with the robot, checking that the ball stays on the board and out of the walls */
function play(G,o,max=400){
  let k=null,go=null,t=0,inWall=0,out=0;const ev={};
  while(!G.over&&t<max){if(k!==G.B){k=G.B;go=TW.driver(TW.route(G.B),o)}go(G,TW.STEP*4);
    for(let i=0;i<4;i++){TW.update(G,TW.STEP);if(G.phase==='play'){const B=G.B;if(!(G.x>=TW.BR-.01&&G.y>=TW.BR-.01&&G.x<=B.C*10-TW.BR+.01&&G.y<=B.R*10-TW.BR+.01))out++;for(const s of B.walls)if(TW.segDist(s,G.x,G.y)<TW.WT+TW.BR-.35)inWall++;for(let q=G.open;q<B.gates.length;q++)if(TW.segDist(B.gates[q].w,G.x,G.y)<TW.WT+TW.BR-.35)inWall++}}
    t+=TW.STEP*4;for(const e of G.ev)ev[e.t]=(ev[e.t]||0)+1;G.ev=[]}
  return{t,ev,inWall,out};
}
// ---- physics ----
{let G=game(open());run(G,3);ok(G.x===30&&G.y===45,'a level board keeps the ball still');
 TW.tilt(G,.005,0);run(G,3);ok(G.x===30,'a hair of tilt does not move it');
 TW.tilt(G,.1,0);run(G,.4);ok(G.x>31&&Math.abs(G.y-45)<1e-9,'right side down rolls it right');TW.tilt(G,0,.1);const y=G.y;run(G,.4);ok(G.y>y,'near side down rolls it towards you');
 G=game(open());TW.tilt(G,.1,0);run(G,.6);const v=G.vx;TW.tilt(G,0,0);run(G,1);ok(G.vx<v*.4,'it slows down on a level board');run(G,6);ok(G.vx===0,'and stops');
 G=game(open());TW.tilt(G,5,5);ok(Math.hypot(G.tx,G.ty)<=TW.MAXT+1e-9,'steepest tilt is limited');run(G,8);ok(G.phase==='won'||G.x<=60&&G.y<=90,'stays on the board');
 // as fast as it goes, straight at a wall
 for(const w of[[40,0,40,90],[0,60,60,60]]){G=game(open({walls:[w],goal:[5,5]}));G.vx=w[0]===w[2]?170:0;G.vy=w[0]===w[2]?0:170;TW.tilt(G,w[0]===w[2]?1:0,w[0]===w[2]?0:1);let max=0;run(G,3,g=>max=Math.max(max,w[0]===w[2]?g.x:g.y));ok(max<(w[0]===w[2]?40:60),'never goes through a wall '+max)}
 G=game(open({holes:[[36,45,2.1]]}));TW.tilt(G,.06,0);run(G,4);ok(G.falls>=1,'rolls into a hole');ok(G.ev.some(e=>e.t==='back'),'comes back after a fall');
 G=game(open({holes:[[36,48.9,2.1]]}));TW.tilt(G,.06,0);run(G,1.2);ok(G.falls===0&&G.x>38,'rolls past a hole it does not touch');
 const far=B=>{const G=game(open(B));G.vx=60;run(G,1);return G.x};ok(far({felt:[[31,40,9,10]]})<far({})-5,'felt slows it');
 G=game(open({slopes:[[25,40,10,10,1,0]]}));run(G,1.5);ok(G.x>33,'a slope rolls it on its own');
 G=game(open({bumps:[[40,45,1.5]]}));TW.tilt(G,.1,0);let back=0;run(G,2,g=>back=Math.min(back,g.vx));ok(back<-30,'a bumper bounces it back '+back);
 const h=[36,45,2.6,0];let op=0,sh=0;for(let t=0;t<TW.LID;t+=.01)TW.lid(h,t)>.5?op++:sh++;ok(op>100&&sh>150,'trapdoors open and shut');ok(TW.lidWait(h,2)>0&&TW.lidWait(h,.5)===0,'and say when');
 G=game(open({gates:[{w:[40,0,40,90],b:[30,60]}]}));TW.tilt(G,.1,0);run(G,2);ok(G.x<38.5,'a gate holds');G.x=30;G.y=60;run(G,.1);ok(G.open===1,'the button opens it');run(G,2);ok(G.x>42,'then the ball gets through');
 G=game(open({marks:[[30,60]],holes:[[30,75,2.1]]}));TW.tilt(G,0,.08);run(G,8,g=>{if(g.falls)TW.tilt(g,0,0)});ok(G.falls===1&&Math.abs(G.y-60)<.01,'a fall goes back to the brass ring '+G.y)}
// ---- the 40 boards: the robot finishes each one, with a steady and a shaky hand ----
ok(LEVELS.length===40,'40 boards');let hard=0;
LEVELS.forEach((B,i)=>{const L=TW.route(B),nm='board '+(i+1);ok(L,nm+' has a way through');if(!L)return;
  const min=Math.min(...L.map((l,k)=>Math.min(...l.map(p=>TW.room(B,p[0],p[1],k)[0]))));ok(min>.25,nm+' leaves room beside every hole '+min.toFixed(2));
  for(const h of B.holes){ok(h[0]>h[2]-.5&&h[1]>h[2]-.5&&h[0]<B.C*10-h[2]+.5&&h[1]<B.R*10-h[2]+.5,nm+' hole on the board');ok(Math.hypot(h[0]-B.start[0],h[1]-B.start[1])>h[2]+2.5&&Math.hypot(h[0]-B.goal[0],h[1]-B.goal[1])>h[2]+2,nm+' start and finish clear of holes');for(const m of B.marks)ok(Math.hypot(h[0]-m[0],h[1]-m[1])>h[2]+1,nm+' ring clear of holes')}
  let G=TW.create({mode:'boards',lv:i}),r=play(G,{});ok(G.result==='done'&&G.falls===0,nm+' finished without a fall: '+G.falls);ok(!r.inWall&&!r.out,`${nm} ball stays legal ${r.inWall} ${r.out}`);ok((r.ev.button||0)===B.gates.length,nm+' every button used');
  G=TW.create({mode:'boards',lv:i});r=play(G,{shake:.05,lag:.13,pace:.7,seed:'t'+i});ok(G.result==='done',nm+' finished with shaky hands');hard+=G.falls;ok(!r.inWall&&!r.out,nm+' shaky ball stays legal')});
console.log('falls with shaky hands over 40 boards:',hard);
COACH.LESSONS.forEach(l=>{const G=TW.create({mode:'lesson',lesson:l.board});play(G,{});ok(G.result==='done'&&!G.falls,'lesson '+l.k)});
// ---- daily: the same for everyone, all year ----
{const day=i=>{const d=new Date(Date.UTC(2026,11,23+i));return d.toISOString().slice(0,10)};let slow=0;for(let i=0;i<120;i++){const t=Date.now(),G=TW.create({mode:'daily',day:day(i*3)});slow=Math.max(slow,Date.now()-t);if(i<40){play(G,{});ok(G.result==='done'&&G.score>=G.clock-.1,'daily '+G.day)}}
 ok(JSON.stringify(TW.create({mode:'daily',day:'2027-01-05'}).B)===JSON.stringify(TW.create({mode:'daily',day:'2027-01-05'}).B),'same board for the same day');console.log('slowest daily board to make',slow+'ms')}
// ---- three balls ----
{let slow=0;for(let s=0;s<4;s++){const G=TW.create({mode:'endless',seed:'e'+s});play(G,{},s?150:420);ok(G.boards>=8,'three balls: robot gets far '+G.boards);ok(G.balls<=3+Math.floor(G.boards/5),'extra balls');if(!s)console.log('three balls: robot finished',G.boards,'boards, balls',G.balls)}
 const G=TW.create({mode:'endless',seed:'x'});for(let i=0;i<3;i++){G.phase='play';G.B.holes.push([G.x,G.y,2.1]);run(G,2)}ok(G.over&&G.result==='over'&&G.balls===0,'three falls end it');
 for(let k=0;k<45;k++){const G=TW.create({mode:'endless',seed:'far'});G.k=k;const t=Date.now();TW.load(G);slow=Math.max(slow,Date.now()-t);ok(TW.route(G.B),'endless board '+k)}console.log('slowest endless board to make',slow+'ms')}
// ---- bead hunt ----
for(let s=0;s<6;s++){const G=TW.create({mode:'hunt',seed:'h'+s});ok(G.beads.length===3,'three beads');let L=null,go=null,at='';for(let t=0;t<120&&!G.over;t+=1/60){const b=G.beads.slice().sort((a,c)=>Math.hypot(a[0]-G.x,a[1]-G.y)-Math.hypot(c[0]-G.x,c[1]-G.y));if(at!==G.got+'/'+G.falls){at=G.got+'/'+G.falls;for(const x of b){const l=TW.leg(G.B,[G.x,G.y],x,0);if(l){L=[l];break}}go=TW.driver(L,{})}go(G,1/60);for(let i=0;i<4;i++)TW.update(G,TW.STEP);G.ev=[]}
  ok(G.over&&G.left===0,'hunt ends');ok(G.got>=15,'robot finds beads: '+G.got);ok(G.score===G.got,'score is beads')}
// ---- calm ----
{const G=TW.create({mode:'calm',seed:'c'});play(G,{},200);ok(G.boards>=8&&G.falls===0,'calm: '+G.boards+' mazes');for(let k=0;k<20;k++){G.k=k;TW.load(G);ok(!G.B.holes.length&&G.beads.length===5&&G.beads.every(b=>TW.leg(G.B,G.B.start,b,0)),'calm maze '+k)}}
// ---- saving ----
for(const m of['boards','daily','endless','hunt','calm']){const G=TW.create({mode:m,lv:20,day:'2026-12-23',seed:'s'});if(m!=='hunt'){const go=TW.driver(TW.route(G.B),{});for(let i=0;i<900;i++){go(G,TW.STEP);TW.update(G,TW.STEP)}}else run(G,3);const H=TW.restore(JSON.parse(JSON.stringify(TW.snapshot(G))));ok(H&&JSON.stringify(H.B)===JSON.stringify(G.B)&&Math.abs(H.x-G.x)<.01&&H.clock===G.clock&&H.open===G.open&&JSON.stringify(H.beads)===JSON.stringify(G.beads),'carry on '+m)}
ok(TW.restore({v:9})===null&&TW.restore(null)===null,'bad saves are ignored');
console.log(bad?bad+' of '+n+' FAILED':'all '+n+' checks passed');process.exit(bad?1:0);
