/* Screens: home, boards, setup, the game loop and steering, pause menu, end of game, style, lessons, results. */
'use strict';
TW.setLevels(LEVELS);
const ORDER=['boards','daily','endless','hunt','calm'];
const M_=COACH.MODES;
let view='home',G=null,TS=1,paused=false,raf=0,lastT=0,acc=0,lesson=null,gameOpts=null,endShown=false,endT=0,wait=0,saveT=0,noSensor=false;
const DR=DRAW.make($('board'));
const RKEY='tilt-results-v1',RES=new Map(),deleting=new Set();
const saveKey=m=>'tilt-save-'+m;
const boardName=lv=>`${DRAW.WOODS[Math.floor(lv/8)].name} ${lv%8+1}`;
const secs=t=>fmtMs(t*1000); // 1:23.4

/* ---------- small helpers ---------- */
const buzz=ms=>{if(!PLAY.vib)return;try{if(window.TiltwoodApp&&window.TiltwoodApp.vibrate)window.TiltwoodApp.vibrate(Array.isArray(ms)?ms[0]:ms);else if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}};
function keepAwake(on){try{if(window.TiltwoodApp&&window.TiltwoodApp.keepAwake){window.TiltwoodApp.keepAwake(!!on);return}}catch(e){}
  try{if(on&&navigator.wakeLock&&!keepAwake.lock)navigator.wakeLock.request('screen').then(l=>{keepAwake.lock=l;l.addEventListener('release',()=>keepAwake.lock=null)}).catch(()=>{});else if(!on&&keepAwake.lock){keepAwake.lock.release().catch(()=>{});keepAwake.lock=null}}catch(e){}}
function measureText(){const t=textScale();if(Math.abs(t-TS)>.02){TS=t;document.documentElement.style.setProperty('--ts',TS)}}
function show(v){view=v;BACKDROP.hold(v==='game'); // a liquid background holds still while you play, so the game stays smooth
  measureText();['home','places','game','stats'].forEach(id=>$(id).hidden=id!==v);
  if(v!=='game'){SND.scene('menu');SND.roll(0)}if(v==='home')startHero();else stopHero()}
