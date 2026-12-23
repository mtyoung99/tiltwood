/* Small helpers and saved settings shared by every screen. */
const $=id=>document.getElementById(id);
const fmt=t=>{t=Math.max(0,Math.floor(t));const m=(t/60)|0,s=t%60;return m+':'+String(s).padStart(2,'0')};
const fmtMs=ms=>{const t=Math.max(0,Math.round(ms/100));return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+'.'+t%10}; // 1:23.4
const gid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('en-US');
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function shiftDay(d,k){const[y,m,dd]=d.split('-').map(Number);return today(new Date(y,m-1,dd+k))}
function dayDiff(a,b){const p=x=>{const[y,m,d]=x.split('-').map(Number);return Date.UTC(y,m-1,d)};return Math.round((p(b)-p(a))/864e5)}

/* ---------- options ---------- */
// look
let OPT=Object.assign({style:'workshop',bg:'',bgmove:true,ball:'steel',line:true},store.get('tilt-style-v1',{}));
// sound
let SO=Object.assign({sfx:true,music:true,vol:.4,mute:false},store.get('tilt-sound-v1',{}));
// how you play: ctl = tilt or finger; sens = how strongly a tilt pulls; hold = level is how you hold the phone, or lying flat
let PLAY=Object.assign({ctl:'tilt',sens:'normal',hold:'mine',vib:true,seenTut:false},store.get('tilt-play-v1',{}));
const saveOPT=()=>store.set('tilt-style-v1',OPT),saveSO=()=>store.set('tilt-sound-v1',SO),savePLAY=()=>store.set('tilt-play-v1',PLAY);

/* How big the phone's text setting makes text (1 = normal). */
function textScale(){
  const s=document.createElement('span');s.textContent='0';s.style.cssText='position:absolute;visibility:hidden;font:100px/1 Outfit,system-ui,sans-serif;white-space:nowrap';
  document.body.appendChild(s);const h=s.getBoundingClientRect().height;s.remove();
  return Math.max(1,Math.min(2.5,h/100||1));
}
