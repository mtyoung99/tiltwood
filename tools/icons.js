/* Draws the app icons (web app, Android launcher, mode cards and shortcuts) with the game's own art.
   Run: node tools/icons.js   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),res=path.join(root,'android/app/src/main/res');
(async()=>{
  const b=await chromium.launch(),pg=await b.newPage({deviceScaleFactor:1});
  await pg.setContent('<html><body></body></html>');
  for(const f of['engine.js','levels.js','draw.js'])await pg.addScriptTag({content:fs.readFileSync(path.join(root,'js',f),'utf8')});
  await pg.evaluate(()=>{
    window.icon=(name,S,{pad=0,round=false}={})=>{
      const c=DRAW.canvas(S,S),x=c.getContext('2d'),u=S*(1-2*pad)/100,o=S*pad,P=v=>o+v*u;x.imageSmoothingQuality='high';if(round){x.beginPath();x.arc(S/2,S/2,S/2,0,7);x.clip()}
      const wd={app:0,boards:0,daily:1,endless:2,hunt:3,calm:4}[name],A=DRAW.WOODS[wd],big=512;
      x.drawImage(DRAW.wood(big,big,A.f,'icon'+name,big/34),0,0,S,S);const g=x.createRadialGradient(S*.4,S*.3,0,S/2,S/2,S*.8);g.addColorStop(0,'rgba(255,248,225,.22)');g.addColorStop(1,'rgba(40,12,0,.28)');x.fillStyle=g;x.fillRect(0,0,S,S);
      const wt=DRAW.wood(big,big,A.w,'wall'+name,big/34,true);
      const walls=(L,t)=>{const path=()=>{x.beginPath();for(const[a,b,d,e]of L){x.moveTo(P(a),P(b));x.lineTo(P(d),P(e))}};x.lineCap='round';x.lineWidth=t*u;x.save();x.shadowColor='rgba(25,8,0,.6)';x.shadowBlur=5*u;x.shadowOffsetX=2.5*u;x.shadowOffsetY=4*u;x.strokeStyle=DRAW.mix(A.w[1],'#1a0a02',.45);path();x.stroke();x.restore();
        const m=DRAW.canvas(S,S),y=m.getContext('2d');y.lineCap='round';y.lineWidth=t*u;y.translate(0,-1.8*u);y.beginPath();for(const[a,b,d,e]of L){y.moveTo(P(a),P(b));y.lineTo(P(d),P(e))}y.stroke();y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='source-in';y.drawImage(wt,0,0,S,S);x.drawImage(m,0,0)};
      const hole=(a,b,r)=>{DRAW.hole(x,P(a),P(b),r/8,8*u,false);x.save();x.beginPath();x.arc(P(a),P(b),r*u,0,7);x.clip();x.fillStyle=DRAW.mix(A.f[1],'#1a0a02',.35);x.fillRect(0,0,S,S);x.fillStyle='#0d0704';DRAW.disc(x,P(a)-r*.04*u,P(b)-r*.16*u,r*.98*u);x.restore()};
      const ball=(a,b,r,k)=>{x.save();x.filter=`blur(${1.6*u}px)`;x.fillStyle='rgba(25,8,0,.5)';DRAW.disc(x,P(a)+r*.28*u,P(b)+r*.42*u,r*u);x.restore();DRAW.ballPic(x,P(a),P(b),r*u,k||'steel')};
      const star=(a,b,r)=>{x.fillStyle='rgba(30,12,2,.35)';DRAW.disc(x,P(a)+u,P(b)+2*u,r*1.04*u);x.fillStyle='#e8b84a';DRAW.disc(x,P(a),P(b),r*u);x.fillStyle='#2e7d5b';DRAW.disc(x,P(a),P(b),r*.84*u);x.fillStyle='#ffe08a';DRAW.star(x,P(a),P(b),r*.56*u)};
      const line=(...p)=>{x.strokeStyle=A.line;x.globalAlpha=.75;x.lineWidth=3*u;x.lineCap='round';x.setLineDash([7*u,7*u]);x.beginPath();x.moveTo(P(p[0]),P(p[1]));x.bezierCurveTo(...p.slice(2).map(P));x.stroke();x.setLineDash([]);x.globalAlpha=1};
      const bead=(a,b,r,cl)=>{x.fillStyle='rgba(25,8,0,.4)';DRAW.disc(x,P(a+1.5),P(b+2.5),r*u);const q=x.createRadialGradient(P(a-r*.35),P(b-r*.4),r*.1*u,P(a),P(b),r*u);q.addColorStop(0,'#fff');q.addColorStop(.3,DRAW.mix(cl,'#ffffff',.35));q.addColorStop(1,DRAW.mix(cl,'#101030',.25));x.fillStyle=q;DRAW.disc(x,P(a),P(b),r*u)};
      if(name==='app'){line(38,40,42,78,64,92,104,88);walls([[-20,14,62,14],[14,14,14,120],[90,-20,90,44]],9);hole(73,68,15);ball(41,42,20)}
      else if(name==='boards'){line(26,30,24,70,44,78,66,76);walls([[52,-10,52,50],[52,50,110,50]],9);star(72,76,17);ball(27,29,15)}
      else if(name==='daily'){x.save();x.shadowColor='rgba(25,8,0,.5)';x.shadowBlur=6*u;x.shadowOffsetY=3*u;x.fillStyle='#fffdf7';x.beginPath();x.roundRect(P(14),P(18),72*u,68*u,9*u);x.fill();x.restore();x.fillStyle='#b8322a';x.beginPath();x.roundRect(P(14),P(18),72*u,18*u,[9*u,9*u,0,0]);x.fill();x.fillStyle='#fff';for(const k of[32,68]){x.beginPath();x.roundRect(P(k-3.5),P(10),7*u,15*u,3.5*u);x.fill()}x.fillStyle='#1a0d07';DRAW.disc(x,P(67),P(64),10*u);ball(37,60,14)}
      else if(name==='endless'){walls([[-10,86,110,86]],9);ball(24,62,14);ball(50,36,17);ball(77,62,14)}
      else if(name==='hunt'){bead(26,28,12,'#2aa7c9');bead(74,24,12,'#e0578a');bead(78,72,12,'#f08a2e');bead(26,78,10,'#3aa66c');ball(51,51,17)}
      else if(name==='calm'){walls([[-10,30,62,30],[36,64,110,64]],9);line(78,14,96,50,10,46,16,84);ball(50,47,13,'glass')}
      return c.toDataURL('image/png')}});
  const shot=async(n,s,f,o={})=>{const url=await pg.evaluate(([n,s,o])=>icon(n,s,o),[n,s,o]);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.from(url.split(',')[1],'base64'))};
  await shot('app',512,path.join(root,'icon-512.png'));await shot('app',192,path.join(root,'icon-192.png'));await shot('app',180,path.join(root,'apple-touch-icon.png'));await shot('app',512,path.join(root,'icon-maskable-512.png'),{pad:.12});
  for(const m of['boards','daily','endless','hunt','calm'])await shot(m,168,path.join(root,'icons',m+'.png'));
  if(fs.existsSync(path.join(root,'android'))){
    for(const[d,s]of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192}))await shot('app',s,path.join(res,'mipmap-'+d,'ic_launcher.png'));
    await shot('app',432,path.join(res,'drawable-nodpi','ic_fg.png'),{pad:.2});
    for(const m of['daily','boards','endless','calm'])await shot(m,96,path.join(res,'drawable-nodpi','sc_'+m+'.png'),{round:true});
  }
  await b.close();console.log('icons drawn');
})();