function chips(el,items,cur,onPick){el.innerHTML=items.map(([k,n])=>`<button data-k="${k}" aria-pressed="${k===cur}">${n}</button>`).join('');el.onclick=e=>{const b=e.target.closest('button');if(!b)return;SND.tap();[...el.children].forEach(x=>x.setAttribute('aria-pressed',x===b));onPick(b.dataset.k)}}
const openM=id=>{$(id).hidden=false;const s=$(id).querySelector('.sheet');if(s)s.scrollTop=0};
const closeM=id=>{$(id).hidden=true};
const starRow=(n,cls='')=>`<div class="stars ${cls}" role="img" aria-label="${n} of 3 stars">${[1,2,3].map(i=>`<svg class="${i<=n?'on':''}"><use href="#iStar"/></svg>`).join('')}</div>`;
const isLight=()=>DRAW.STYLES[OPT.style].light;
function applyStyle(){if(!DRAW.STYLES[OPT.style])OPT.style='workshop';if(!DRAW.BALLS[OPT.ball])OPT.ball='steel';
  document.body.classList.remove(...Object.keys(DRAW.STYLES));document.body.classList.add(OPT.style);DR.setStyle(OPT.style,OPT.ball,OPT.line);heroD.setStyle(OPT.style,OPT.ball,true);
  DRAW.make.calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a chosen background (the same set as Solitaire's tables) sits behind the screens; the board keeps its own wood
  const c=BACKDROP.set(OPT.bg,OPT.bgmove,!isLight())||DRAW.STYLES[OPT.style].edge;
  document.querySelector('meta[name=theme-color]').setAttribute('content',c);BACKDROP.bars(c);lastBalls=''}

/* ---------- home ---------- */
/* daily: the lowest time wins; three balls: most boards; bead hunt: most beads */
const better=(m,a,b)=>m==='daily'?a.score<b.score:a.score>b.score;
const counts=(m,r)=>m!=='daily'&&m!=='hunt'||r.result==='done';
function best(m,not){let b=null;for(const r of RES.values())if(r.mode===m&&r!==not&&counts(m,r)&&(!b||better(m,r,b)))b=r;return b}
const showBest=r=>r.mode==='daily'?secs(r.score):r.mode==='endless'?plural(r.score,'board'):plural(r.score,'bead');
function boardStars(){const s={};for(const r of RES.values())if(r.mode==='boards'&&r.result==='done')s[r.lv]=Math.max(s[r.lv]||0,r.stars);return s}
const bestTime=(lv,not)=>{let t=0;for(const r of RES.values())if(r.mode==='boards'&&r!==not&&r.lv===lv&&r.result==='done'&&(!t||r.secs<t))t=r.secs;return t};
const total=o=>Object.values(o).reduce((a,x)=>a+x,0);
function drawHome(){
  const t=today(),d=[...RES.values()].filter(r=>r.mode==='daily'&&r.day===t&&r.counted)[0],ws=boardStars(),wn=Object.keys(ws).length;
  $('modes').innerHTML=ORDER.map(m=>{
    const b=best(m),st=dailyStreak();let right='';
    if(m==='daily')right=d?`<div class="best">${secs(d.score)}<small>${st>1?st+' days':'today'}</small></div>`:`<div class="best hot">Play<small>${st?st+' day streak':'new today'}</small></div>`;
    else if(m==='boards')right=wn?`<div class="best">${wn} of ${LEVELS.length}<small>${plural(total(ws),'star')}</small></div>`:'';
    else if(m==='calm')right='';
    else right=b?`<div class="best">${num(b.score)}<small>${m==='endless'?'most boards':'most beads'}</small></div>`:'';
    return`<button class="mcard" data-m="${m}"><div class="micon"><img src="icons/${m}.png" alt=""></div><div><b>${M_[m].name}</b>${loadSave(m)?'<span class="go">Game in progress</span>':`<span>${M_[m].desc}</span>`}</div>${right}</button>`}).join('');
}
$('modes').addEventListener('click',e=>{const b=e.target.closest('.mcard');if(!b)return;SND.tap();openMode(b.dataset.m)});
function openMode(m){if(!PLAY.seenTut&&!RES.size&&!openMode.asked){openMode.asked=true;openMode.then=m;openLearn(true)}else if(m==='boards')openPlaces();else openSetup(m)}
/* home picture: a little board that plays itself */
const hero={raf:0,G:null,go:null,n:Math.floor(Math.random()*900)},heroD=DRAW.make($('hero'));
function heroBoard(){
  const q=TW.rng('hero'+hero.n);let B;try{B=TW.make('hero'+hero.n,{C:10,R:4,len:[13,22],side:.12,turn:.25,mouth:.6,dead:.7,braid:.4,marks:0,bias:.75})}catch(e){B=TW.make('hero1',{C:10,R:4,len:[8,26],side:0,turn:.1,mouth:.5,dead:.5,braid:.4,marks:0,bias:.75})}void q;
  hero.G=TW.create({mode:'lesson',lesson:B});hero.G.wood=hero.n%5;hero.n++;hero.go=TW.driver(TW.route(hero.G.B),{lag:.1,pace:.62,shake:.01,seed:hero.n});heroD.clearFx()}
function startHero(){if(hero.raf)return;let l=0;const step=t=>{hero.raf=requestAnimationFrame(step);if(document.hidden||t-l<28)return;const dt=Math.min(.06,(t-l)/1000);l=t;heroFrame(dt,t/1000)};hero.raf=requestAnimationFrame(step)}
function stopHero(){cancelAnimationFrame(hero.raf);hero.raf=0}
function heroFrame(dt,t){
  const cv=$('hero'),w=cv.clientWidth,h=cv.clientHeight;if(!w)return;if(!hero.G||hero.G.over)heroBoard();const g=hero.G;heroD.resize(w,h);
  if(!DRAW.make.calm)for(let i=Math.round(dt/TW.STEP/4);i>0;i--){hero.go(g,TW.STEP*4);for(let k=0;k<4;k++)TW.update(g,TW.STEP);for(const e of g.ev)heroD.event(g,e);g.ev=[]}
  heroD.frame(g,t)}

/* ---------- the 40 boards, eight in each wood ---------- */
const isOpen=(ws,i)=>ws[i]!=null||Array.from({length:i},(_,k)=>k).filter(k=>ws[k]==null).length<3;
function openPlaces(){
  show('places');const ws=boardStars(),sv=loadSave('boards');let first=LEVELS.findIndex((_,i)=>ws[i]==null);
  $('plist').innerHTML=DRAW.WOODS.map((S,p)=>{const L=Array.from({length:8},(_,k)=>p*8+k),st=L.reduce((a,i)=>a+(ws[i]||0),0);
    return`<div class="place"><div class="pcap"><b>${S.name}</b><span>${st} of 24 <svg><use href="#iStar"/></svg></span></div><div class="walls">`+
      L.map(i=>`<button data-i="${i}" class="${i===first?'now':''}${sv&&sv.lv===i?' sv':''}" ${isOpen(ws,i)?'':'disabled'} aria-label="${boardName(i)}, ${ws[i]!=null?ws[i]+' stars':'not finished'}"><canvas></canvas><span>${i%8+1}</span>${ws[i]!=null?starRow(ws[i]):''}</button>`).join('')+`</div></div>`}).join('');
  $('plist').querySelectorAll('button').forEach(b=>{const cv=b.querySelector('canvas'),i=+b.dataset.i;DRAW.thumb(cv,LEVELS[i],Math.floor(i/8),OPT.style,cv.clientWidth||56,cv.clientHeight||88)});
  $('places').scrollTop=0;const now=$('plist').querySelector('.now');if(now&&first>7)now.closest('.place').scrollIntoView({block:'start'});
}
$('plist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;SND.tap();openSetup('boards',+b.dataset.i)});
$('plBack').addEventListener('click',()=>{show('home');drawHome()});

/* ---------- setup ---------- */
let setupMode='daily',setupLv=0;
const playedToday=()=>[...RES.values()].some(r=>r.mode==='daily'&&r.day===today()&&r.counted);
function openSetup(m,lv=0){
  setupMode=m;setupLv=lv;const J=m==='boards';
  $('suTitle').textContent=J?boardName(lv):M_[m].name;$('suSub').textContent=J?'':M_[m].desc;$('suPic').hidden=!J;
  const s=loadSave(m),mine=s&&(!J||s.lv===lv);$('suResume').hidden=!mine;
  if(mine)$('suResume').textContent=m==='daily'?'Carry on: '+secs(s.clock)+' so far':'Carry on: '+(J?secs(s.clock)+' so far':m==='hunt'?plural(Math.ceil(s.left),'second')+' left':m==='calm'?'maze '+(s.k+1):`board ${s.k+1}, ${plural(s.balls,'ball')}`);
  // today's board can't be started over until it has been finished once, so the first time is a fair one
  $('suStart').hidden=mine&&m==='daily'&&!playedToday();$('suStart').textContent=mine?'Start a new game':'Play';$('suResume').className=$('suStart').hidden?'big':'ghost';
  const bt=J?bestTime(lv):0;
  $('suWn').textContent=m==='daily'?(playedToday()?"You've finished today's board. Play again for fun: only your first finish counts.":'Your first finish today is the one that counts.'):bt?'Best time '+secs(bt):'';
  chips($('suCtl'),[['tilt','Tilt the phone'],['finger','Use a finger']],PLAY.ctl,k=>{PLAY.ctl=k;noSensor=false;savePLAY()});
  openM('setup');if(J)DRAW.thumb($('suPic'),LEVELS[lv],Math.floor(lv/8),OPT.style,130,200);
}
const closeSetup=()=>{closeM('setup')};
$('suStart').addEventListener('click',()=>{const m=setupMode,s=loadSave(m);if(s)endSaved(m,s);closeSetup();startGame({mode:m,lv:setupLv})});
$('suResume').addEventListener('click',()=>{const s=loadSave(setupMode);closeSetup();if(s)resumeGame(s)});
$('suRules').addEventListener('click',()=>showRules(setupMode));
$('suCancel').addEventListener('click',closeSetup);

/* ---------- saved games: one per mode ---------- */
/* only looks at what was saved; the board is made again when the game is carried on */
function loadSave(m){const s=store.get(saveKey(m),null);if(!s)return null;if(s.v!==1||s.mode!==m||s.over||m==='boards'&&!LEVELS[s.lv]){store.del(saveKey(m));return null}if(m==='daily'&&s.day!==today()){endSaved(m,s);return null}return s}
function endSaved(m,g){store.del(saveKey(m));if(g&&!g.over)record(g,m==='calm'?'done':'quit')}
const started=g=>g.clock>1.5||g.boards>0;
function saveGame(){if(!G||G.over||G.mode==='lesson'||!started(G))return;store.set(saveKey(G.mode),TW.snapshot(G))}

/* ---------- the game ---------- */
const byTilt=()=>PLAY.ctl==='tilt'&&!noSensor;
function startGame(o){
  gameOpts=o;lesson=o.mode==='lesson'?COACH.LESSONS.find(l=>l.k===o.lesson):null;
  G=TW.create({mode:o.mode,day:o.mode==='daily'?today():'',id:gid(),lv:o.lv||0,lesson:lesson?lesson.board:null});beginPlay();
}
function resumeGame(s){let g=null;try{g=TW.restore(s)}catch(e){}if(!g){store.del(saveKey(s.mode));drawHome();return}G=g;gameOpts={mode:g.mode,lv:g.lv};lesson=null;if(!G.id)G.id=gid();beginPlay()}
const sceneOf=()=>G&&(G.mode==='calm'||G.mode==='lesson')?'calm':'game';
const paceOf=()=>G.mode==='boards'?1+G.lv/4:G.mode==='endless'?1+G.k:G.mode==='hunt'?6:3;
function tipText(){
  if(noSensor&&PLAY.ctl==='tilt')return"No motion sensor here, so steer with a finger: drag anywhere to tilt the board.";
  if(lesson)return byTilt()||!lesson.finger?lesson.tip:lesson.finger;
  if(G.mode==='boards'&&G.lv%8===0&&COACH.NEW[G.lv>>3]&&boardStars()[G.lv]==null)return COACH.NEW[G.lv>>3];
  if(!PLAY.seenTut)return byTilt()?'Tilt the phone a little to roll the ball. Tap the round bubble if level feels off.':'Drag anywhere to tilt the board. Let go to level it.';return''}
function tip(){const t=tipText();$('tip').hidden=!t;$('tip').textContent=t}
function beginPlay(){
  clearTimeout(endT);endShown=false;paused=false;finger=null;keyX=keyY=0;DR.clearFx();lastBalls='';show('game');SND.scene(sceneOf());SND.restartTune();SND.pace(sceneOf()==='calm'?1:paceOf());
  if(PLAY.ctl==='tilt'){noSensor=false;TILT.start()}
  tip();sizeBoard();hud(true);wait=.9;levelDue=true;banner();
  saveT=0;keepAwake(true);lastT=0;acc=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
let levelDue=false;
function setLevel(){levelDue=false;if(PLAY.ctl==='tilt')TILT.level(PLAY.hold)}
function sizeBoard(){const a=$('area');DR.resize(a.clientWidth,a.clientHeight);if(G)DR.frame(G,performance.now()/1000)}
new ResizeObserver(()=>{if(view==='game')sizeBoard()}).observe($('area'));

/* ---------- steering: the phone's tilt, a finger, or the arrow keys ---------- */
const SENS={low:.68,normal:1,high:1.45},FINGER=95; // px of drag for the steepest tilt
let finger=null,keyX=0,keyY=0,kx=0,ky=0;const keys=new Set();
const playing=()=>view==='game'&&G&&!paused&&!G.over&&![...document.querySelectorAll('.modal')].some(m=>!m.hidden);
function steer(dt){
  const s=SENS[PLAY.sens]||1;let x=0,y=0;
  keyX=(keys.has('R')?1:0)-(keys.has('L')?1:0);keyY=(keys.has('D')?1:0)-(keys.has('U')?1:0);const z=Math.min(1,dt*9);kx+=(keyX*.15-kx)*z;ky+=(keyY*.15-ky)*z;
  if(noSensor&&PLAY.ctl==='tilt'&&TILT.live){noSensor=false;setLevel();tip()} // it woke up late
  if(byTilt()){const t=TILT.read(dt);if(t){[x,y]=t}else if(TILT.waited>2200&&!noSensor){noSensor=true;tip()}}
  else if(finger){const l=Math.hypot(finger.dx,finger.dy),m=Math.min(1,l/FINGER)*.27;if(l>2){x=finger.dx/l*m;y=finger.dy/l*m}finger.x+=(x-finger.x)*Math.min(1,dt*22);finger.y+=(y-finger.y)*Math.min(1,dt*22);x=finger.x;y=finger.y}
  TW.tilt(G,(x+kx)*s,(y+ky)*s);
}
$('game').addEventListener('pointerdown',e=>{SND.init();if(e.target.closest('button')||!playing()||finger||byTilt())return;finger={id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:0,dy:0,x:0,y:0}});
addEventListener('pointermove',e=>{if(!finger||finger.id!==e.pointerId)return;finger.dx=e.clientX-finger.x0;finger.dy=e.clientY-finger.y0;
  // past the steepest tilt the middle follows the finger, so turning back works at once
  const l=Math.hypot(finger.dx,finger.dy);if(l>FINGER*1.15){const k=1-FINGER*1.15/l;finger.x0+=finger.dx*k;finger.y0+=finger.dy*k;finger.dx-=finger.dx*k;finger.dy-=finger.dy*k}});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(finger&&finger.id===e.pointerId)finger=null});
const KEYS={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D'};
addEventListener('keydown',e=>{if(view!=='game')return;
  if(e.code==='Escape'||e.code==='KeyP'){if(!$('help').hidden)closeM('help');else if(paused&&!$('menu').hidden)resume();else pause();return}
  if(KEYS[e.code]&&playing()){keys.add(KEYS[e.code]);e.preventDefault()}});
addEventListener('keyup',e=>{if(KEYS[e.code])keys.delete(KEYS[e.code])});
$('bubble').addEventListener('click',()=>{if(!playing())return;SND.tap();buzz(12);if(byTilt()&&TILT.live){TILT.level('mine');toast('Level set')}else toast(byTilt()?'Waiting for the motion sensor':'Drag anywhere to tilt')});
let toastT=0;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,1100)}

