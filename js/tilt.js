/* Reads how the phone is tilted. Three ways in, first one that works:
   the Android app's motion sensor (window.TiltwoodApp.tilt), or the browser's own deviceorientation events.
   Everything becomes one arrow, "which way is down", seen from the screen; the tilt is how far that arrow has moved
   away from where it pointed when the level was set. That works lying flat on a table or held up in bed. */
const TILT=(()=>{
  let s=null,f=null,n=[0,0,-1],at=0,on=false,listening=false,t0=0;
  const norm=v=>{const l=Math.hypot(...v);return l>1e-6?v.map(x=>x/l):null},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const angle=()=>{const a=screen.orientation&&screen.orientation.angle!=null?screen.orientation.angle:window.orientation||0;return a*Math.PI/180};
  /* down, from the phone's own axes (x right, y to its top, z out of the glass) to the screen (x right, y down the screen) */
  function take(dx,dy,dz){const a=angle(),c=Math.cos(a),q=Math.sin(a),v=norm([dx*c-dy*q,-(dx*q+dy*c),dz]);if(!v)return;s=v;at=performance.now()}
  function onEvent(e){if(e.beta==null||e.gamma==null)return;const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180;take(Math.cos(b)*Math.sin(g),-Math.sin(b),-Math.cos(b)*Math.cos(g))}
  const native=()=>window.TiltwoodApp&&window.TiltwoodApp.tilt;
  function poll(){if(!native())return;try{const v=String(window.TiltwoodApp.tilt()).split(',').map(Number);if(v.length===3&&v.every(isFinite)&&Math.hypot(...v)>1)take(-v[0],-v[1],-v[2])}catch(e){}} // Android gives the push of the table, which points up
  async function listen(){
    if(listening||native())return;listening=true;
    try{
      if(window.claude&&window.claude.use){try{const p=await window.claude.use('permissions');if(p){let st='';try{st=await p.state('motion')}catch(e){}if(st==='unavailable'){listening=false;return}if(st!=='granted')await p.request(['motion'])}}catch(e){}}
      const D=window.DeviceOrientationEvent;if(!D){listening=false;return}
      if(D.requestPermission&&await D.requestPermission()!=='granted'){listening=false;return}
      addEventListener('deviceorientation',onEvent);
    }catch(e){listening=false}
  }
  /* turn the arrow so that the level position points straight down, then read off its lean */
  function lean(v,n){const b=[0,0,-1],c=n[0]*b[0]+n[1]*b[1]+n[2]*b[2],a=cross(n,b);if(c<-.98)return[0,0];const p=cross(a,v),q=cross(a,p);return[v[0]+p[0]+q[0]/(1+c),v[1]+p[1]+q[1]/(1+c)]}
  return{
    /* call from a tap: some phones ask for permission */
    start(){on=true;t0=performance.now();if(native()){try{window.TiltwoodApp.sensors&&window.TiltwoodApp.sensors(true)}catch(e){}}listen()},
    stop(){on=false;f=null;try{if(native()&&window.TiltwoodApp.sensors)window.TiltwoodApp.sensors(false)}catch(e){}},
    get live(){return!!s&&(native()?performance.now()-at<1500:true)},
    get waited(){return on?performance.now()-t0:0},
    /* this is level now ('mine'), or flat on a table is level ('flat') */
    level(how){poll();n=how==='flat'||!s?[0,0,-1]:(f||s).slice()},
    /* the tilt now, smoothed a little: [right, towards you] as sines, or null without a sensor */
    read(dt){if(native())poll();if(!s)return null;if(!f)f=s.slice();else{const k=1-Math.exp(-dt/.022);f=norm(f.map((v,i)=>v+(s[i]-v)*k))||s.slice()}return lean(f,n)},
    _take:take,_event:onEvent
  };
})();
