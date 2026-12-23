/* Drawing: the wooden board and everything on it. The floor and walls are painted once per board and reused;
   the ball, lids, gates and beads are drawn every frame. Walls lean with the tilt, so the board has depth. */
const DRAW=(()=>{
  const TAU=Math.PI*2,{S,BR,HR,WT}=TW;
  const STYLES={
    workshop:{name:'Workshop',light:true,edge:'#c3d8d4'},
    evening:{name:'Evening',light:false,edge:'#10262c'},
    bold:{name:'High contrast',light:false,edge:'#000000'}
  };
  /* woods: floor light and dark grain, wall light and dark, paint for the line, felt */
  const WOODS=[
    {name:'Maple',f:['#f0d3a0','#d9aa66'],w:['#b26f3d','#874a24'],line:'#2c5a8c',felt:'#2f7d63'},
    {name:'Cherry',f:['#d08a5a','#ab5934'],w:['#f3dab0','#d3a56b'],line:'#fff1d6',felt:'#27566e'},
    {name:'Oak',f:['#dcb983','#b08447'],w:['#74492a','#4d2d17'],line:'#8c2f2a',felt:'#7a3040'},
    {name:'Walnut',f:['#8f6142','#5f3b26'],w:['#e6bd83','#bd8848'],line:'#f6dcae',felt:'#3f7f6d'},
    {name:'Ebony',f:['#51474a','#2d2629'],w:['#cf9a5c','#9b6733'],line:'#f0c987',felt:'#8a3b4c'}
  ];
  const GATE=['#d6403a','#2f78c9','#8a4fc0'];
  const BALLS={steel:'Steel',glass:'Glass swirl',painted:'Painted',brass:'Brass'};
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),mix=(a,b,t)=>'#'+mixA(rgb(a),rgb(b),t).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
  function fit(cv,w,h){const d=Math.min(3,window.devicePixelRatio||1),a=Math.round(w*d),b=Math.round(h*d);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,a,b);return{c,d}}
  const disc=(c,x,y,r)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()},ring=(c,x,y,r,w)=>{c.lineWidth=w;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.stroke()};

  /* wood grain, worked out dot by dot on a small picture and stretched. s = dots per board unit in the result */
  function wood(w,h,cols,seed,s,along){
    const q=.5,W=Math.max(2,Math.round(w*q)),H=Math.max(2,Math.round(h*q)),cv=canvas(W,H),c=cv.getContext('2d'),im=c.createImageData(W,H),D=im.data,a=rgb(cols[0]),b=rgb(cols[1]),r=TW.rng('wood'+seed),o=[r()*50,r()*50,r()*50,r()*50],U=1/(s*q),kx=r()*w*U,ky=r()*h*U,sin=Math.sin;let p=0;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){let x=i*U,y=j*U;if(along)[x,y]=[y,x];
      const dx=x-kx,dy=(y-ky)*.28,kn=6/(1+dx*dx*.05+dy*dy*.05);
      const g=x*.42+sin(y*.035+o[0])*2.2+sin(y*.09+x*.05+o[1])*.55+kn,ringv=sin(g*2.1+o[2])*.5+.5,fine=sin(x*6.1+sin(y*.21+o[3])*1.4)*.5+.5,fleck=sin(x*17.3+y*.31)*sin(y*.83+x*3.1);
      const t=Math.max(0,Math.min(1,ringv*ringv*.62+fine*.2+(fleck>.72?.16:0)+sin(x*.13+o[1])*.1));
      D[p]=a[0]+(b[0]-a[0])*t;D[p+1]=a[1]+(b[1]-a[1])*t;D[p+2]=a[2]+(b[2]-a[2])*t;D[p+3]=255;p+=4}
    c.putImageData(im,0,0);const out=canvas(w,h),x=out.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,w,h);return out;
  }

  /* ---------- the ball: a small picture shaded dot by dot, turned as it rolls ---------- */
  const TEX={},TW_=128,TH=64;
  function tex(k){if(TEX[k])return TEX[k];const D=new Uint8ClampedArray(TW_*TH*3);let p=0;
    for(let j=0;j<TH;j++)for(let i=0;i<TW_;i++){const la=(j+.5)/TH*Math.PI-Math.PI/2,lo=(i+.5)/TW_*TAU,z=Math.sin(la),cl=Math.cos(la),x=cl*Math.cos(lo),y=cl*Math.sin(lo);let c;
      if(k==='glass'){const v=Math.sin(lo*2+z*5),u=Math.abs(v);c=u<.34?[250,250,245]:u<.62?(v>0?[232,92,60]:[36,120,196]):[120,196,206]}
      else if(k==='painted')c=Math.abs(z)<.2?[250,244,226]:Math.abs(z)>.86?[250,200,70]:z>0?[206,52,46]:[28,92,150];
      else if(k==='brass'){const n=Math.sin(x*31+y*17)*Math.sin(z*29+x*11);c=n>.72?[176,128,48]:[226,178,84]}
      else if(k==='chrome')c=[208,214,220];
      else{const n=Math.sin(x*27+y*19+3)*Math.sin(z*33+x*9);c=n>.78?[150,158,166]:Math.abs(z-.35*x)<.02?[165,172,180]:[205,211,217]}
      D[p++]=c[0];D[p++]=c[1];D[p++]=c[2]}
    return TEX[k]=D}
  function paintBall(sp,R,k,bold){ // sp: {cv,c,im,n}
    const n=sp.n,D=sp.im.data,T=tex(k),metal=k==='steel'||k==='brass'||k==='chrome',r=n/2,lx=-.46,ly=-.6,lz=.655;let p=0;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++,p+=4){
      const x=(i+.5-r)/(r-.6),y=(j+.5-r)/(r-.6),q=x*x+y*y;if(q>1.12){D[p+3]=0;continue}
      const e=q<1?1:0,z=Math.sqrt(Math.max(0,1-q)),X=R[0]*x+R[3]*y+R[6]*z,Y=R[1]*x+R[4]*y+R[7]*z,Z=R[2]*x+R[5]*y+R[8]*z;
      const u=Math.min(TW_-1,((Math.atan2(Y,X)/TAU+1)%1)*TW_|0),v=Math.min(TH-1,(Math.asin(Math.max(-1,Math.min(1,Z)))/Math.PI+.5)*TH|0),t=(v*TW_+u)*3;
      const l=Math.max(0,x*lx+y*ly+z*lz);let a=metal?.34+.5*l:.4+.72*l,s=Math.pow(l,metal?26:44)*(metal?1.05:.95);
      if(metal){const rz=2*z*z-1,ry=2*z*y;a+=ry<-.15?.3*Math.min(1,-ry):0;a-=(rz<.35&&rz>-.35?.2:0)*(1-Math.abs(rz)/.35);if(ry>.5&&rz<.5)a+=.16}else a*=.72+.28*z;
      if(bold){a=.95;s=0}
      D[p]=T[t]*a+255*s;D[p+1]=T[t+1]*a+255*s;D[p+2]=T[t+2]*a+255*s;D[p+3]=e?255:Math.max(0,255*(1-(Math.sqrt(q)-1)*r))}
    sp.c.putImageData(sp.im,0,0)}
  function roll(R,dx,dy){const d=Math.hypot(dx,dy);if(d<1e-5)return R;const a=-d/BR,ux=-dy/d,uy=dx/d,c=Math.cos(a),s=Math.sin(a),t=1-c, // turn about the axis across the way it rolls
      M=[t*ux*ux+c,t*ux*uy,-s*uy, t*ux*uy,t*uy*uy+c,s*ux, s*uy,-s*ux,c],O=[]; // M is the turn from the page to the ball's last position
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)O[i*3+j]=M[i*3]*R[j]+M[i*3+1]*R[3+j]+M[i*3+2]*R[6+j];return O}

  /* ---------- painting the parts that do not move ---------- */
  const F=3; // the frame round the board, in units
  function hole(c,x,y,r,k,bold){ // the hole itself: dark, with a worn, lit rim
    if(bold){c.fillStyle='#000';disc(c,x,y,r*k);c.strokeStyle='#ff4b3e';ring(c,x,y,r*k-k*.22,k*.5);return}
    const g=c.createRadialGradient(x,y,r*k*.9,x,y,(r+.75)*k);g.addColorStop(0,'rgba(40,18,6,.6)');g.addColorStop(.35,'rgba(40,18,6,.28)');g.addColorStop(1,'rgba(40,18,6,0)');c.fillStyle=g;disc(c,x,y,(r+.75)*k);
    c.fillStyle='#140b07';disc(c,x,y,r*k);c.strokeStyle='rgba(255,238,205,.65)';c.lineWidth=Math.max(1,k*.16);c.beginPath();c.arc(x,y,r*k+k*.05,.15*Math.PI,.95*Math.PI);c.stroke()}
  function star(c,x,y,r,n=5,in_=.45){c.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,q=i%2?r*in_:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fill()}
  function wallPath(c,B,k,ox,oy,g){c.lineCap='round';c.lineWidth=WT*2*k;c.beginPath();for(const s of B.walls){c.moveTo(ox+s[0]*k,oy+s[1]*k);c.lineTo(ox+s[2]*k,oy+s[3]*k)}c.stroke();if(g){const W=B.C*S*k,H=B.R*S*k,f=F*k;c.beginPath();c.rect(ox-f,oy-f,W+2*f,H+2*f);c.rect(ox,oy,W,H);c.fill('evenodd')}}
  /* the way, painted on the floor */
  function linePath(c,L,k,ox,oy){c.beginPath();let on=false;const s=L[0][0];L.forEach((l,j)=>l.forEach((p,i)=>{if(!j&&!on&&Math.hypot(p[0]-s[0],p[1]-s[1])<2.6)return;const x=ox+p[0]*k,y=oy+p[1]*k;i&&on?c.lineTo(x,y):c.moveTo(x,y);on=true}))}
  function layers(B,wd,k,style,line,seed){
    const bold=style==='bold',W=B.C*S*k,H=B.R*S*k,f=F*k,w=Math.round(W+2*f),h=Math.round(H+2*f),A=WOODS[wd],floor=canvas(w,h),c=floor.getContext('2d'),o=f;
    if(bold){c.fillStyle='#000';c.fillRect(0,0,w,h)}else{c.drawImage(wood(w,h,A.f,seed,k),0,0);const g=c.createRadialGradient(w*.4,h*.35,0,w*.5,h*.5,Math.hypot(w,h)*.62);g.addColorStop(0,'rgba(255,245,220,.18)');g.addColorStop(1,'rgba(30,10,0,.2)');c.fillStyle=g;c.fillRect(0,0,w,h)}
    for(const b of B.felt){const x=o+b[0]*k,y=o+b[1]*k,a=b[2]*k,e=b[3]*k;c.fillStyle=bold?'#234':A.felt;c.beginPath();c.roundRect(x,y,a,e,k*1.1);c.fill();if(bold){c.strokeStyle='#4fb4ff';c.lineWidth=k*.3;c.stroke()}
      c.save();c.clip();const q=TW.rng('felt'+x+y);for(let i=0;i<a*e/(k*k)*5;i++){c.strokeStyle=q()<.5?'rgba(255,255,255,.13)':'rgba(0,0,0,.16)';c.lineWidth=Math.max(.7,k*.07);const u=x+q()*a,v=y+q()*e,t=q()*TAU;c.beginPath();c.moveTo(u,v);c.lineTo(u+Math.cos(t)*k*.7,v+Math.sin(t)*k*.7);c.stroke()}c.restore()}
    for(const s of B.slopes){const x=o+s[0]*k,y=o+s[1]*k,a=s[2]*k,e=s[3]*k,X=x+a/2,Y=y+e/2,g=c.createLinearGradient(X-s[4]*a/2,Y-s[5]*e/2,X+s[4]*a/2,Y+s[5]*e/2);g.addColorStop(0,bold?'#333':'rgba(255,248,225,.5)');g.addColorStop(1,bold?'#111':'rgba(45,18,4,.42)');c.fillStyle=g;c.beginPath();c.roundRect(x,y,a,e,k*.6);c.fill();
      c.save();c.translate(X,Y);c.rotate(Math.atan2(s[5],s[4]));c.lineJoin='round';c.lineCap='round';for(const[cc,lw]of[[bold?'#000':'rgba(60,25,8,.45)',1.15],[bold?'#ffd400':'#fff6df',.7]]){c.strokeStyle=cc;c.lineWidth=k*lw;for(const q of[-2.4,0,2.4]){c.beginPath();c.moveTo((q-.8)*k,-1.7*k);c.lineTo((q+.8)*k,0);c.lineTo((q-.8)*k,1.7*k);c.stroke()}}c.restore()}
    if(line&&line.length){c.lineJoin='round';c.lineCap='round';c.strokeStyle=bold?'#8f8f8f':A.line;c.globalAlpha=bold?1:.62;c.lineWidth=k*.36;c.setLineDash([k*1.3,k*1.15]);linePath(c,line,k,o,o);c.stroke();c.setLineDash([]);c.globalAlpha=1}
    // start, finish
    if(B.goal){const[x,y]=[o+B.start[0]*k,o+B.start[1]*k];c.strokeStyle=bold?'#fff':A.line;c.globalAlpha=.8;ring(c,x,y,k*2.5,k*.36);c.globalAlpha=1;
      const[X,Y]=[o+B.goal[0]*k,o+B.goal[1]*k];if(bold){c.fillStyle='#000';disc(c,X,Y,k*3.3);c.strokeStyle='#7dea4a';ring(c,X,Y,k*3,k*.6);c.fillStyle='#7dea4a'}else{c.fillStyle='rgba(30,12,2,.3)';disc(c,X+k*.12,Y+k*.2,k*3.35);c.fillStyle='#e8b84a';disc(c,X,Y,k*3.2);c.fillStyle='#2e7d5b';disc(c,X,Y,k*2.7);const g=c.createRadialGradient(X,Y+k*.5,0,X,Y,k*2.7);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(0,30,20,.45)');c.fillStyle=g;disc(c,X,Y,k*2.7);c.fillStyle='#ffe08a'}star(c,X,Y,k*1.75)}
    for(const b of B.gates){const x=o+b.b[0]*k,y=o+b.b[1]*k;c.fillStyle='rgba(30,12,2,.35)';disc(c,x,y,k*2.25)}
    for(const p of B.holes)if(p.length<4)hole(c,o+p[0]*k,o+p[1]*k,p[2],k,bold);
    // walls: their tops, a dark copy for their sides, and a soft shadow
    const sil=canvas(w,h),s=sil.getContext('2d');s.strokeStyle=s.fillStyle=bold?'#777':mix(A.w[1],'#1a0a02',.45);wallPath(s,B,k,o,o,true);
    const top=canvas(w,h),t=top.getContext('2d');t.strokeStyle=t.fillStyle='#fff';wallPath(t,B,k,o,o,true);t.globalCompositeOperation='source-in';
    if(bold){t.fillStyle='#fff';t.fillRect(0,0,w,h)}else{t.drawImage(wood(w,h,A.w,seed+'w',k,true),0,0);t.globalCompositeOperation='source-atop';t.lineWidth=Math.max(1,k*.16);t.lineCap='round';
      for(const[col,d]of[['rgba(255,244,214,.5)',-1],['rgba(40,15,0,.3)',1]]){t.strokeStyle=col;const e=(WT-.1)*k*d;for(const v of B.walls){const hz=v[1]===v[3];t.beginPath();t.moveTo(o+v[0]*k+(hz?0:e),o+v[1]*k+(hz?e:0));t.lineTo(o+v[2]*k+(hz?0:e),o+v[3]*k+(hz?e:0));t.stroke()}}
      t.strokeStyle='rgba(255,244,214,.45)';t.lineWidth=k*.2;t.strokeRect(k*.2,k*.2,w-k*.4,h-k*.4);t.strokeStyle='rgba(40,15,0,.35)';t.strokeRect(o-k*.12,o-k*.12,W+k*.24,H+k*.24);
      for(const[x,y]of[[1.5,1.5],[B.C*S+4.5,1.5],[1.5,B.R*S+4.5],[B.C*S+4.5,B.R*S+4.5]]){t.fillStyle='#d9ab52';disc(t,x*k,y*k,k*.62);t.strokeStyle='rgba(60,30,0,.7)';t.lineWidth=k*.18;t.beginPath();t.moveTo((x-.35)*k,(y-.25)*k);t.lineTo((x+.35)*k,(y+.25)*k);t.stroke()}}
    const sh=canvas(w,h),u=sh.getContext('2d');if(!bold){u.shadowColor='rgba(25,8,0,.62)';u.shadowBlur=k*1.1;u.shadowOffsetX=w*2;u.strokeStyle=u.fillStyle='#000';wallPath(u,B,k,o-w*2,o,true)}
    return{floor,top,sil,sh,w,h,o};
  }
  const woodOf=G=>G.wood!=null?G.wood:G.mode==='boards'?Math.min(4,Math.floor(G.lv/8)):G.mode==='daily'?TW.hash(G.day)%5:G.mode==='hunt'?2:G.mode==='lesson'?0:Math.floor((G.k||0)/2)%5;

  function make(cv){
    let W=0,H=0,style='workshop',ball='steel',showLine=true,L=null,key=null,R=[1,0,0,0,1,0,0,0,1],sp=null,lx=0,ly=0,fx=[],bumpT=[],tx=0,ty=0,lastT=0,geo={k:1,x:0,y:0};const ids=new WeakMap();let nid=0;
    const api={
      resize(w,h){W=w;H=h},setStyle(s,b,l){style=s;ball=b||ball;showLine=l!==false},clearFx(){fx=[];bumpT=[]},
      geom:()=>geo,
      event(G,e){const add=(x,y,n,col,v,l=.7)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,s=v*(.35+Math.random()*.65);fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,l:l*(.6+Math.random()*.4),c:col[i%col.length],r:.25+Math.random()*.35})}};
        if(make.calm&&e.t!=='bump')return;const B=G.B;
        if(e.t==='hit'&&e.v>38)add(e.x,e.y,Math.min(7,e.v/14|0),['rgba(255,236,200,.9)','rgba(190,140,80,.9)'],16,.35);
        else if(e.t==='goal')add(B.goal[0],B.goal[1],26,['#ffe08a','#e8b84a','#5fc79a','#ffffff'],42,1);
        else if(e.t==='bead')add(e.x,e.y,12,['#ffffff','#8fe0ff','#ffd36b'],26,.5);
        else if(e.t==='button')add(...B.gates[e.i].b,14,[GATE[e.i],'#ffffff'],26,.6);
        else if(e.t==='mark')add(...B.marks[e.i],14,['#ffe08a','#ffffff'],24,.6);
        else if(e.t==='bump')bumpT[e.i]=1},
      frame(G,now){
        const d=Math.min(3,window.devicePixelRatio||1),pw=Math.round(W*d),ph=Math.round(H*d);if(!pw||!ph)return;if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;key=null}
        const c=cv.getContext('2d'),B=G.B,bold=style==='bold',dt=lastT?Math.min(.1,now-lastT):0;lastT=now;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,pw,ph);
        const k=Math.min((pw-8*d)/(B.C*S+2*F),(ph-8*d)/(B.R*S+2*F)),wd=woodOf(G);if(!ids.has(B))ids.set(B,++nid);const K=[ids.get(B),k.toFixed(3),style,showLine,wd].join();
        if(K!==key){key=K;if(showLine&&B.goal&&!B.route)B.route=TW.route(B)||[];L=layers(B,wd,k,style,showLine&&G.mode!=='calm'&&G.mode!=='hunt'?B.route:null,G.mode+(G.lv||0)+(G.k||0));const n=Math.max(8,Math.round(BR*2*k)+2);sp={n,cv:canvas(n,n)};sp.c=sp.cv.getContext('2d');sp.im=sp.c.createImageData(n,n);bumpT=[];fx=[];lx=G.x;ly=G.y}
        const X0=Math.round((pw-L.w)/2),Y0=Math.round((ph-L.h)/2),ox=X0+L.o,oy=Y0+L.o,P=(x,y)=>[ox+x*k,oy+y*k];geo={k:k/d,x:ox/d,y:oy/d};
        // the walls lean the way the board tilts
        const z=Math.min(1,dt*18);tx+=(G.tx-tx)*z;ty+=(G.ty-ty)*z;const lean=make.calm?0:3.4*k,Lx=tx*lean,Ly=ty*lean-(bold?0:.35*k);
        if(!bold){c.save();c.shadowColor='rgba(10,20,20,.45)';c.shadowBlur=7*d;c.shadowOffsetY=3*d;c.fillStyle='#4a2c18';c.beginPath();c.roundRect(X0+1,Y0+1,L.w-2,L.h-2,k*1.2);c.fill();c.restore()}
        c.save();c.beginPath();c.roundRect(X0+Math.min(0,Lx),Y0+Math.min(0,Ly),L.w+Math.abs(Lx),L.h+Math.abs(Ly),k*1.2);c.clip();c.drawImage(L.floor,X0,Y0);
        // holes: the lit inside edge moves with the tilt
        const deep=(h,r)=>{const[x,y]=P(h[0],h[1]);c.save();c.beginPath();c.arc(x,y,r*k,0,TAU);c.clip();c.fillStyle=mix(WOODS[wd].f[1],'#1a0a02',.45);c.fillRect(x-r*k,y-r*k,2*r*k,2*r*k);c.fillStyle='#0d0704';disc(c,x-Lx*.75-k*.12,y-Ly*.75-k*.5,r*k*.97);c.restore()};
        if(!bold)for(const h of B.holes)if(h.length<4)deep(h,h[2]);
        // trapdoors: two half lids that slide apart, with a blinking rim just before
        for(const h of B.holes){if(h.length<4)continue;const[x,y]=P(h[0],h[1]),r=h[2]*k,o=TW.lid(h,G.t),wt=TW.lidWait(h,G.t),warn=wt>0&&wt<.8&&(wt*6%1)<.55;hole(c,x,y,h[2],k,bold);if(!bold)deep(h,h[2]);
          if(o<1){c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();for(const s of[-1,1]){const X=x+s*o*r;c.fillStyle=bold?'#555':s<0?'#a9b1b5':'#959da2';c.beginPath();c.arc(X,y,r,s<0?Math.PI/2:-Math.PI/2,s<0?Math.PI*1.5:Math.PI/2);c.fill();c.strokeStyle='rgba(20,25,30,.6)';c.lineWidth=k*.16;c.beginPath();c.moveTo(X,y-r);c.lineTo(X,y+r);c.stroke();c.fillStyle='rgba(20,25,30,.35)';for(const v of[-.45,.45])disc(c,X+s*r*.5,y+v*r,k*.24)}c.restore()}
          c.strokeStyle=warn||o>0?'#ff5a3c':bold?'#fff':'#d9b25c';ring(c,x,y,r+k*.12,k*(warn?.62:.42))}
        // rest rings
        B.marks.forEach((m,i)=>{const[x,y]=P(m[0],m[1]),on=G.mark>=i;c.strokeStyle='rgba(30,12,0,.4)';ring(c,x+k*.08,y+k*.16,k*2.7,k*.55);c.strokeStyle=on?'#ffcf4a':bold?'#fff':'#c08c3c';ring(c,x,y,k*2.7,k*.5);if(on){c.fillStyle='rgba(255,215,110,.25)';disc(c,x,y,k*2.5)}});
        if(!bold)c.drawImage(L.sh,X0+k*.75-Lx*.25,Y0+k*1.05-Ly*.25);
        // buttons
        B.gates.forEach((g,i)=>{const[x,y]=P(...g.b),on=G.open>i,r=k*1.75;c.fillStyle=bold?'#fff':'#c79a45';disc(c,x,y,k*2.05);c.fillStyle=on?mix(GATE[i],'#201010',.5):GATE[i];disc(c,x,y-(on?0:k*.3),r);if(!on){c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(x-r*.3,y-r*.55,r*.42,r*.22,-.5,0,TAU);c.fill()}dots(c,x,y-(on?0:k*.3),k,i,on?.5:1)});
        // beads
        for(let i=0;i<G.beads.length;i++){const b=G.beads[i],[x,y]=P(...b),r=k*1.3*(1+(make.calm?0:Math.sin(now*3+b[0])*.06)),cl=bold?'#4fb4ff':['#2aa7c9','#e0578a','#7d63d6','#3aa66c','#f08a2e'][(Math.floor(b[0]/9)+Math.floor(b[1]/9)*2)%5];c.fillStyle='rgba(25,8,0,.35)';disc(c,x+k*.3,y+k*.5,r);const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.3,mix(cl,'#ffffff',.35));g.addColorStop(1,mix(cl,'#101030',.25));c.fillStyle=g;disc(c,x,y,r);c.strokeStyle=bold?'#fff':'rgba(255,255,255,.55)';ring(c,x,y,r*.93,k*.12);}
        // the ball
        const dx=G.x-lx,dy=G.y-ly;if(Math.hypot(dx,dy)<8)R=roll(R,dx,dy);lx=G.x;ly=G.y;
        const[bx,by]=P(G.x,G.y);let s=1,a=1;
        if(G.phase==='fall'){const f=Math.min(1,G.pt/.42);s=1-.5*f;a=Math.max(0,1-Math.max(0,f-.45)/.55)}else if(G.phase==='ready')s=1+.5*Math.pow(1-Math.min(1,G.pt/.3),2);
        paintBall(sp,R,ball,false);
        c.save();if(G.phase==='fall'){const[x,y]=P(...G.hole);c.beginPath();c.arc(x,y,(G.hole[2]+Math.max(0,.6-G.pt*6))*k,0,TAU);c.clip()}
        else if(!bold){c.fillStyle='rgba(25,8,0,.3)';disc(c,bx+k*(.6+(s-1)*3),by+k*(.95+(s-1)*4),BR*k*1.02);c.fillStyle='rgba(25,8,0,.35)';disc(c,bx+k*.22,by+k*.4,BR*k*.98)}
        c.globalAlpha=a;const n=BR*2*k*s+2;c.drawImage(sp.cv,bx-n/2,by-n/2,n,n);if(bold&&G.phase!=='fall'){c.strokeStyle='#ffd400';ring(c,bx,by,BR*k*s,k*.35)}c.restore();
        // bumpers
        B.bumps.forEach((b,i)=>{const[x,y]=P(b[0],b[1]),q=bumpT[i]||0;if(q)bumpT[i]=Math.max(0,q-dt*4);const r=b[2]*k*(1+q*.22),X=x+Lx*.6,Y=y+Ly*.6;c.fillStyle='rgba(25,8,0,.4)';disc(c,x+k*.5,y+k*.8,r);c.fillStyle='#7c1f22';disc(c,x,y,r);disc(c,(x+X)/2,(y+Y)/2,r);c.fillStyle=q>.1?'#ff8a5c':'#d23c35';disc(c,X,Y,r);c.strokeStyle='#fff3da';ring(c,X,Y,r*.55,k*.3)});
        // gates sink into the floor when their button is pressed
        const gate=(g,i,q)=>{const[x1,y1]=P(g.w[0],g.w[1]),[x2,y2]=P(g.w[2],g.w[3]),u=1-q;c.globalAlpha=u;c.lineCap='butt';for(let e=0;e<4;e++){const f=e/3*u;c.strokeStyle=e<3?mix(GATE[i],'#200808',.55):GATE[i];c.lineWidth=WT*2.1*k*(.6+.4*u);c.beginPath();c.moveTo(x1+Lx*f,y1+Ly*f);c.lineTo(x2+Lx*f,y2+Ly*f);c.stroke()}c.strokeStyle='#fff';c.lineWidth=WT*2.1*k*.5;c.setLineDash([k*.7,k*1.1]);c.beginPath();c.moveTo(x1+Lx*u,y1+Ly*u);c.lineTo(x2+Lx*u,y2+Ly*u);c.stroke();c.setLineDash([]);c.globalAlpha=1};
        B.gates.forEach((g,i)=>{const q=i<G.open?(i===G.open-1?Math.min(1,(G.t-G.ob)/.45):1):0;if(q<1)gate(g,i,q)});
        // walls: a few dark copies make the sides, the wood goes on top
        const N=bold?0:Math.min(6,1+Math.ceil(Math.hypot(Lx,Ly)/d));for(let i=0;i<N;i++)c.drawImage(L.sil,X0+Lx*i/N,Y0+Ly*i/N);c.drawImage(L.top,X0+Lx,Y0+Ly);
        for(let i=fx.length-1;i>=0;i--){const p=fx[i];p.t+=dt;if(p.t>p.l){fx.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-2*dt;p.vy*=1-2*dt;c.globalAlpha=1-p.t/p.l;c.fillStyle=p.c;disc(c,ox+p.x*k,oy+p.y*k,p.r*k);c.globalAlpha=1}
        c.restore();
      }};
    return api;
  }
  const dots=(c,x,y,k,i,a)=>{c.fillStyle=`rgba(255,255,255,${.9*a})`;for(let n=0;n<=i;n++)disc(c,x+(n-i/2)*k*.95,y,k*.32)};
  /* a small flat picture of a board for the list */
  function thumb(cv,B,wd,style,w,h){const{c,d}=fit(cv,w,h),bold=style==='bold',A=WOODS[wd],k=Math.min(w*d/(B.C*S+2),h*d/(B.R*S+2)),ox=(w*d-B.C*S*k)/2,oy=(h*d-B.R*S*k)/2;
    c.fillStyle=bold?'#000':mix(A.f[0],A.f[1],.35);c.beginPath();c.roundRect(ox-k,oy-k,(B.C*S+2)*k,(B.R*S+2)*k,k*2);c.fill();c.lineWidth=k*1.4;c.strokeStyle=bold?'#fff':mix(A.w[0],A.w[1],.4);c.stroke();
    for(const f of B.felt){c.fillStyle=bold?'#246':A.felt;c.fillRect(ox+f[0]*k,oy+f[1]*k,f[2]*k,f[3]*k)}for(const s of B.slopes){c.fillStyle=bold?'#555':'rgba(255,248,225,.4)';c.fillRect(ox+s[0]*k,oy+s[1]*k,s[2]*k,s[3]*k)}
    c.lineCap='round';c.lineWidth=k*1.5;c.beginPath();for(const s of B.walls){c.moveTo(ox+s[0]*k,oy+s[1]*k);c.lineTo(ox+s[2]*k,oy+s[3]*k)}c.stroke();
    for(const o of B.holes){c.fillStyle=o.length>3?'#8f989d':bold?'#ff4b3e':'#1a0d07';disc(c,ox+o[0]*k,oy+o[1]*k,o[2]*k)}B.gates.forEach((g,i)=>{c.strokeStyle=c.fillStyle=GATE[i];c.lineWidth=k*1.6;c.beginPath();c.moveTo(ox+g.w[0]*k,oy+g.w[1]*k);c.lineTo(ox+g.w[2]*k,oy+g.w[3]*k);c.stroke();disc(c,ox+g.b[0]*k,oy+g.b[1]*k,k*2)});
    for(const b of B.bumps){c.fillStyle='#d23c35';disc(c,ox+b[0]*k,oy+b[1]*k,b[2]*k*1.2)}if(B.goal){c.fillStyle='#e8b84a';disc(c,ox+B.goal[0]*k,oy+B.goal[1]*k,k*3);c.fillStyle='#2e7d5b';disc(c,ox+B.goal[0]*k,oy+B.goal[1]*k,k*2.2);c.fillStyle=bold?'#ffd400':'#eef2f5';disc(c,ox+B.start[0]*k,oy+B.start[1]*k,k*2)}}
  /* one ball on its own, for the Style screen and the row of balls left */
  function ballPic(c,x,y,r,k,R){const n=Math.max(6,Math.round(r*2)+2),sp={n,cv:canvas(n,n)};sp.c=sp.cv.getContext('2d');sp.im=sp.c.createImageData(n,n);paintBall(sp,R||[.8,-.36,.48,0,.8,.6,-.6,-.48,.64],k==='steel'?'chrome':k);c.drawImage(sp.cv,x-n/2,y-n/2)}
  return{STYLES,WOODS,BALLS,GATE,canvas,fit,mix,wood,make,thumb,ballPic,layers,disc,ring,star,hole,F};
})();