function loop(t){
  raf=requestAnimationFrame(loop);if(!G)return;
  const dt=lastT?Math.min(.1,(t-lastT)/1000):0;lastT=t;
  if(!paused&&!G.over){
    if(wait>0){if(byTilt()&&!TILT.live&&TILT.waited<2200){/* the sensor needs a moment to wake up */}else wait-=dt;steer(dt);TW.tilt(G,0,0);if(wait<=0){wait=0;if(levelDue)setLevel();banner()}}
    else{steer(dt);acc+=dt;while(acc>=TW.STEP){TW.update(G,TW.STEP);acc-=TW.STEP;if(G.over)break}lids()}
    if(G.ev.length)events();if(!G)return;
    if((saveT+=dt)>8){saveT=0;saveGame()}
  }else if(G.ev.length)events();
  if(!G)return;
  const rolling=!paused&&wait<=0&&!G.over&&G.phase==='play',v=rolling?Math.hypot(G.vx,G.vy):0;SND.roll(v,rolling&&G.B.felt.some(f=>G.x>f[0]&&G.y>f[1]&&G.x<f[0]+f[2]&&G.y<f[1]+f[3]));
  // steering with a finger, the board itself leans on the screen
  const lean=!byTilt()&&!DRAW.make.calm&&!paused;$('board').style.transform=lean&&(G.tx||G.ty)?`perspective(900px) rotateY(${(G.tx*34).toFixed(2)}deg) rotateX(${(-G.ty*34).toFixed(2)}deg)`:'';
  DR.frame(G,t/1000);drawBubble();hud(false);
}
/* trapdoors near the ball make a small sound */
function lids(){const B=G.B;for(const h of B.holes){if(h.length<4)continue;const o=TW.lid(h,G.t)>.5;if(h.was!=null&&h.was!==o&&Math.hypot(h[0]-G.x,h[1]-G.y)<16)SND.lid(o);h.was=o}}
/* the round spirit level: shows the tilt, and a tap sets level */
function drawBubble(){
  const{c,d}=DRAW.fit($('bubble').firstElementChild,44,44),m=22*d,b=OPT.style==='bold',x=m-Math.max(-1,Math.min(1,G.tx/.26))*12*d,y=m-Math.max(-1,Math.min(1,G.ty/.26))*12*d; // a bubble floats to the high side
  c.fillStyle=b?'#fff':'#b98a3a';DRAW.disc(c,m,m,21.5*d);const g=c.createRadialGradient(m,m*.8,0,m,m,19*d);g.addColorStop(0,b?'#000':'#d9ef7a');g.addColorStop(1,b?'#000':'#8fb52c');c.fillStyle=g;DRAW.disc(c,m,m,18.5*d);
  c.fillStyle=b?'#ffd400':'rgba(255,255,240,.85)';DRAW.disc(c,x,y,6*d);c.strokeStyle=b?'#fff':'rgba(40,60,0,.7)';DRAW.ring(c,m,m,7.6*d,1.3*d)}
