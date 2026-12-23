/* Sound effects and music, made with Web Audio (no sound files). All tunes are written for Tiltwood.
   Needs a global SO = {sfx,music,vol,mute}. */
const SND=(()=>{
  let ac=null,master,sfx,mus,noiseBuf,timer=null,nextT=0,step=0,scene='menu',pace=1,lastWall=0,rollG=null,rollF=null;
  const m2f=m=>440*Math.pow(2,(m-69)/12);
  const fxOn=()=>ac&&!SO.mute&&SO.sfx!==false;
  function init(){
    if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{ac=new AC()}catch(e){return}
    master=ac.createGain();master.gain.value=.9;
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-12;lim.ratio.value=10;lim.attack.value=.003;lim.release.value=.2;
    master.connect(lim);lim.connect(ac.destination);
    sfx=ac.createGain();sfx.gain.value=.75;sfx.connect(master);
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4200;lp.connect(master);
    mus=ac.createGain();mus.gain.value=0;mus.connect(lp);
    noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    music();
  }
  function tone(f,t,dur,type,vol,dest,att=.005,f2,glide){
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+(glide||Math.min(dur,.08)));
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);g.connect(dest||sfx);o.start(t);o.stop(t+dur+.05);return o;
  }
  function noise(t,dur,f,q,vol,dest,type='bandpass',f2){
    const n=ac.createBufferSource(),bq=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noiseBuf;bq.type=type;bq.frequency.setValueAtTime(f,t);if(f2)bq.frequency.exponentialRampToValueAtTime(f2,t+dur);bq.Q.value=q;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(bq);bq.connect(g);g.connect(dest||sfx);n.start(t,Math.random()*.5);n.stop(t+dur+.02);
  }
  const bell=(f,t,v=.2,dest)=>{tone(f,t,.8,'sine',v,dest||sfx,.003);tone(f*2.76,t,.25,'sine',v*.18,dest||sfx,.003)};
  const marimba=(f,t,v,dest)=>{tone(f,t,.28,'sine',v,dest,.002);tone(f*4,t,.06,'sine',v*.25,dest,.001)};
  const pluck=(f,t,v,dest,len=.5)=>{tone(f,t,len,'triangle',v,dest,.003);tone(f*2,t,len*.4,'sine',v*.3,dest,.003)};
  const now=()=>ac.currentTime;
  const api={
    init,
    tap(){if(!fxOn())return;tone(900,now(),.05,'sine',.06)},
    // the ball rolling: a low rumble that brightens and swells with speed. felt = muffled
    roll(v,felt){if(!ac)return;if(!rollG){const n=ac.createBufferSource();n.buffer=noiseBuf;n.loop=true;rollF=ac.createBiquadFilter();rollF.type='bandpass';rollF.Q.value=1.1;rollG=ac.createGain();rollG.gain.value=0;n.connect(rollF);rollF.connect(rollG);rollG.connect(sfx);n.start()}
      const t=ac.currentTime,on=fxOn()&&v>1.5,g=on?Math.min(.34,.03+v*.0042)*(felt?.35:1):0;rollG.gain.setTargetAtTime(g,t,.04);rollF.frequency.setTargetAtTime((felt?120:190)+Math.min(900,v*8),t,.05)},
    // wood on steel: louder the harder it hits
    hit(v){if(!fxOn())return;const t=now();if(t-lastWall<.045)return;lastWall=t;const a=Math.min(1,v/80);tone(260+a*120,t,.07,'triangle',.05+a*.22,sfx,.002,170);noise(t,.03,1700+a*900,1.6,.04+a*.2);if(a>.3)tone(1900,t,.05,'sine',a*.05,sfx,.001)},
    bump(){if(!fxOn())return;const t=now();tone(180,t,.2,'sine',.26,sfx,.003,420,.09);noise(t,.04,700,1,.1,sfx,'lowpass')},
    fall(){if(!fxOn())return;const t=now();tone(520,t,.32,'sine',.13,sfx,.005,120,.3);noise(t+.3,.12,300,1,.34,sfx,'lowpass');tone(110,t+.3,.16,'triangle',.24,sfx,.002,70);noise(t+.46,.06,400,1,.12,sfx,'lowpass')},
    button(){if(!fxOn())return;const t=now();noise(t,.03,2600,2,.14);tone(200,t,.08,'triangle',.16,sfx,.002,140);[67,74,79].forEach((m,i)=>bell(m2f(m),t+.08+i*.07,.1));noise(t+.1,.4,500,.7,.09,sfx,'lowpass',160)},
    mark(){if(!fxOn())return;const t=now();[74,81].forEach((m,i)=>bell(m2f(m),t+i*.09,.13))},
    bead(n){if(!fxOn())return;const t=now(),P=[0,2,4,7,9];bell(m2f(74+P[(n-1)%5]+12*Math.floor(((n-1)%10)/5)),t,.14);noise(t,.03,6000,2,.05)},
    lid(open){if(!fxOn())return;const t=now();noise(t,.05,open?1500:900,2,.05);tone(open?320:210,t,.05,'triangle',.05,sfx,.002)},
    extra(){if(!fxOn())return;const t=now();[79,83,86,91].forEach((m,i)=>bell(m2f(m),t+i*.08,.12))},
    warn(){if(!fxOn())return;const t=now();tone(392,t,.16,'triangle',.09);tone(330,t+.18,.2,'triangle',.09)},
    win(){if(!fxOn())return;const t=now()+.05;[[67,0],[71,.1],[74,.2],[79,.32],[83,.44],[86,.6]].forEach(([m,d])=>{bell(m2f(m+12),t+d,.11);marimba(m2f(m),t+d,.16,sfx)})},
    over(){if(!fxOn())return;const t=now()+.2;[[74,0],[71,.22],[69,.44],[67,.7],[62,1.05]].forEach(([m,d])=>pluck(m2f(m),t+d,.11,sfx,.9))},
    good(){if(!fxOn())return;const t=now();[77,81,84].forEach((m,i)=>bell(m2f(m),t+i*.07,.13))},
    music,
    scene(s){scene=s;},
    pace(level){pace=1+Math.min(.45,(level-1)*.02)}, // the tune quickens with the levels
    duck(on){if(!ac)return;const t=ac.currentTime,want=!SO.mute&&SO.music!==false,vol=.55*(SO.vol==null?.4:SO.vol)*(on?.3:1);mus.gain.cancelScheduledValues(t);mus.gain.setValueAtTime(mus.gain.value,t);mus.gain.linearRampToValueAtTime(want?vol:0,t+.25)}
  };
  /* ---------- music ----------
     Menu and Calm: slow kalimba notes in G. Game: an easy workshop waltz on marimba with a plucked bass. */
  const SLOW=[[43,59,62,67],[40,55,59,64],[48,60,64,67],[50,57,62,66]];          // G Em C D
  const PROG=[[55,59,62],[54,59,62],[52,59,64],[50,57,62],[48,60,64],[47,59,62],[45,60,64],[50,57,60]]; // G G/F# Em D C G/B Am D7
  const BASS=[43,42,40,38,36,35,33,38];
  // eighth notes, six to a bar, 16 bars (0 = rest), written for this game
  const MEL=[74,0,79,0,78,79, 74,0,0,0,71,0, 71,0,76,0,74,71, 69,0,0,0,0,0, 67,0,72,0,71,72, 74,0,0,71,67,0, 69,0,72,0,71,69, 66,0,69,0,0,0,
             74,0,79,0,81,83, 81,0,79,0,78,0, 79,0,76,0,71,0, 74,0,0,0,69,0, 72,0,76,0,74,72, 71,0,74,0,67,0, 69,71,72,0,66,0, 67,0,0,0,0,0];
  function stepAt(s,t,beat){
    if(scene==='menu'||scene==='calm'){
      const ch=SLOW[Math.floor(s/12)%4],q=s%12;if(q===0)tone(m2f(ch[0]),t,beat*6,'sine',.055,mus,.8);
      const p=[1,-1,2,3,-1,2,1,-1,3,-1,2,-1][q];if(p>=0){marimba(m2f(ch[p]+12),t,.05,mus);tone(m2f(ch[p]+12),t,1.6,'sine',.02,mus,.004)}
      if(q===9&&Math.random()<.6)bell(m2f(ch[Math.random()<.5?1:2]+24),t,.02,mus);return}
    const bar=Math.floor(s/6)%8,pos=s%6,ch=PROG[bar],part=Math.floor(s/96)%3;
    if(pos===0)pluck(m2f(BASS[bar]),t,.12,mus,beat*1.6);
    if(pos===2||pos===4)ch.forEach((n,k)=>tone(m2f(n),t+k*.008,beat*.45,'triangle',.022,mus,.004));
    if(pos%2===1)noise(t,.02,7000,1,.01,mus,'highpass');
    const m=MEL[s%MEL.length];if(m&&part!==2){marimba(m2f(m),t,.085,mus);if(part===1)marimba(m2f(m-12),t,.03,mus)}
    if(part===2&&pos%2===0)marimba(m2f(ch[(pos/2+bar)%3]+12),t,.05,mus);
  }
  function music(){
    if(!ac)return;const want=!SO.mute&&SO.music!==false,t=ac.currentTime,vol=.55*(SO.vol==null?.4:SO.vol);
    mus.gain.cancelScheduledValues(t);mus.gain.setValueAtTime(mus.gain.value,t);mus.gain.linearRampToValueAtTime(want?vol:0,t+.6);
    if(want&&!timer){nextT=ac.currentTime+.1;timer=setInterval(()=>{if(!ac)return;const beat=60/(scene==='menu'||scene==='calm'?58:104*pace);while(nextT<ac.currentTime+.3){stepAt(step++,nextT,beat);nextT+=beat/2}},100)}
    if(!want&&timer){clearInterval(timer);timer=null}
  }
  api.restartTune=()=>{step=0};
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else if(!SO.mute)ac.resume().catch(()=>{})});
  document.addEventListener('pointerdown',()=>init(),true);
  document.addEventListener('keydown',()=>init(),true);
  return api;
})();
