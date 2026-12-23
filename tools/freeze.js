/* Picks the 40 boards and writes js/levels.js. For every place in the list it makes several boards, has the robot play each one
   with a steady hand (it must finish without a fall) and with shaky hands (to see how hard it is), and keeps the one that fits best.
   Run: node tools/freeze.js   (about half a minute; running it again gives the same boards) */
const TW=require('../js/engine.js'),fs=require('fs'),path=require('path');
const EX=[[],['felt','bump'],['gates'],['slopes'],['lids']],out=[],log=[];
for(let i=0;i<40;i++){
  const p=Math.floor(i/8),n=i%8,d=Math.min(1,p*.17+n*.045+(n===7?.05:0)),want=1+d*4.2; // each wood starts a little easier than the last one ended
  const f=p===0?[]:n<5?EX[p]:n===5?[...EX[p-1].slice(0,1),...EX[p]]:p>1&&n===6?[EX[1+(i%(p-1||1))][0],...EX[p]]:EX[p];
  let best=null;
  for(let t=0;t<9;t++){let B;const q=TW.rng(`plan${i}/${t}`);try{B=TW.make(`tw${i}/${t}`,TW.plan(d,q,[...new Set(f)]))}catch(e){continue}
    const L=TW.route(B),r=TW.risk(B,L);let falls=0,bad=0;for(let s=0;s<4;s++){const x=TW.robot(B,L,{shake:.045,lag:.12,pace:.8,seed:i+'s'+s,falls:12,max:200});falls+=x.falls;if(!x.done)bad++}if(bad)continue;
    const extra=B.gates.length+B.slopes.length+B.felt.length+B.bumps.length+B.holes.filter(h=>h.length>3).length;if(p&&!extra)continue;
    const score=Math.abs(r-want)+falls*.25*(1-d*.6)-Math.min(.6,B.secs*.03);if(!best||score<best.score)best={score,B,r,falls}}
  if(!best)throw Error('no board '+i);out.push(best.B);log.push(`${i+1}: d ${d.toFixed(2)} ${best.B.C}x${best.B.R} holes ${best.B.holes.length} robot ${best.B.secs}s risk ${best.r.toFixed(1)} shaky falls ${best.falls}/4 ${f}`);
}
fs.writeFileSync(path.join(__dirname,'../js/levels.js'),'/* The 40 boards, eight for each wood. Made by tools/freeze.js: do not edit by hand. */\nconst LEVELS=[\n'+out.map(b=>JSON.stringify(b)).join(',\n')+'\n];\nif(typeof module!==\'undefined\')module.exports=LEVELS;\n');
console.log(log.join('\n'));