let lastHud='',lastBalls='';
function hud(force){
  if(!G)return;const m=G.mode,B=G.B,n=m==='boards'||m==='daily'||m==='calm'?Math.floor(G.clock*(m==='calm'?0:10)):m==='hunt'?Math.ceil(G.left):G.k;
  const bk=[G.balls,OPT.ball,m].join();if(m==='endless'&&bk!==lastBalls){lastBalls=bk;const w=Math.min(6,Math.max(3,G.balls)),{c,d}=DRAW.fit($('ballsC'),26*w,30);for(let i=0;i<w;i++){const x=(13+i*26)*d;if(i<G.balls)DRAW.ballPic(c,x,15*d,10*d,OPT.ball);else{c.strokeStyle=getComputedStyle(document.body).color;c.globalAlpha=.35;DRAW.ring(c,x,15*d,9*d,1.5*d);c.globalAlpha=1}}$('ballsC').style.width=26*w+'px';$('ballsC').setAttribute('aria-label',plural(G.balls,'ball')+' left')}
  const key=[n,G.falls,G.got,G.beads.length].join('|');if(!force&&key===lastHud)return;lastHud=key;
  $('ballsC').hidden=m!=='endless';$('gStars').hidden=m!=='boards';const h=hud.best=force||!hud.best||hud.best.m!==m?{m,r:best(m)}:hud.best,R=h.r;
  let a='',s='',st='';
  if(m==='lesson'){a=lesson.name;s=lesson.about}
  else if(m==='boards'){a=boardName(G.lv);s=secs(G.clock);if(force||hud.f!==G.falls){hud.f=G.falls;$('gStars').innerHTML=starRow(TW.starsFor(G.falls))}st=G.falls?`<b>${G.falls}</b> ${G.falls===1?'fall':'falls'}`:''}
  else if(m==='daily'){a=secs(G.clock+G.falls*TW.FALLPEN);s='Daily Board';st=G.falls?`<b>${G.falls}</b> ${G.falls===1?'fall':'falls'}`:''}
  else if(m==='endless'){a='Board '+(G.k+1);s=R?(R.score>=G.boards?'Best '+showBest(R):'New best'):'Three Balls'}
  else if(m==='hunt'){a=String(Math.ceil(G.left));s=R&&R.score>=G.score?'Best '+showBest(R):R?'New best':'seconds left';st=`<b>${G.got}</b> ${G.got===1?'bead':'beads'}`}
  else{a='Maze '+(G.k+1);s='Calm';st=`<b>${G.got}</b> ${G.got===1?'bead':'beads'}`}
  void B;$('gScore').textContent=a;$('gScore').classList.toggle('low',m==='hunt'&&G.left<=10);$('gSub').textContent=s;$('stat').innerHTML=st;
}
function banner(text,sub){
  if(text){$('banT').textContent=text;$('banS').textContent=sub||'';$('banner').hidden=false;clearTimeout(banner.t);banner.t=setTimeout(()=>$('banner').hidden=true,1100);return}
  clearTimeout(banner.t);const on=wait>0;$('banner').hidden=!on;if(on){$('banT').textContent='Ready';$('banS').textContent=byTilt()&&PLAY.hold==='mine'?'Hold the phone how you like':byTilt()?'Hold the phone flat':''}
}
function events(){
  const L=G.ev;G.ev=[];
  for(const e of L){
    DR.event(G,e);
    switch(e.t){
      case'hit':SND.hit(e.v);if(e.v>18)buzz(Math.min(28,Math.round(e.v/4)));break;
      case'bump':SND.bump();buzz(22);break;
      case'fall':SND.fall();buzz(130);break;
      case'button':SND.button();buzz(35);break;
      case'mark':SND.mark();buzz(15);break;
      case'bead':SND.bead(e.n);buzz(12);break;
      case'goal':SND.win();buzz([30,40,60]);if(G.mode!=='lesson'&&!PLAY.seenTut){PLAY.seenTut=true;savePLAY()}break;
      case'extra':SND.extra();banner('Extra ball',plural(G.boards,'board')+' done');break;
      case'next':if(G.mode==='endless')SND.pace(paceOf());tip();hud(true);saveGame();break;
      case'over':SND.over();finish();break;
      case'time':SND.over();buzz(90);finish();break;
      case'done':if(G.mode==='lesson')lessonDone();else finish();break;
    }
    if(!G)return;
  }
}

/* ---------- pause ---------- */
function stopInput(){finger=null;keys.clear();SND.roll(0);$('board').style.transform=''}
function pause(){if(!G||G.over||paused)return;paused=true;stopInput();BACKDROP.hold(false);saveGame();
  const m=G.mode;$('mSub').textContent=m==='lesson'?lesson.name:m==='boards'?boardName(G.lv):M_[m].name+(m==='endless'?' · board '+(G.k+1):m==='calm'?' · maze '+(G.k+1):'');
  chips($('mSnd'),[['on','On'],['fx','Effects only'],['off','Off']],SO.mute?'off':SO.music?'on':'fx',k=>{SO.mute=k==='off';SO.music=k==='on';SO.sfx=k!=='off';saveSO();SND.music()});
  chips($('mCtl'),[['tilt','Tilt the phone'],['finger','Use a finger']],PLAY.ctl,k=>{PLAY.ctl=k;noSensor=false;savePLAY();if(k==='tilt')TILT.start();else TILT.stop();tip()});
  chips($('mSens'),SENSN,PLAY.sens,k=>{PLAY.sens=k;savePLAY()});
  $('mRestart').hidden=m==='daily'&&!playedToday();
  $('mLeave').textContent=m==='calm'?'Finish this game':m==='lesson'?'Leave the lesson':'Save and leave';$('mLeave').classList.toggle('warn',m==='calm');
  openM('menu');keepAwake(false)}
function resume(){closeM('menu');closeM('help');paused=false;BACKDROP.hold(view==='game');lastT=0;keepAwake(true);if(G){wait=.9;levelDue=true;banner()}}
$('gPause').addEventListener('click',()=>{SND.tap();pause()});
$('mClose').addEventListener('click',resume);
$('mRules').addEventListener('click',()=>showRules(G?G.mode:'boards'));
$('mRestart').addEventListener('click',()=>{if(!G)return;const o=gameOpts,g=G;store.del(saveKey(g.mode));record(g,g.mode==='calm'?'done':'quit');closeM('menu');startGame(o)});
$('mLeave').addEventListener('click',()=>{closeM('menu');paused=false;if(G&&G.mode==='calm'){if(!G.boards&&!G.got){store.del(saveKey('calm'));leaveGame(true)}else{G.over=true;G.result='done';finish()}}else leaveGame()});
$('gHome').addEventListener('click',()=>{SND.tap();leaveGame()});
function leaveGame(drop){
  if(!G)return;const m=G.mode;if(!G.over&&!drop)saveGame();closeGame();
  if(m==='boards')openPlaces();else{show('home');drawHome();if(m==='lesson')openLearn()}
}
function closeGame(){clearTimeout(endT);stopInput();$('banner').hidden=true;$('toast').hidden=true;G=null;lesson=null;paused=false;cancelAnimationFrame(raf);keepAwake(false);TILT.stop()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='game'&&G&&!G.over)pause()});
addEventListener('pagehide',()=>{if(view==='game')saveGame()});

