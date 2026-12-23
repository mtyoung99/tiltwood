/* Plays the app in a phone-sized headless browser: tilts a pretend phone, steers with a real touch, goes through every mode, pause,
   lessons, saved games, results, Copy CSV and Import, every look, and takes screenshots. Serve the folder on :8850 first.
   node test/ui.js [width] [height] [text size %]   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const fs=require('fs');
const W=+(process.argv[2]||360),H=+(process.argv[3]||740),TS=+(process.argv[4]||100),OUT=process.env.OUT||'/tmp/shots',URL='http://localhost:8850/index.html';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  await ctx.grantPermissions(['clipboard-read','clipboard-write','accelerometer','gyroscope','magnetometer'],{origin:'http://localhost:8850'});
  const pg=await ctx.newPage(),errs=[];pg.setDefaultTimeout(5000);let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}};
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errs.push(m.text())});
  if(TS!==100)await pg.addInitScript(ts=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=`html{-webkit-text-size-adjust:${ts}%;text-size-adjust:${ts}%}`;document.head.appendChild(s)})},TS);
  const cdp=await ctx.newCDPSession(pg);
  /* a phone held at an angle (degrees up from flat) and leaned right by x and towards you by y (sines) */
  const pose=(x,y,held=40)=>{const t=held*Math.PI/180,c=Math.sqrt(1-x*x-y*y),sy=y*Math.cos(t)+c*Math.sin(t),sz=y*Math.sin(t)-c*Math.cos(t);return{alpha:0,beta:Math.asin(sy)*180/Math.PI,gamma:Math.atan2(x,-sz)*180/Math.PI}};
  const hold=(x,y,held)=>cdp.send('DeviceOrientation.setDeviceOrientationOverride',pose(x,y,held));
  await pg.goto(URL);await pg.waitForTimeout(700);
  const tag=`${W}x${H}-${TS}`,shot=n=>pg.screenshot({path:`${OUT}/${tag}-${n}.png`}),wait=ms=>pg.waitForTimeout(ms);
  const tap=async sel=>{const el=await pg.$(sel);if(!el)throw Error('no '+sel);await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();if(!r)throw Error('hidden '+sel);await pg.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(120)};
  const fits=async where=>{const bad=await pg.evaluate(()=>{const bad=[];
    document.querySelectorAll('section:not([hidden]) *, .modal:not([hidden]) *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('.tabs,.ccard,textarea,svg,#board'))return;if(r.right>innerWidth+1||r.left<-1)bad.push('offscreen: '+(e.id||e.className||e.tagName)+' '+Math.round(r.left)+'..'+Math.round(r.right))});
    document.querySelectorAll('.mcard b,.mcard .best,.hud b,.stat,.chipset button,.big,.tile b,.res3 b,.pcap b').forEach(e=>{if(e.offsetParent&&e.scrollWidth>e.clientWidth+2)bad.push('clipped: '+e.textContent.slice(0,30)+' '+e.scrollWidth+'/'+e.clientWidth)});
    return[...new Set(bad)].slice(0,8)});ok(!bad.length,where+' layout: '+bad.join(' | '))};
  const st=()=>pg.evaluate(()=>{const G=__tilt.G;return G&&{x:G.x,y:G.y,vx:G.vx,vy:G.vy,tx:G.tx,ty:G.ty,phase:G.phase,falls:G.falls,over:G.over,k:G.k,clock:G.clock,balls:G.balls,got:G.got,left:G.left}});
  /* the robot plays s seconds of game time in one go */
  const play=(s,o={})=>pg.evaluate(([s,o])=>{const G=__tilt.G;let k=null,go;__tilt.wait=0;for(let i=0;i<s*60&&!G.over;i++){if(k!==G.B){k=G.B;go=G.B.goal?TW.driver(TW.route(G.B),o):null}if(go&&!o.fall)go(G,1/60);if(o.fall&&G.phase==='play'){G.B.holes=[[G.x,G.y,2.1]]}for(let j=0;j<4&&!G.over;j++)TW.update(G,TW.STEP);G.ev=G.ev.filter(e=>/over|done|time/.test(e.t))}return{over:G.over,k:G.k}},[s,o]);
  const look=s=>pg.evaluate(s=>{OPT.style=s;saveOPT();applyStyle();drawHome()},s);

  await shot('home');await fits('home');
  await tap('.mcard[data-m=boards]');ok(await pg.isVisible('#learn'),'lessons offered first');await shot('learn');await fits('learn');
  // ---- tilting: a phone held at 40 degrees counts as level ----
  await hold(0,0);await tap('.lesson[data-k=roll]');await wait(2300);let a=await st();ok(await pg.evaluate(()=>__tilt.byTilt&&TILT.live),'motion sensor found');ok(a.phase==='play'&&Math.abs(a.tx)<.01&&Math.abs(a.ty)<.01&&a.vx===0,'held at 40 degrees is level '+a.tx.toFixed(3)+' '+a.ty.toFixed(3));await shot('lesson');await fits('lesson');
  await hold(.12,0);await wait(500);let c=await st();ok(c.x>a.x+1&&Math.abs(c.tx-.12)<.012&&Math.abs(c.ty)<.012,'leaning right rolls it right '+c.tx.toFixed(3)+' '+c.ty.toFixed(3));
  await hold(0,.12);await wait(400);c=await st();ok(Math.abs(c.ty-.12)<.012&&Math.abs(c.tx)<.012,'leaning towards you '+c.tx.toFixed(3)+' '+c.ty.toFixed(3));
  await tap('#bubble');await wait(250);c=await st();ok(Math.abs(c.ty)<.012,'tapping the bubble sets level '+c.ty.toFixed(3));
  // the robot finishes the lessons through the sensor alone
  await hold(0,0);await tap('#gPause');await tap('#mClose');await wait(1500);
  await pg.evaluate(pose=>{const P=eval('('+pose+')');let B=null,go;const step=()=>{const G=__tilt.G;requestAnimationFrame(step);if(!window.robotOn||!G||G.over||__tilt.paused)return;if(B!==G.B){B=G.B;go=TW.driver(TW.route(B),{pace:.7})}const t=[G.tx,G.ty];if(__tilt.wait>0){window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',P(0,0)));return}go(G,1/60);const d=[G.tx,G.ty];[G.tx,G.ty]=t;window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',P(...d)))};step()},pose.toString());
  await cdp.send('DeviceOrientation.clearDeviceOrientationOverride').catch(()=>{});await pg.evaluate(()=>{window.robotOn=true});
  for(const k of['roll','holes','gate']){await pg.waitForSelector('#endM:not([hidden])',{timeout:40000}).catch(()=>{});ok(await pg.isVisible('#endM')&&/Well done/.test(await pg.textContent('#endT')),'lesson '+k+' done by tilting');if(k==='gate')await shot('lesson-end');await tap('#endGo');if(k==='holes'){await wait(1600);await shot('lesson-gate')}}
  await pg.evaluate(()=>{window.robotOn=false});
  ok(await pg.isVisible('#places'),'lessons lead to the boards');await wait(200);await shot('boards');await fits('boards');
  ok(await pg.evaluate(()=>document.querySelectorAll('.walls button:not(:disabled)').length)===3,'three boards open at first');
  // ---- a board with a finger ----
  await tap('.walls button[data-i="0"]');await shot('setup');await fits('setup');await tap('#suCtl [data-k=finger]');await tap('#suStart');await wait(2000);await fits('game');
  const k=await pg.evaluate(()=>__tilt.DR.geom().k);console.log(tag,'ball',(k*3.5).toFixed(1)+'px, square',(k*10).toFixed(1)+'px');ok(k*3.5>=11,'ball big enough');
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  a=await st();await touch('touchStart',W/2,H*.7);await touch('touchMove',W/2-40,H*.7);await wait(350);c=await st();ok(c.tx<-.08&&c.x<a.x-.5,'dragging left rolls it left '+c.tx.toFixed(2));await shot('drag');await touch('touchEnd');await wait(300);c=await st();ok(c.tx===0,'letting go levels the board');
  const fps=await pg.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now(),f=t=>{n++;t-t0<1200?requestAnimationFrame(f):r(n/((t-t0)/1000))};requestAnimationFrame(f)}));console.log('  frames a second',fps.toFixed());
  await play(1.5);await tap('#gPause');ok(await pg.evaluate(()=>__tilt.paused),'paused');await shot('pause');await fits('pause');await tap('#mClose');await wait(300);await pg.evaluate(()=>window.__back());ok(await pg.isVisible('#menu'),'phone back button pauses');a=await st();await tap('#mLeave');ok(await pg.isVisible('#places')&&await pg.isVisible('.walls .sv'),'back to the boards, this one marked');
  await tap('.walls button[data-i="0"]');ok(/so far/.test(await pg.textContent('#suResume')),'carry on offered');await tap('#suResume');await wait(200);c=await st();ok(Math.abs(c.clock-a.clock)<.3&&Math.hypot(c.x-a.x,c.y-a.y)<1,'carried on where it was');
  await play(60);await wait(700);ok(/fall/.test(await pg.textContent('#endT')),'board end');await shot('board-end');await fits('board end');await tap('#endGo');await wait(300);ok(/Maple 2/.test(await pg.textContent('#gScore')),'next board');await tap('#gHome');await tap('#plBack');
  // ---- later boards, for a look ----
  for(const[lv,s,nm]of[[10,'workshop','cherry'],[22,'evening','oak'],[29,'workshop','walnut'],[37,'bold','ebony']]){await look(s);await pg.evaluate(lv=>__tilt.startGame({mode:'boards',lv}),lv);await play(3);await wait(300);await shot(nm+'-'+s);await fits(nm);await tap('#gHome');await tap('#plBack')}
  await pg.evaluate(()=>localStorage.removeItem('tilt-save-boards'));await look('workshop');
  // ---- the other modes ----
  await tap('.mcard[data-m=daily]');await fits('daily setup');await tap('#suStart');await wait(300);await play(4);await wait(200);await shot('daily');await fits('daily');await tap('#gHome');await tap('.mcard[data-m=daily]');ok(!await pg.isVisible('#suStart'),"today's board can only be carried on");await tap('#suResume');await play(120);await wait(700);ok(/streak: 1/.test(await pg.textContent('#endNote')),'daily streak');await shot('daily-end');await fits('daily end');await tap('#endHome');
  await tap('.mcard[data-m=endless]');await tap('#suStart');await wait(300);await play(26);await wait(300);await shot('endless');await fits('endless');a=await st();ok(a.k>=2,'new boards come '+a.k);await play(60,{fall:true});await wait(1400);ok(/Out of balls/.test(await pg.textContent('#endT')),'three balls ends');await shot('endless-end');await fits('endless end');await tap('#endHome');
  await tap('.mcard[data-m=hunt]');await tap('#suStart');await wait(300);await play(1);await wait(300);await shot('hunt');await fits('hunt');await pg.evaluate(()=>{const G=__tilt.G;for(let i=0;i<4;i++){[G.x,G.y]=G.beads[0];G.vx=G.vy=0;G.phase='play';TW.update(G,TW.STEP)}});ok((await st()).got>=4,'beads count');await play(70);await wait(1400);ok(/Time/.test(await pg.textContent('#endT')),'hunt ends');await tap('#endHome');
  await tap('.mcard[data-m=calm]');await tap('#suStart');await wait(300);await play(14);await wait(300);await shot('calm');await fits('calm');await tap('#gPause');await tap('#mLeave');await wait(1400);ok(/Well played/.test(await pg.textContent('#endT')),'calm ends when you like');await tap('#endHome');
  // ---- no sensor: falls back to a finger; and the Android app's own sensor ----
  await pg.evaluate(()=>{PLAY.ctl='tilt';savePLAY()});await ctx.clearPermissions();await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:8850'});await pg.reload();await wait(400);await pg.evaluate(()=>__tilt.startGame({mode:'boards',lv:1}));await wait(3000);ok(!await pg.evaluate(()=>__tilt.byTilt)&&/finger/.test(await pg.textContent('#tip')),'without a sensor it says to use a finger');await fits('no sensor');await tap('#gHome');
  await pg.addInitScript(()=>{window.pushV=[0,0,9.81];window.sens=null;window.TiltwoodApp={tilt:()=>window.pushV.join(','),sensors:v=>{window.sens=v},vibrate(){},keepAwake(){}}});await pg.reload();await wait(400);await pg.evaluate(()=>__tilt.startGame({mode:'boards',lv:1}));await wait(2200);
  await pg.evaluate(()=>{window.pushV=[-1.2,0,9.7]});await wait(250);c=await st();ok(Math.abs(c.tx-.12)<.015&&Math.abs(c.ty)<.01,'Android sensor, right side down: '+c.tx.toFixed(3));await pg.evaluate(()=>{window.pushV=[0,1.2,9.7]});await wait(250);c=await st();ok(Math.abs(c.ty-.12)<.015,'Android sensor, near side down: '+c.ty.toFixed(3));ok(await pg.evaluate(()=>window.sens)===true,'sensor switched on');await tap('#gHome');ok(await pg.evaluate(()=>window.sens)===false,'and off again');await tap('#plBack');
  // ---- rules, results, CSV, import, style ----
  await tap('#hLearn');await tap('#lnRules');await shot('rules');await fits('rules');await tap('#hlClose');await tap('#lnClose');
  await tap('#hStats');await shot('results');await fits('results');for(const f of['boards','daily','endless','hunt','calm']){await tap(`.tabs button[data-f=${f}]`);await fits('results '+f)}await tap('.tabs button[data-f=boards]');await shot('results-boards');
  const n0=await pg.evaluate(()=>__tilt.RES.size);await tap('#copyBtn');await wait(200);const csv=await pg.evaluate(()=>navigator.clipboard.readText());ok(csv.trim().split('\n').length===n0+1&&n0>=5,'CSV has every game: '+n0);
  const all=()=>pg.evaluate(()=>[...__tilt.RES.values()].map(r=>[r.mode,r.score,r.secs,r.falls,r.beads,r.boards,r.lv,r.stars,r.counted,r.result].join()).sort().join(';')),before=await all();
  await pg.evaluate(()=>{__tilt.RES.clear();localStorage.setItem('tilt-results-v1','[]')});await tap('#impBtn');await pg.fill('#impTxt',csv);await tap('#impGo');ok(before===await all(),'import brings back every game');await tap('#impGo');ok(/Nothing new/.test(await pg.textContent('#impMsg')),'importing twice adds nothing');await tap('#closeStats');
  await tap('#hStyle');await shot('style');await fits('style');await tap('#balls [data-k=glass]');await tap('[data-bdx=lagoon]');await pg.evaluate(()=>{document.querySelector('#style .sheet').scrollTop=9999});await shot('style2');await tap('#styDone');await wait(300);await shot('home-lagoon');await tap('.mcard[data-m=boards]');await wait(200);await shot('boards-lagoon');await tap('#plBack');
  await pg.reload();await wait(400);ok(await pg.evaluate(()=>OPT.ball==='glass'&&OPT.bg==='lagoon'&&__tilt.RES.size>4),'settings and results survive a reload');
  await pg.goto(URL+'#daily');await pg.reload();await wait(400);ok(/Daily/.test(await pg.textContent('#suTitle'))&&await pg.isVisible('#setup'),'link opens a mode');ok(/only your first/.test(await pg.textContent('#suWn')),"knows today's is played");
  ok(!errs.length,'no errors: '+[...new Set(errs)].join(' | '));
  console.log(tag,fails?fails+' of '+checks+' FAILED':'all '+checks+' checks passed');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.log('CRASH',e);process.exit(2)});
