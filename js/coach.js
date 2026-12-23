/* Words: how each mode works, and the Learn to play lessons. */
const COACH=(()=>{
  const MODES={
    boards:{name:'Boards',short:'Boards',desc:'40 boards in five kinds of wood',
      rules:['Tilt the phone to roll the ball along the painted line to the star.','Finish without falling for three stars. One or two falls gives you two.','You can fall as often as you like. The next three boards are always open, so you can skip a hard one.']},
    daily:{name:'Daily Board',short:'Daily',desc:'A new board every day, same for everyone',
      rules:['Everyone gets the same board each day.','Your score is your time, and every fall adds 5 seconds.','Your first finish each day is the one that counts. Play days in a row to build a streak.']},
    endless:{name:'Three Balls',short:'Three Balls',desc:'New boards until the balls run out',
      rules:['Board after board, each a little harder.','A fall costs a ball. The game ends when you lose the last one.','Every five boards you finish, you get another ball.']},
    hunt:{name:'Bead Hunt',short:'Bead Hunt',desc:'Collect all you can in 60 seconds',
      rules:['Roll over the glass beads. A new one appears each time.','A fall takes 5 seconds off the clock.']},
    calm:{name:'Calm',short:'Calm',desc:'Mazes with no holes and no clock',
      rules:['No holes, so nothing can go wrong.','Pick up the beads if you like, and roll to the star for another maze.','Finish whenever you like from the pause menu.']}
  };
  const HOW=['However you’re holding the phone when a board starts, that’s level. Tap the round bubble at any time to set it again.','Small tilts are enough. Tip it back the other way to brake.','To play with a finger instead, change Steering under Style and sound. Then drag anywhere, and let go to level the board.','On a keyboard: arrows tilt, P pauses.'];
  const PARTS=['Brass rings save your place. After a fall you start again from the last one.','Felt slows the ball right down.','Red rubber posts bounce it away.','A button opens the gate with the same colour and dots.','Arrows show where the board slopes.','Trapdoors open and close. The rim blinks red just before one opens.'];
  /* shown on the first board of each wood */
  const NEW=['','Felt slows the ball. Rubber posts bounce it.','Roll over the button to open the gate.','The ball rolls the way the arrows point.','Trapdoors blink before they open. Wait, then cross.'];
  const B=(walls,holes,o)=>Object.assign({C:5,R:7,start:[5,5],goal:[45,65],walls,holes,felt:[],slopes:[],bumps:[],gates:[],marks:[],beads:[]},o);
  const W=[[0,20,40,20],[10,45,50,45]];
  const LESSONS=[
    {k:'roll',name:'Roll the ball',about:'Tilt gently to steer',board:B(W,[]),tip:'Tilt the phone a little to roll the ball. Follow the line to the star.',finger:'Drag anywhere to tilt the board. Follow the line to the star.'},
    {k:'holes',name:'Miss the holes',about:'Go slowly and brake in time',board:B(W,[[22,5,2.1],[34,13,2.1],[29,38,2.1],[17,27,2.1],[28,63,2.1]]),tip:'Keep out of the holes. Tilt back the other way to slow down.'},
    {k:'gate',name:'Open a gate',about:'Buttons and brass rings',board:B(W,[[22,14,2.1],[26,28,2.1],[34,60,2.1]],{gates:[{w:[0,45,10,45],b:[45,38]}],marks:[[5,30]]}),tip:'Roll over the red button to open the red gate. The brass ring saves your place.'}
  ];
  return{MODES,HOW,PARTS,NEW,LESSONS};
})();
if(typeof module!=='undefined')module.exports=COACH;