/* ---------- end of a game ---------- */
function finish(){
  if(endShown||!G)return;endShown=true;keepAwake(false);stopInput();
  const m=G.mode,g=G,won=g.result==='done',r=record(G,G.result||'over'),prev=best(m,r),was=m==='boards'?bestTime(g.lv,r):0,ws=m==='boards'?Math.max(0,...[...RES.values()].filter(x=>x!==r&&x.mode===m&&x.lv===g.lv&&x.result==='done').map(x=>x.stars)):0;
  store.del(saveKey(m));clearTimeout(endT);
  endT=setTimeout(()=>{
    if(G!==g)return;const cell=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
    $('endT').textContent=m==='boards'?(g.falls?'You made it!':'Not a single fall!'):m==='daily'?'You made it!':m==='calm'?'Well played':m==='hunt'?"Time's up":'Out of balls';
    $('endSub').textContent=m==='boards'?boardName(g.lv):M_[m].name+(m==='daily'?' · '+niceDay(g.day):'');
    $('endRes').innerHTML=m==='boards'?cell(secs(g.clock),'Time')+cell(g.falls,'Falls')+cell(secs(was&&was<g.clock?was:g.clock),'Best time'):m==='daily'?cell(secs(g.score),'Score')+cell(secs(g.clock),'Time')+cell(g.falls,'Falls'):m==='hunt'?cell(g.got,'Beads')+cell(g.falls,'Falls')+cell(prev?Math.max(prev.score,g.got):g.got,'Best'):cell(g.boards,m==='calm'?'Mazes':'Boards')+(m==='calm'?cell(g.got,'Beads'):cell(g.falls,'Falls'))+cell(fmt(g.clock),'Time');
    const isBest=r&&(m==='boards'?was&&r.secs<was:m==='daily'?r.counted&&prev&&better(m,r,prev):m!=='calm'&&r.score>0&&(!prev||better(m,r,prev)));
    $('endStars').hidden=m!=='boards';if(m==='boards'){$('endStars').innerHTML=starRow(r?r.stars:1).replace(/^<div[^>]*>|<\/div>$/g,'');if(r&&r.stars>ws)SND.good()}
    $('endBest').innerHTML=isBest?`<span class="newbest">${m==='boards'||m==='daily'?'Your best time yet!':m==='endless'?'Your most boards yet!':'Your most beads yet!'}</span>`:'';
    $('endNote').textContent=m==='daily'?(r&&r.counted?`Day streak: ${dailyStreak()}.`:'Just for fun: your first finish today is the one that counts.'):m==='boards'?(r&&r.stars<3?(r.stars===2?'No falls at all for three stars.':'Two falls or fewer for two stars.'):''):m==='endless'&&prev&&!isBest?`Your best is ${showBest(prev)}.`:'';
    const nx=m==='boards'?nextBoard(g.lv):-1;
    $('endGo').textContent=nx>=0?'Next board':'Play again';if(nx>=0)gameOpts={mode:'boards',lv:nx};
    $('endAlt').textContent=nx>=0?'Play this one again':'See your results';finish.again=nx>=0?g.lv:-1;finish.mode=m;
    $('endHome').textContent=m==='boards'?'All boards':'All modes';
    if(isBest)SND.good();
    $('endAlt').hidden=false;openM('endM');void won;
  },m==='boards'||m==='daily'?250:900);
}
function nextBoard(i){const ws=boardStars();for(let k=1;k<LEVELS.length;k++){const j=(i+k)%LEVELS.length;if(ws[j]==null&&isOpen(ws,j))return j}return i+1<LEVELS.length?i+1:-1}
function niceDay(d){const[y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString([],{month:'short',day:'numeric'})}
$('endGo').addEventListener('click',()=>{closeM('endM');if(finish.mode==='lesson'&&gameOpts.mode!=='lesson'){closeGame();openPlaces()}else startGame(gameOpts||{mode:'boards',lv:0})});
$('endAlt').addEventListener('click',()=>{closeM('endM');if(finish.mode==='boards'&&finish.again>=0){startGame({mode:'boards',lv:finish.again});return}const m=G?G.mode:'all';closeGame();openStats(m)});
$('endHome').addEventListener('click',()=>{closeM('endM');const m=finish.mode;closeGame();if(m==='boards')openPlaces();else{show('home');drawHome()}});

/* ---------- rules and lessons ---------- */
const ul=a=>`<ul class="rules">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
function showRules(m){
  const D=M_[m];$('hlTitle').textContent=D?D.name:'How it works';
  $('hlBody').innerHTML=ul(D?D.rules:M_.boards.rules)+`<div class="lbl">Steering</div>${ul(COACH.HOW)}`+(m==='calm'||m==='hunt'?'':`<div class="lbl">On the board</div>${ul(COACH.PARTS)}`);openM('help');
}
$('hlClose').addEventListener('click',()=>closeM('help'));
$('lnRules').addEventListener('click',()=>showRules(''));
function openLearn(first){
  const done=PLAY.lessons||{};
  $('lnList').innerHTML=COACH.LESSONS.map((l,i)=>`<button class="lesson${done[l.k]?' done':''}" data-k="${l.k}"><span class="n">${done[l.k]?'✓':i+1}</span><div>${l.name}<span>${esc(l.about)}</span></div></button>`).join('');
  openLearn.first=first===true;$('lnClose').textContent=first===true?'Skip and play':'Done';openM('learn');
}
$('hLearn').addEventListener('click',()=>{SND.tap();openLearn()});
$('lnList').addEventListener('click',e=>{const b=e.target.closest('.lesson');if(!b)return;closeM('learn');startGame({mode:'lesson',lesson:b.dataset.k})});
$('lnClose').addEventListener('click',()=>{closeM('learn');if(openLearn.first)openMode(openMode.then||'boards')});
function lessonDone(){
  if(endShown)return;endShown=true;PLAY.lessons=Object.assign({},PLAY.lessons,{[lesson.k]:1});PLAY.seenTut=true;savePLAY();stopInput();const g=G,l=lesson;
  clearTimeout(endT);endT=setTimeout(()=>{if(G!==g)return;
    const next=COACH.LESSONS[COACH.LESSONS.indexOf(l)+1];
    $('endT').textContent='Well done!';$('endSub').textContent=l.name;$('endStars').hidden=true;$('endRes').innerHTML='';$('endBest').innerHTML='';
    $('endNote').textContent=next?`Next: ${next.name.toLowerCase()}.`:"That's everything you need.";
    $('endGo').textContent=next?'Next lesson':'Go to the boards';$('endAlt').hidden=true;$('endHome').textContent='All modes';finish.mode='lesson';
    gameOpts=next?{mode:'lesson',lesson:next.k}:{mode:'boards',lv:0};openM('endM')},250);
}

/* ---------- style and sound ---------- */
function drawBg(){BACKDROP.picker($('bgSet'),{value:OPT.bg,move:OPT.bgmove,night:!isLight(),orig:{name:'Original',bg:'radial-gradient(120% 80% at 50% 20%,var(--bg1),var(--bg2))'},accent:'var(--acc)',
  onChange:(v,mv)=>{OPT.bg=v;OPT.bgmove=mv;saveOPT();applyStyle();drawBg();SND.tap()}})}
const onOff=[['on','On'],['off','Off']],SENSN=[['low','Gentle'],['normal','Normal'],['high','Quick']];
function openStyle(){
  $('styles').innerHTML=Object.entries(DRAW.STYLES).map(([k,s])=>`<button class="sty" data-k="${k}" aria-pressed="${OPT.style===k}"><canvas style="width:60px;height:90px"></canvas>${s.name}</button>`).join('');
  [...$('styles').children].forEach(b=>{const cv=b.querySelector('canvas'),k=b.dataset.k;DRAW.thumb(cv,LEVELS[2],0,k,60,90);cv.style.background=DRAW.STYLES[k].edge});
  $('balls').innerHTML=Object.entries(DRAW.BALLS).map(([k,n])=>`<button class="sty" data-k="${k}" aria-pressed="${OPT.ball===k}"><canvas style="width:44px;height:44px"></canvas>${n}</button>`).join('');
  [...$('balls').children].forEach(b=>{const{c,d}=DRAW.fit(b.querySelector('canvas'),44,44);DRAW.ballPic(c,22*d,22*d,20*d,b.dataset.k)});
  drawBg();
  chips($('lineSet'),onOff,OPT.line?'on':'off',k=>{OPT.line=k==='on';saveOPT();applyStyle()});
  chips($('ctlSet'),[['tilt','Tilt the phone'],['finger','Use a finger']],PLAY.ctl,k=>{PLAY.ctl=k;noSensor=false;savePLAY()});
  chips($('swSet'),SENSN,PLAY.sens,k=>{PLAY.sens=k;savePLAY()});
  chips($('holdSet'),[['mine','How I hold it'],['flat','Lying flat']],PLAY.hold,k=>{PLAY.hold=k;savePLAY()});
  chips($('vibSet'),onOff,PLAY.vib?'on':'off',k=>{PLAY.vib=k==='on';savePLAY();if(PLAY.vib)buzz(30)});
  chips($('sfxSet'),onOff,SO.sfx&&!SO.mute?'on':'off',k=>{SO.sfx=k==='on';if(SO.sfx)SO.mute=false;saveSO();SND.good()});
  chips($('musSet'),onOff,SO.music&&!SO.mute?'on':'off',k=>{SO.music=k==='on';if(SO.music)SO.mute=false;saveSO();SND.init();SND.music()});
  $('musVol').value=SO.vol;openM('style');
}
for(const[id,key]of[['styles','style'],['balls','ball']])$(id).addEventListener('click',e=>{const b=e.target.closest('.sty');if(!b)return;SND.tap();OPT[key]=b.dataset.k;saveOPT();applyStyle();drawBg();[...$(id).children].forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('musVol').addEventListener('input',e=>{SO.vol=+e.target.value;saveSO();SND.music()});
$('hStyle').addEventListener('click',()=>{SND.tap();openStyle()});
$('styDone').addEventListener('click',()=>closeM('style'));

/* ---------- results ---------- */
const RESULTS=['over','done','quit'];
const nz=x=>Math.max(0,Math.round(Number(x)||0)),n1=x=>Math.max(0,Math.round((Number(x)||0)*10)/10);
function clean(r){
  if(!r||typeof r!=='object')return null;const id=String(r.id||'');
  if(!/^[\w.-]{4,60}$/.test(id)||!ORDER.includes(r.mode)||!RESULTS.includes(r.result))return null;
  const lv=r.mode==='boards'?Number(r.lv):-1;if(r.mode==='boards'&&!(Number.isInteger(lv)&&lv>=0&&lv<LEVELS.length))return null;
  return{id,mode:r.mode,score:n1(r.score),secs:n1(r.secs),falls:nz(r.falls),beads:nz(r.beads),boards:nz(r.boards),result:r.result,at:nz(r.at),day:/^\d{4}-\d\d-\d\d$/.test(r.day||'')?r.day:'',counted:!!r.counted,lv,stars:Math.min(3,nz(r.stars)),synced:!!r.synced};
}
(store.get(RKEY,[])||[]).forEach(r=>{const c=clean(r);if(c)RES.set(c.id,c)});
function saveRes(){store.set(RKEY,[...RES.values()])}
function record(g,result){
  if(!g||g.mode==='lesson'||g.recorded)return null;
  if(result==='quit'&&g.clock<5)return null; // a game left straight away doesn't count
  g.recorded=true;const won=result==='done';
  const r=clean({id:g.id||gid(),mode:g.mode,score:g.mode==='boards'||g.mode==='daily'&&!won?0:g.score,secs:g.clock,falls:g.falls,beads:g.got,boards:g.boards,result,at:Date.now(),day:g.mode==='daily'?g.day:'',counted:false,lv:g.mode==='boards'?g.lv:-1,stars:g.mode==='boards'&&won?TW.starsFor(g.falls):0});
  if(!r)return null;
  if(r.mode==='daily'&&won)r.counted=![...RES.values()].some(x=>x.mode==='daily'&&x.day===r.day&&x.counted);
  RES.set(r.id,r);saveRes();queueUp(r);return r;
}
const sorted=f=>[...RES.values()].filter(r=>f==='all'||r.mode===f).sort((a,b)=>a.at-b.at);
function dailyDays(){return new Set(sorted('daily').filter(r=>r.counted).map(r=>r.day))}
function dailyStreak(bestRun){
  const days=[...dailyDays()].sort();if(bestRun){let top=0,cur=0,prev=null;for(const d of days){cur=prev&&dayDiff(prev,d)===1?cur+1:1;top=Math.max(top,cur);prev=d}return top}
  const set=new Set(days);let d=today(),n=0;if(!set.has(d))d=shiftDay(d,-1);while(set.has(d)){n++;d=shiftDay(d,-1)}return n;
}
const when=ms=>new Date(ms).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const tile=(v,l,s='')=>`<div class="tile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
const sum=(L,k)=>L.reduce((a,r)=>a+r[k],0),any=f=>L=>L.some(f);
const woodDone=(p,s)=>{const w=boardStars();return Array.from({length:8},(_,k)=>w[p*8+k]||0).every(x=>x>=s)};
const TROPHIES=[
  ['first','Rolling','Finish a board',any(r=>r.mode==='boards'&&r.result==='done')],
  ['clean','Steady hands','Three stars on any board',any(r=>r.stars===3)],
  ['quick','Quick roll','Finish a board in under 8 seconds',any(r=>r.mode==='boards'&&r.result==='done'&&r.secs<8)],
  ['never','Never give up','Finish a board after 10 falls',any(r=>r.mode==='boards'&&r.result==='done'&&r.falls>=10)],
  ['maple','Maple master','Three stars on every Maple board',()=>woodDone(0,3)],
  ['gates','Gatekeeper','Finish every Oak board',()=>woodDone(2,1)],
  ['ebony','Ebony','Finish every Ebony board',()=>woodDone(4,1)],
  ['b20','Halfway there','Finish 20 boards',()=>Object.keys(boardStars()).length>=20],
  ['b40','All forty','Finish every board',()=>Object.keys(boardStars()).length>=40],
  ['s100','Hundred stars','Earn 100 stars',()=>total(boardStars())>=100],
  ['e5','Extra ball','Finish 5 boards in Three Balls',any(r=>r.mode==='endless'&&r.boards>=5)],
  ['e12','Long run','Finish 12 boards in Three Balls',any(r=>r.mode==='endless'&&r.boards>=12)],
  ['h12','Bead collector','12 beads in a Bead Hunt',any(r=>r.mode==='hunt'&&r.beads>=12)],
  ['h25','Magpie','25 beads in a Bead Hunt',any(r=>r.mode==='hunt'&&r.beads>=25)],
  ['d0','Clean day','Finish a Daily Board without a fall',any(r=>r.mode==='daily'&&r.counted&&r.falls===0)],
  ['week','Seven days','Play the Daily Board 7 days running',()=>dailyStreak(true)>=7],
  ['c10','Easy does it','Finish 10 mazes in one Calm game',any(r=>r.mode==='calm'&&r.boards>=10)],
  ['f100','Holey wood','Fall 100 times in all',L=>sum(L,'falls')>=100]
];
let filt='all',showN=25;
$('tabs').innerHTML=[['all','All'],...ORDER.map(k=>[k,M_[k].short])].map(([k,n])=>`<button data-f="${k}">${n}</button>`).join('');
const RTXT={over:'Ended',done:'Finished',quit:'Left'};
function renderStats(){
  if(view!=='stats')return;
  [...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.f===filt));
  const list=sorted(filt);let h='';
  if(!list.length){$('statsBody').innerHTML=`<div class="ccard"><p class="emptyc">No ${filt==='all'?'':M_[filt].name+' '}games yet. Finish a game and your results show up here.</p></div>`+(filt==='all'?trophyCard():'');return}
  const b=best(filt),ws=boardStars(),T=tile(num(sum(list,'falls')),'Falls');
  if(filt==='daily')h+=`<div class="tiles">${tile(dailyDays().size,'Days played')}${tile(dailyStreak(),'Streak','best '+dailyStreak(true))}${tile(b?secs(b.score):'–','Best')}</div>`;
  else if(filt==='boards')h+=`<div class="tiles">${tile(Object.keys(ws).length,'Boards','of '+LEVELS.length)}${tile(total(ws),'Stars','of '+LEVELS.length*3)}${T}</div>`;
  else if(filt==='all')h+=`<div class="tiles">${tile(num(list.length),'Games')}${tile(num(sum(list,'boards')),'Boards')}${T}</div>`;
  else if(filt==='calm')h+=`<div class="tiles">${tile(num(list.length),'Games')}${tile(num(sum(list,'boards')),'Mazes')}${tile(num(sum(list,'beads')),'Beads')}</div>`;
  else h+=`<div class="tiles">${tile(list.length,'Games')}${tile(b?num(b.score):'–',filt==='endless'?'Most boards':'Most beads')}${tile((sum(list,'score')/list.length).toFixed(1),'Average')}</div>`;
  if(filt==='all'){
    h+=trophyCard();
    h+=`<div class="ccard"><h3>By mode</h3><table class="btab"><thead><tr><th>Mode</th><th>Games</th><th>Best</th><th>Falls</th></tr></thead><tbody>`+ORDER.map(k=>{const L=sorted(k),x=best(k);return`<tr><td>${M_[k].short}</td><td>${L.length}</td><td>${k==='boards'?Object.keys(ws).length+' of '+LEVELS.length:!x||k==='calm'?'–':k==='daily'?secs(x.score):num(x.score)}</td><td>${num(sum(L,'falls'))}</td></tr>`}).join('')+`</tbody></table></div>`;
  }else if(filt==='boards'){
    const L=Object.keys(ws).map(Number).sort((x,y)=>x-y);if(L.length)h+=`<div class="ccard"><h3>Best times</h3><table class="btab"><thead><tr><th>Board</th><th>Time</th><th>Stars</th></tr></thead><tbody>`+L.map(i=>`<tr><td>${boardName(i)}</td><td>${secs(bestTime(i))}</td><td>${ws[i]}</td></tr>`).join('')+`</tbody></table></div>`;
  }else if(filt!=='calm'){const hs=list.filter(r=>counts(filt,r)).sort((x,y)=>better(filt,x,y)?-1:1).slice(0,10),last=list[list.length-1],D=filt==='daily';
    if(hs.length)h+=`<div class="ccard"><h3>${D?'Best times':filt==='endless'?'Longest games':'Best hunts'}</h3><table class="btab"><thead><tr><th>#</th><th>${D?'Time':filt==='endless'?'Boards':'Beads'}</th><th>Falls</th><th>Day</th></tr></thead><tbody>`+
      hs.map((r,i)=>`<tr class="${r===last?'me':''}"><td>${i+1}</td><td>${D?secs(r.score):num(r.score)}</td><td>${num(r.falls)}</td><td>${niceDay(r.day||today(new Date(r.at)))}</td></tr>`).join('')+`</tbody></table></div>`}
  const rows=list.slice().reverse();
  h+=`<div class="ccard"><h3>Recent games</h3><ul class="hist">`+rows.slice(0,showN).map(r=>{
    const more=[r.mode==='calm'?plural(r.boards,'maze'):r.falls?plural(r.falls,'fall'):r.result==='quit'?'':'no falls',r.mode==='boards'?secs(r.secs):r.mode==='calm'?plural(r.beads,'bead'):''].filter(Boolean);
    return`<li class="${r.result==='quit'?'q':''}"><div><b>${r.mode==='boards'?boardName(r.lv):M_[r.mode].name}${r.counted?`<span class="tag">${niceDay(r.day)}</span>`:''}</b><span>${[when(r.at),more.join(', ')].filter(Boolean).join(' · ')}</span></div><div class="rt">${r.mode==='boards'?(r.result==='done'?starRow(r.stars):''):`<b>${r.mode==='calm'||r.mode==='daily'&&r.result!=='done'?'':showBest(r)}</b>`}<span>${RTXT[r.result]}</span></div></li>`}).join('')+`</ul>${rows.length>showN?`<button class="more" id="moreBtn">Show more (${rows.length-showN} left)</button>`:''}</div>`;
  $('statsBody').innerHTML=h;
}
function trophyCard(){const all=sorted('all'),on=TROPHIES.map(t=>!!t[3](all));
  return`<div class="ccard"><h3>Trophies · ${on.filter(Boolean).length} of ${TROPHIES.length}</h3><div class="troph">`+TROPHIES.map(([,n,d],i)=>`<div class="tro${on[i]?'':' off'}"><svg style="color:${on[i]?'var(--acc)':'#999'}"><use href="#iTrophy"/></svg><b>${n}</b><span>${d}</span></div>`).join('')+`</div></div>`}
$('statsBody').addEventListener('click',e=>{if(e.target.closest('#moreBtn')){showN+=25;renderStats()}});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){filt=b.dataset.f;showN=25;renderStats();b.scrollIntoView({inline:'nearest',block:'nearest'})}});
function openStats(f){if(f&&(f==='all'||ORDER.includes(f)))filt=f;show('stats');$('stats').scrollTop=0;renderStats()}
$('hStats').addEventListener('click',()=>{SND.tap();openStats('all')});
$('closeStats').addEventListener('click',()=>{$('csvBox').innerHTML='';show('home');drawHome()});
const CSVH='date,mode,score,seconds,falls,beads,boards,result,day,counted,board number,stars';
$('copyBtn').addEventListener('click',()=>{
  const csv=CSVH+'\n'+sorted('all').map(r=>{const d=new Date(r.at),p=x=>String(x).padStart(2,'0');
    return[`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`,M_[r.mode].name,r.score,r.secs,r.falls,r.beads,r.boards,RTXT[r.result],r.day,r.counted?'yes':'no',r.lv<0?'':r.lv+1,r.stars].join(',')}).join('\n');
  const b=$('copyBtn'),fallback=()=>{$('csvBox').innerHTML='<textarea class="csv" readonly></textarea>';const t=$('csvBox').firstChild;t.value=csv;t.focus();t.select();b.textContent='Select all and copy'};
  try{navigator.clipboard.writeText(csv).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy CSV',2000)},fallback)}catch(e){fallback()}
});
$('impBtn').addEventListener('click',()=>{
  $('csvBox').innerHTML='<div class="imp"><p>Paste results copied with Copy CSV from another copy of this app. Games already here are skipped.</p><textarea class="csv" id="impTxt" placeholder="'+CSVH+'"></textarea><button class="lnk" id="impGo">Import these results</button><p id="impMsg"></p></div>';
  $('impGo').addEventListener('click',()=>{const n=importCsv($('impTxt').value);$('impMsg').textContent=n?`Imported ${plural(n,'game')}.`:'Nothing new to import. Check that you pasted the copied results.'});
});
function importCsv(txt){
  const key=r=>[Math.floor(r.at/60000),r.mode,r.score,r.secs,r.lv].join('|'),have=new Set([...RES.values()].map(key));let n=0;
  const rev=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[v,k])),M2=Object.fromEntries(ORDER.map(k=>[M_[k].name,k])),R2=rev(RTXT);
  for(const line of String(txt).split(/\r?\n/)){
    const f=line.split(',').map(x=>x.trim());if(f.length<12)continue;
    const m=f[0].match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/);if(!m)continue;
    const at=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime();
    const r=clean({id:'imp-'+at.toString(36)+'-'+(M2[f[1]]||'x')+'-'+nz(f[2])+'-'+nz(f[3]*10),mode:M2[f[1]],score:f[2],secs:f[3],falls:f[4],beads:f[5],boards:f[6],result:R2[f[7]],at,day:f[8],counted:f[9]==='yes',lv:f[10]?+f[10]-1:-1,stars:f[11]});
    if(!r||have.has(key(r))||RES.has(r.id))continue;
    if(r.mode==='daily'&&r.counted&&[...RES.values()].some(x=>x.mode==='daily'&&x.day===r.day&&x.counted))r.counted=false;
    have.add(key(r));RES.set(r.id,r);queueUp(r);n++;
  }
  saveRes();renderStats();return n;
}
let resetArm=null;
$('resetBtn').addEventListener('click',async()=>{
  const b=$('resetBtn');if(!RES.size)return;
  if(!resetArm){b.textContent='Clear all?';resetArm=setTimeout(()=>{resetArm=null;b.textContent='Clear'},4000);return}
  clearTimeout(resetArm);resetArm=null;b.textContent='Clear';
  const ids=[...RES.keys()];ids.forEach(id=>deleting.add(id));RES.clear();up.length=0;saveRes();renderStats();
  if(col)for(const id of ids){try{await col.doc(id).delete()}catch(e){}}
});
/* sync to the Claude account when this runs as a Claude artifact */
let col=null,upBusy=false;const up=[];
const SYNC={local:'Results are saved on this device.',loading:'Loading your saved results…',slow:"Can't reach your saved results yet. Showing this device's copy.",synced:'Results sync to your Claude account, so they follow you across devices.',error:'Syncing stopped. Results are still saved on this device.',full:'Your results storage is full. New results are saved on this device only.'};
const setSync=k=>{$('sync').textContent=SYNC[k]};
function queueUp(r){if(col&&!up.includes(r)){up.push(r);pump()}}
async function pump(){if(upBusy)return;upBusy=true;while(up.length){const r=up.shift();if(!RES.has(r.id))continue;const{synced,...body}=r;void synced;for(let k=0;k<2;k++){try{await col.doc(r.id).set(body);const c=RES.get(r.id);if(c){c.synced=true;saveRes()}break}catch(e){if(e&&e.code==='unavailable'&&!k){await new Promise(z=>setTimeout(z,800+Math.random()*1200));continue}setSync(e&&e.code==='quota_exceeded'?'full':'error');up.length=0;break}}}upBusy=false}
(async()=>{try{
  if(!window.claude||!window.claude.use)return;
  const db=await window.claude.use('db'),user=await window.claude.use('user');if(!db||!user)return;
  const uid=await user.id();if(!uid)return;col=db.collection('data/users/'+uid);/* private to each player */setSync('loading');
  const tm2=setTimeout(()=>setSync('slow'),10000);
  col.onSnapshot(snap=>{const ids=new Set();for(const d of snap.docs){if(deleting.has(d.id))continue;const c=clean({...d.data(),id:d.id});if(!c)continue;c.synced=true;ids.add(c.id);RES.set(c.id,c)}
    if(!snap.metadata.fromCache){clearTimeout(tm2);setSync('synced');for(const r of [...RES.values()]){if(ids.has(r.id))continue;if(r.synced&&!snap.metadata.hasPendingWrites)RES.delete(r.id);else if(!r.synced)queueUp(r)}}
    saveRes();renderStats();if(view==='home')drawHome()},()=>{clearTimeout(tm2);setSync('error')});
}catch(e){setSync('local')}})();

/* ---------- start ---------- */
TS=textScale();document.documentElement.style.setProperty('--ts',TS);
applyStyle();show('home');drawHome();
if(document.fonts&&document.fonts.load)document.fonts.load('700 20px Outfit').then(measureText).catch(()=>{});
/* open a mode straight from a link such as index.html#daily (the Android app's shortcuts use this) */
function openHash(){const dl=location.hash.slice(1);if(!ORDER.includes(dl))return;document.querySelectorAll('.modal').forEach(m=>m.hidden=true);if(view==='game')leaveGame();document.querySelectorAll('.modal').forEach(m=>m.hidden=true);if(dl==='boards'){openPlaces();return}if(view!=='home'){show('home');drawHome()}openSetup(dl)}
openHash();addEventListener('hashchange',openHash);
/* Android back button: close whatever is open, then step back towards the home screen. Returns false at home. */
window.__back=()=>{
  const open=[...document.querySelectorAll('.modal')].filter(m=>!m.hidden);
  if(open.length){const m=open.find(x=>x.id==='help')||open[open.length-1];if(m.id==='menu'){resume();return true}if(m.id==='endM'){$('endHome').click();return true}m.hidden=true;return true}
  if(view==='game'){if(G&&G.over)return true;pause();return true}
  if(view!=='home'){$('csvBox').innerHTML='';show('home');drawHome();return true}
  return false;
};
window.__pause=()=>{if(view==='game')pause()};
window.__tilt={get G(){return G},set wait(v){wait=v},get wait(){return wait},get byTilt(){return byTilt()},RES,record,startGame,pause,resume,events,DR,get paused(){return paused}}; // for the tests
