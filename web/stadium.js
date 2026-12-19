// The feet mark the distance. All six outfits use the same metre scale.
const metres=n=>Math.round(n).toLocaleString('en-US')+' מ׳'
const travel=(end,score,t)=>end-score*(1-raceEase(t))
const laneX=(i,n,width)=>58+(width-74)*(i+.5)/n
// Track camera looks over the shoulders, in the direction of decreasing y.
// All drawings use the same ground contact (0,0), including the powered rides.
// Keep the regular front portraits for the scoreboard and celebrations.
const rearArt=(()=>{
 const path=(d,fill='none',w=3.5,line='#16131b')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+w+'"/>'
 const cut=(d,fill)=>path(d,fill,0)
 const shine=d=>path(d,'none',3.3,'#fffde9')
 const oval=(x,y,rx,ry,c,w=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke-width="'+w+'"/>'
 const layer=(cls,art)=>'<g class="'+cls+'">'+art+'</g>'
 const at=(t,art)=>'<g transform="'+t+'">'+art+'</g>'
 const pair=art=>art+at('scale(-1 1)',art)
 const black='#16131b',milk='#fff9e3',lime='#bdff36'
 const bodies=[
  // Apple — leaf at the left, double lobe and the elastic of the shades
  path('M2 -82Q-22 -76 -28 -99Q-6 -102 2 -82Z','#5fd960')+path('M-16 -93L0 -82Q0 -97 10 -100','none',4)+
  path('M0 -83C-34 -101 -48 -63 -24 -35Q-14 -24 0 -30C27 -16 45 -74 23 -85Q13 -90 0 -83',lime)+
  cut('M-30 -60Q-20 -28 0 -39Q16 -31 30 -60Q21 -26 0 -32Q-23 -22 -30 -60','#66bf38')+
  path('M-32 -66Q0 -60 32 -66','none',6)+shine('M-24 -73Q-21 -82 -13 -81'),
  // Banana — the tail bends the other way when seen from behind
  path('M18 -85L21 -98L33 -95L29 -83C37 -36 6 -15 -36 -48L-33 -56Q2 -39 5 -67Q7 -81 18 -85Z','#ffe046')+
  cut('M-32 -49Q21 -23 26 -83Q26 -15 -32 -49','#f89221')+
  path('M-34 -50Q22 -27 20 -79','none',2.5,'#ac5b23')+path('M20 -92L21 -98L33 -95L31 -89Z','#76402a',2.5)+
  path('M-35 -46L-40 -51L-35 -58L-30 -54Z','#754527',2.3)+shine('M11 -65Q12 -73 16 -77'),
  // Uncut rind with dark, jagged stripes and a tied sweatband
  path('M-39 -59C-39 -100 38 -100 39 -60C41 -16 -40 -16 -39 -59Z','#78de68')+
  pair(cut('M-28 -78L-21 -81L-25 -69L-21 -65L-26 -53L-20 -51L-19 -37L-13 -31L-24 -36L-31 -49L-28 -54L-33 -61Z','#168a59'))+
  cut('M-6 -86L6 -86L3 -75L7 -67L2 -49L6 -33L-3 -30L-9 -49L-5 -67L-9 -72Z','#168a59')+
  path('M-38 -70Q0 -64 38 -70L39 -60Q-1 -54 -39 -60Z','#53ddff',3)+
  path('M14 -62Q26 -59 24 -41L18 -45L15 -58L7 -45L3 -49Z','#28a5e7',2.5)+shine('M-24 -76L-17 -80'),
  // Strawberry
  path('M-30 -59Q-31 -82 1 -82Q30 -82 30 -61C30 -46 9 -28 0 -26Q-24 -34 -30 -59Z','#ff4771')+
  cut('M-26 -58Q0 -16 27 -61Q21 -40 0 -29Q-19 -37 -26 -58','#db244a')+
  pair([-69,-58,-47].map((y,i)=>oval(-19+i*2,y,1.9,3.1,'#ffed89')).join(''))+
  path('M-24 -72L-33 -82L-16 -81L-18 -92L-6 -86L3 -98L9 -84L24 -90L21 -80L33 -79L18 -70L7 -74L-1 -65L-9 -74Z','#76dc42')+shine('M-22 -63L-21 -64'),
  // Pineapple
  path('M-16 -76L-35 -93L-18 -87L-25 -107L-7 -94L-2 -115L7 -96L25 -108L20 -88L36 -95L16 -74Z','#47ca78')+
  path('M-10 -78L-16 -92L-2 -82L11 -98L8 -82L19 -86L10 -72Z','#87e052',2.5)+
  path('M-28 -57Q-25 -82 0 -81Q25 -81 28 -57Q37 -24 0 -26Q-37 -24 -28 -57Z','#ffc237')+
  cut('M-27 -48Q0 -25 27 -48Q29 -27 0 -28Q-27 -27 -27 -48','#fa8429')+
  pair(path('M-25 -63L10 -29M-18 -74L24 -34M-3 -78L25 -50M-26 -45L-11 -31','none',2.4,'#a54e16'))+shine('M-19 -65L-15 -71'),
  // Kiwi
  path('M-32 -55Q-34 -74 -14 -80L-15 -85L-6 -83L0 -89L5 -84Q35 -82 33 -48L36 -45L31 -43C14 -17 -31 -24 -32 -55Z','#bb794e')+
  cut('M-30 -53Q1 -22 30 -54C26 -22 -26 -21 -30 -53','#78452d')+
  path('M-25 -53l3 5M-19 -71l6 -4M21 -51l-3 6M13 -74l5 4','none',2.4,'#613722')+
  path('M-32 -70Q0 -66 32 -70L34 -58Q0 -53 -34 -58Z','#9261ff')+
  path('M-19 -64L-46 -56L-34 -50L-39 -38L-17 -58Z','#8651f8',2.7)+shine('M-17 -64L-10 -63'),
  // Lemon
  path('M-3 -83Q-2 -106 21 -101Q19 -82 -3 -83Z','#6ecd42')+
  path('M-4 -87Q1 -94 8 -85C38 -78 38 -46 10 -31Q4 -17 -7 -29C-41 -42 -37 -78 -4 -87Z','#ffed35')+
  cut('M-27 -60Q-4 -20 28 -61Q23 -38 4 -32L0 -26L-4 -30Q-26 -40 -27 -60','#f3ad20')+
  path('M-30 -68Q-2 -64 29 -69','none',7,'#ff5c3b')+shine('M-19 -73L-13 -79')+pair(oval(21,-52,2,2,'#bf7d15')),
  // Avocado — dark pebbled skin and a lime rim
  path('M-22 -76C-17 -102 16 -101 21 -76C25 -62 39 -57 33 -39Q23 -19 -2 -25C-43 -25 -37 -53 -27 -65Z','#ade642')+
  path('M-17 -74C-14 -94 14 -94 16 -74Q18 -63 26 -56C46 -18 -46 -19 -25 -57Q-17 -68 -17 -74Z','#318753',2.6)+
  cut('M-27 -51Q-8 -27 27 -51Q20 -16 -18 -36Z','#22613c')+shine('M-12 -70L-8 -79')+
  pair(oval(19,-49,2.4,3.3,'#174b36')+oval(12,-62,2,2,'#64c564')+oval(14,-41,1.8,2,'#63b449')),
  // Coconut shell, rim and straw
  path('M-35 -72Q-37 -27 0 -27Q36 -28 35 -72Z','#b97448')+
  cut('M-32 -63Q-20 -29 30 -50Q23 -29 -2 -29Q-25 -29 -32 -63','#753d2a')+
  path('M-35 -72C-34 -92 35 -92 35 -72C35 -57 -33 -57 -35 -72Z',milk)+
  oval(0,-72,22,5,'#75ebdd',2)+path('M-14 -72L-21 -91 -34 -97 -31 -102 -17 -96 -8 -72Z','#ff716a',2.5)+
  path('M22 -78Q31 -97 43 -91Q36 -74 22 -78Z','#91dc45',2.8)+
  pair(path('M-27 -59l2 6M-20 -52l2 5M-16 -60l1 3','none',2.3,'#54291f')),
  // Cherries from behind, with one race number across the pair
  path('M-19 -62Q-16 -83 -6 -103Q15 -87 19 -61','none',6)+
  path('M-19 -62Q-16 -83 -6 -103Q15 -87 19 -61','none',2.4,'#8bc93f')+
  path('M-6 -101Q-22 -112 -38 -93Q-18 -89 -6 -101Z','#7fdf43')+
  [-1,1].map(a=>at('translate('+a*18+' '+(a===1?-51:-57)+')',
   oval(0,0,21,21,'#ff3654',3.5)+cut('M-19 1Q-2 20 19 -3Q14 19 0 19Q-16 17 -19 1','#b61542')+shine('M-14 -9l6 -6'))).join(''),
  // Orange with a turned leaf and citrus pores
  path('M-1 -82Q-14 -107 -34 -93Q-25 -77 -1 -82Z','#69d35b')+path('M0 -82L6 -98','none',5)+
  oval(0,-58,32,32,'#ff9824',3.6)+cut('M-29 -55Q-7 -26 29 -60Q29 -34 6 -29Q-21 -25 -29 -55','#f35a19')+
  pair(oval(23,-54,1.8,1.8,'#aa4211')+oval(19,-48,1.6,1.6,'#aa4211')+oval(18,-55,1.5,1.5,'#aa4211'))+shine('M-20 -69Q-18 -77 -8 -79'),
  // Cauliflower florets above the leafy collar
  path('M-32 -60Q-42 -73 -30 -80Q-30 -93 -15 -90Q-5 -109 9 -94Q25 -97 26 -84Q44 -78 33 -64Q43 -47 26 -43Q8 -27 -11 -40Q-37 -35 -32 -60Z','#fff1d3')+
  cut('M-33 -57Q-12 -42 3 -50Q16 -41 34 -59Q27 -18 -23 -40Z','#e6be80')+
  pair(path('M-27 -66Q-22 -77 -14 -73Q-15 -83 -6 -84M-25 -61Q-22 -56 -18 -57','none',2.4,'#b07843'))+
  path('M0 -28Q-37 -22 -42 -57Q-20 -55 -14 -43L-13 -54 0 -36Q20 -58 39 -53Q33 -21 0 -28Z','#59cb64')+
  pair(path('M-28 -45L-16 -38','none',2))
 ]
 // All equipment is constructed in the same rear projection as the runners.
 const tyre=path('M-11 -31Q0 -36 11 -31L12 -4Q12 4 0 4Q-12 4 -12 -4Z','#30263e')+
  path('M-7 -24L0 -20L7 -24M-7 -14L0 -10L7 -14M-7 -4L0 0L7 -4','none',3,'#857792')
 const flare=layer('burn',path('M-15 0Q-18 21 -6 30L-4 22L0 46Q16 28 14 0Z','#ff6424',2.6,'#fd7b2d')+
  cut('M-12 0L-8 19L-5 14L0 35L8 20L11 1Z','#ffe348')+cut('M-7 0L0 20L7 0Z',milk))
 const feather=path('M-8 -87Q-23 -114 -59 -112Q-57 -105 -50 -102L-59 -100Q-55 -91 -44 -91L-52 -86Q-45 -79 -36 -82L-40 -77Q-21 -70 -8 -87Z','#ffbe32',3.2)+
  cut('M-52 -108Q-28 -106 -14 -88Q-33 -101 -52 -108',milk)+path('M-33 -86L-43 -90M-25 -89L-42 -97','none',2.4,'#ce5421')
 const rigs=[
  ['sprint','',''],
  ['blades','',''],
  ['board',path('M-19 -78Q0 -99 19 -78L24 -2Q0 14 -24 -2Z','#3bcdf6')+
   path('M-13 -64H13L16 -6L0 -1L-16 -6Z','#2852af',3)+
   pair(path('M-21 -46L-33 -32L-31 -3L-19 -10Z','#48eeff')+shine('M-28 -31L-28 -21')),
   path('M-24 -8L0 -4L24 -8L20 2L0 7L-20 2Z','#242048')+shine('M-14 -1L0 2L14 -1')],
  ['bike',pair(path('M-32 -55L-46 -69L-51 -66L-46 -60L-30 -56L-18 -41L-33 -21L-24 -9H0V-46Z','#9656ff')+
    path('M-49 -56H-29L-13 -51','none',6)+path('M-50 -71L-40 -69L-44 -62L-53 -64Z','#adefff',3)),
   pair(path('M-17 -32L-33 -12L-21 -4L-10 -20Z','#6931bd')+oval(-27,-12,8,7,'#bea2ff',3)+oval(-27,-12,4,3,'#fff7ff',2))+
   tyre+path('M-26 -34L-15 -38H15L26 -34L15 -17H-15Z','#bb8bff')+
   path('M-17 -30H17L11 -23H-11Z','#ff3758',2.3)+shine('M-10 -28H7')],
  ['bird',pair(layer('pinion',feather))+
   path('M-10 -103L0 -117L10 -103Z','#ff8325')+path('M-15 -93Q-18 -110 0 -111Q18 -110 15 -93L22 -80L11 -69H-11L-22 -80Z','#ffda42')+
   path('M-8 -95L0 -90L8 -95M-10 -86L0 -81L10 -86','none',3,'#f4931f')+
   path('M-11 -85L-17 -62L-6 -66L0 -57L6 -66L17 -62L11 -85Z','#ff9b24'),
   pair(path('M-12 -79Q-31 -75 -28 -56','none',4.8)+path('M-33 -53Q-35 -64 -19 -61L-21 -53L-25 -56L-28 -51Z','#ffb72d',2.5))],
  ['rocket',path('M0 -115Q38 -81 22 -19L-22 -19Q-38 -81 0 -115Z',milk)+
    path('M-18 -89Q-14 -102 0 -115Q14 -102 18 -89Q0 -94 -18 -89Z',lime)+
    path('M-21 -63C-21 -89 21 -89 21 -63L18 -35H-18Z','#5753ad',3)+
    pair(path('M-21 -56Q-47 -38 -45 -3L-19 -14Z','#ff3657')+shine('M-33 -33L-38 -23')),
   flare+path('M-15 -16H15L20 0H-20Z','#44327c')+path('M-24 -27L-21 -11H21L24 -27Q0 -16 -24 -27Z','#d9d6ff')+
   path('M-11 -8H11','none',3.5,'#77f5ff')+pair(path('M-19 -25L-17 -13','none',2.4))]
 ]
 function render(p){
  const k=p.result.score?p.result.rank:-1,fruit=validFruit(p.fruit),rig=rigs[k]||['rest','','']
  const stripe='hsl('+((78+validTone(p.tone))%360)+' 91% 62%)'
  const number=String(Number(p.id)||0).padStart(2,'0')
  const plates=path('M-13 -58H13L12 -37H-12Z',milk,2.6)+
   '<text x="0" y="-41" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-style="italic" font-weight="1000" fill="'+black+'" stroke="none">'+number+'</text>'
  const boot=path('M-10 -35Q-19 -27 -15 -12','none',7)+
   path('M-23 -17Q-14 -22 -7 -16L-6 -5Q-7 1 -16 0Q-24 0 -24 -5Z',milk,3)+
   path('M-24 -10L-6 -10L-7 -3Q-14 3 -23 -3Z',stripe,2.6)+
   (k===1?path('M-24 -1H-6','none',4)+oval(-21,2,3.6,4,'#91ec41',2)+oval(-9,2,3.6,4,'#91ec41',2):'')
  const hand=path('M-19 -51Q-44 -54 -40 -38','none',6.6)+path('M-45 -45Q-35 -48 -34 -42L-29 -40Q-26 -36 -32 -35Q-33 -27 -42 -28Q-51 -30 -45 -45Z',milk,3)+path('M-46 -43L-35 -41','none',3,stripe)
  const arms=pair(layer('fist',k===3?at('translate(-1 -18)',hand):hand))
  const legs=pair(layer('stride',k===3?at('translate(-10 -12)',boot):boot))
  const scale=[1,.99,.92,.86,.77,.86][k]||1
  const rider=at('translate(0 '+([0,-2,-6,-5,-3,-8][k]||0)+') scale('+scale+')',
   legs+arms+layer('jersey',(p.look?dressArt(bodies[fruit],fruit,p.look,true):bodies[fruit])+(fruit===1?at('translate(9 1) scale(.85)',plates):plates)))
  return '<svg class="rear '+rig[0]+'" viewBox="-60 -122 120 132" fill="none" stroke="'+black+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
   layer('ground',oval(0,-2,30,7,'#39162469'))+layer('vehicle',rig[1]+rider+rig[2])+'</svg>'
 }
 return {render,bodies,rigs}
})()
const rides=rearArt.rigs
// One clock for the distance, feet, foreshortened arms, flight and wake.
// Poses are sampled, not integrated. A late join sees exactly the current pose.
const raceEase=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u)}
function trackPuppet(el,p,leader){
 const get=sel=>el.querySelector(sel),all=sel=>[...el.querySelectorAll(sel)]
 const vehicle=get('.vehicle'),legs=all('.stride'),fists=all('.fist'),body=get('.jersey'),shadow=get('.ground')
 const wings=all('.pinion'),burn=get('.burn'),k=p.result.rank
 const put=(node,t)=>node.setAttribute('transform',t)
 const pivot=(a,x,y)=>'rotate('+a+' '+x+' '+y+')'
 const lift=h=>'translate(0 '+h+') '
 const size=(x,y)=>'scale('+x+' '+y+')'
 const period=[.36,.41,.48,.32,.38,.34,.36,.43,.41,.32,.34,.44][p.fruit]||.36
 return (t,energy,charge,land)=>{
  if(!p.result.score)return
  const phase=t*.5+raceEase(t)*.5
  const wave=2*Math.PI*(phase*2.6/period+p.id*.17)
  const victory=(leader||k===5)?raceEase((t-.84)/.16):0
  const stride=Math.sin(wave)*energy
  const bounce=energy*(1-Math.cos(2*wave))*.5
  let air=[4*bounce,2*bounce,7*energy+2*stride,bounce,9*energy+3*stride,9*energy+bounce][k]||0
  air+=land*4
  put(vehicle,lift(-air)+size(1+.06*charge-.04*land,1-.1*charge+.035*land))
  put(shadow,size(1-air*.017,1-air*.026))
  put(body,pivot((k<=1?4:2)*stride,0,-44))
  for(let i=0;i<2;i++){
   const foot=i?-stride:stride,back=Math.max(0,foot),front=Math.max(0,-foot)
   if(k===0){
    // Rear heel lifts, opposite glove swings back as the planted shoe pushes.
    put(legs[i],lift(-front*12+back*5)+pivot(11*foot,-12,-28)+size(1+.09*back,1-.12*front))
    put(fists[i],pivot(31*foot,-24,-51)+lift(2*foot))
   }else if(k===1){
    put(legs[i],pivot(23*back,-13,-29)+lift(-9*front))
    put(fists[i],pivot(22*foot,-24,-51))
   }else if(k===2||k===5){
    put(fists[i],pivot((k===2?43:17)*energy+foot*7,-23,-48))
   }else if(k===4){
    put(legs[i],pivot(8*foot,-12,-29))
    put(wings[i],pivot(energy*(27*Math.sin(wave)-5),-9,-88))
   }
   if(victory){
    // The winning rider raises a glove without ever turning towards the camera.
    if(k===3){
     if(i===0)put(fists[i],pivot(victory*53,-24,-66))
    }else if(k!==4)put(fists[i],pivot(victory*88+foot*16,-24,-51))
   }
  }
  if(burn)put(burn,size(.8+energy*.28,.19+energy*(.89+.16*Math.sin(wave*4))))
 }
}
// One viewport-sized effects layer, independent of course length and room size.
// Downward motion is relative to the racers. Markings stay fixed in the world.
function wakePainter(canvas){
 const ctx=canvas.getContext('2d')
 const palette=['#fff4cf','#b8ff35','#5ff6ff','#b586ff','#ffcc35','#ceff39']
 const pi=Math.PI,tau=2*pi
 function resize(w,h){
  if(!ctx)return
  const ratio=Math.min(2,window.devicePixelRatio||1)
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  canvas.style.width=w+'px';canvas.style.height=h+'px'
  ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 function clear(left,top){
  if(!ctx)return
  canvas.style.transform='translate3d('+left+'px,'+top+'px,0)'
  ctx.clearRect(0,0,canvas.width,canvas.height)
 }
 function ray(x,y,end,w,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+w,y);ctx.lineTo(x,end);ctx.fill()
 }
 function fleck(x,y,r,c){
  ctx.fillStyle=c;ctx.beginPath()
  for(let j=0;j<8;j++){
   const a=j*pi/4,v=j%2?r*.31:r
   ctx.lineTo(x+Math.cos(a)*v,y+Math.sin(a)*v*1.3)
  }
  ctx.closePath();ctx.fill()
 }
 function ring(w,h,color,alpha){
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.globalAlpha=alpha
  ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,tau);ctx.stroke()
 }
 function draw(k,x,y,w,t,energy,land,id){
  if(!ctx||k<0||(!energy&&!land))return
  const color=palette[k],clock=t*2.6+id*.613
  ctx.save();ctx.translate(x,y);ctx.scale(w/120,w/120)
  // A brief touchdown ripple and a fan of sparks at the real finishing point.
  if(land>0){
   const age=Math.max(0,(t-.86)/.14)
   ring(12+age*44,6+age*17,color,(1-age)*.89)
   ctx.globalAlpha=land
   for(let j=0;j<6+k*2;j++){
    const a=tau*j/(6+k*2)
    fleck(Math.sin(a)*(17+age*38),Math.cos(a)*age*27-12*land,3+k*.54,j%2?'#fffcd3':color)
   }
  }
  if(energy>.015){
   const len=(55+22*k)*energy
   ctx.globalAlpha=.58*energy
   const glow=ctx.createRadialGradient(0,4,1,0,4,51)
   glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
   ctx.fillStyle=glow;ctx.fillRect(-52,-47,104,104)
   if(k===5){
    // Triple contrail and expanding exhaust ripples
    const plume=['#ff4588','#ffad28','#fff648','#beff39','#5eeaff']
    for(let i=-2;i<=2;i++){
     ctx.globalAlpha=energy*.9
     ray(i*6,0,len*(1-.15*Math.abs(i)),6,plume[i+2])
    }
    const age=(clock*3.7)%1
    ctx.save();ctx.translate(0,4+age*len*.64);ring(8+age*33,3+8*age,'#fffbc1',energy*(1-age));ctx.restore()
   }
   if(k===3){
    // Tyre mark and violet electrical arcs behind both exhausts
    ctx.globalAlpha=.36*energy;ray(0,0,len,11,'#3c2039')
    for(const side of [-1,1]){
     ctx.globalAlpha=.94*energy;ray(27*side,-10,len*.65,7,color)
     ctx.beginPath();ctx.moveTo(27*side,-8)
     for(let j=1;j<=7;j++)ctx.lineTo(side*(25+9*Math.cos(j*8+Math.floor(clock*20))),len*.11*j)
     ctx.strokeStyle='#9541ff';ctx.lineWidth=6;ctx.stroke()
     ctx.strokeStyle='#fff5ff';ctx.lineWidth=2.4;ctx.stroke()
    }
   }
   if(k===1||k===2||k===4){
    for(const side of [-1,1]){
     const source=k===4?41:k===2?22:15
     ctx.globalAlpha=.85*energy
     ray(side*source,k===4?-67:-1,len, k===2?10:4,color)
     ray(side*source,k===4?-67:-1,len*.68,2,'white')
    }
   }
   // Seeded droplet paths keep the scene stable between frames.
   for(let j=0;j<8+k*2;j++){
    const age=(j*.618+clock*(k===4?1.5:2.35))%1
    const sign=j%2?1:-1,px=sign*(10+((j*31)%19)+age*16),py=len*age
    ctx.globalAlpha=energy*(1-age*age)
    if(k===0){
     ctx.fillStyle=j%2?'#ffebc6':'#fff8e3';ctx.beginPath()
     ctx.arc(px*.76,py,3+age*8,0,tau);ctx.fill()
    }else if(k===4&&j%3===0){
     ctx.save();ctx.translate(px,py-33);ctx.rotate(.5*Math.sin(j+clock*8))
     ctx.fillStyle='#ffe548';ctx.beginPath();ctx.ellipse(0,0,4,10,0,0,tau);ctx.fill()
     ctx.fillStyle='#fff';ctx.fillRect(-1,-7,2,20);ctx.restore()
    }else if(k>=2&&j%3!==1)fleck(px,py,3+2*Math.sin(j+clock*14),j%2?color:'#fff')
    else ray(px,py,py+16,2,j%3?'#fff':color)
   }
   if(k>=2){
    for(let j=0;j<6;j++){
     const py=((j*.618+clock*2)%1)*195-114
     ctx.globalAlpha=energy*.65;ray((j%2?1:-1)*(47+(j*7)%12),py,py+27,1.55,'#fff')
    }
   }
  }
  ctx.restore()
 }
 return {resize,clear,draw}
}

// The share of earlier rounds that gave the same answer, after the reveal.
function shareLabel(a){
 const of=Number(a?.share?.of),pct=Number(a?.share?.pct)
 if(!a?.score||!Number.isInteger(of)||of<100||!Number.isInteger(pct)||pct<0||pct>100)return ''
 return '<small class="answer-share"><bdi dir="ltr">'+(pct?pct:'&lt;1')+'%</bdi> מהתשובות</small>'
}
function climbRow(p,board,r,selected){
 const a=p.result,place=1+board.findIndex(x=>x.total===p.total)
 const word=a.cancelled?.length?a.cancelled[0]+' · כפילות':a.word
 return '<button data-follow="'+p.id+'" aria-pressed="'+(selected===p.id)+'" class="climb-row" style="--prize:'+(colors[a.rank]||'#ddd')+'"><span class="pos">'+place+'</span>'+laneTag(p.fruit,p.tone,p.look)+
 '<span class="climb-name"><strong>'+(r.teams?teamMark(p.team):'')+labelName(p.name)+(p.id===r.me?' · אני':'')+'</strong><small>'+esc(word)+'</small>'+shareLabel(a)+'</span>'+
 '<span class="earned">'+(a.score?rank(a.rank):'')+'<small dir="ltr">+'+racePoints(a.score)+'</small></span><b class="running-total">'+racePoints(p.total)+'</b></button>'
}
function climbRunner(p,r){
 const {rank:k}=p.result
 return '<div class="rail'+(r.me===p.id?' mine':'')+'"><div class="sprinter grade'+k+'" style="--prize:'+(colors[k]||'#fffdf1')+'">'+
 '<div class="ride">'+rearArt.render(p)+'</div>'+
 '<div class="bib" dir="rtl">'+labelName(p.name)+'<b></b></div></div></div>'
}
function localLanes(players,me){
 if(!me||players.length<3)return players.slice()
 // Lock in adjacent places at the finish. Nobody switches lanes mid-run.
 const order=players.slice().sort((a,b)=>b.total-a.total||a.id-b.id)
 const i=order.indexOf(me)
 return [order[i-1]||order[2],me,order[i+1]||order[i-2]]
}
function trackLens(players,mine,height,width,base){
 // Both ends of every trajectory must fit. With the shared easing curve
 // every intermediate gap lies between those two bounds as well.
 const above=Math.ceil(width*1.12)+59,below=Math.ceil(width*.14)+12
 let front=0,back=0
 for(const p of players){
  const end=p.total-mine.total,start=end-p.result.score+mine.result.score
  front=Math.max(front,start,end)
  back=Math.max(back,-start,-end)
 }
 const scale=Math.min(base,Math.max(1,height-above-below)/Math.max(1,front+back))
 const low=above+front*scale,high=height-below-back*scale
 return {scale,low,high}
}
function tickStep(scale){
 const base=10**Math.floor(Math.log10(54/scale))
 return [1,2,5,10].find(n=>n*base*scale>=54)*base
}
// Compare the same rounded metres shown over each runner. A tie for first
// stays a tie until a runner actually pulls ahead on the course.
function lanePlaces(values){
 const sorted=values.slice().sort((a,b)=>b-a)
 return values.map(m=>sorted.indexOf(m)+1)
}
function liveStanding(players,metresNow,self){
 const current=metresNow[self]
 let first=self,next=-Infinity,place=1
 for(let i=0;i<players.length;i++){
  if(i===self)continue
  if(metresNow[i]>current)place++
  if(metresNow[i]>metresNow[first])first=i
  next=Math.max(next,metresNow[i])
 }
 return {place,first:players[first],current,margin:next===-Infinity?0:current-next}
}
function showClimb(r){
 const field=shownPlayers(r),board=[...field].sort((a,b)=>b.total-a.total)
 const players=localLanes(field,net.display?null:field.find(p=>p.id===r.me))
 if(!players.length)return show(tag('המרוץ הסתיים')+btn('סגירת התצוגה','exit','x'))
 const leading=board[0],mine=players.find(p=>p.id===r.me)||leading,n=players.length
 const locked=!net.display
 let focus=mine,follow=true
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const course='<div class="course"><div class="mount'+(locked?' locked':'')+'" dir="ltr" tabindex="'+(locked?'-1':'0')+'" role="region" aria-label="'+(locked?'המסלול שלי':'מסלול המרוץ · אפשר לגלול למעלה ולצדדים')+'">'+
 '<div class="runway" aria-hidden="true" style="min-width:'+(locked?0:74+n*92)+'px"><div class="tarmac">'+players.map(p=>climbRunner(p,r)).join('')+'</div><div class="start-stripe"></div><canvas class="track-vfx"></canvas></div></div><div aria-hidden="true" class="ruler"></div>'+(!locked&&n===2?'<button hidden class="far-runner"></button>':'')+'</div>'
 const mineDetail=mine.result.score?'<div class="own-gain" style="--accent:'+colors[mine.result.rank]+'">'+rank(mine.result.rank)+'<bdi>+'+racePoints(mine.result.score)+'</bdi></div>':''
 const nav=locked?'<div class="cam-stats"><div><span id="track-place"></span><b id="track-metres"></b></div>'+mineDetail+'<div><span>'+icon('trophy')+' <bdi id="track-first"></bdi></span><b id="track-gap"></b></div></div>':'<div class="cam-nav"><span>'+n+' רצים</span><button data-follow="'+leading.id+'">'+icon('trophy')+' למוביל</button></div>'
 const showcase=p=>{
  const a=p.result
  return '<div class="highlight" style="--prize:'+(colors[a.rank]||'#bcaaff')+'">'+actor(p.fruit,a.rank===5?'ultimate':a.score?'win':'loss','medalist',p.tone,p.look)+'<div>'+(a.score?rank(a.rank):labelName(p.name))+'<strong>'+esc(a.word)+'</strong><span>'+(a.score?'<bdi>+'+racePoints(a.score)+'</bdi> · '+racePoints(100*(a.rank+1))+' בסיס'+(a.ageBonus?' + '+racePoints(a.ageBonus)+' ותק':'')+' + '+racePoints(a.speed)+' מהירות':'אפס מטרים בסיבוב')+'</span></div></div>'
 }
 const order='<div class="race-card"><div class="sheet-head"><b>דירוג מצטבר</b><button data-act="ladder">סולם הדרגות '+icon('trophy')+'</button></div><div class="race-list">'+board.map(p=>climbRow(p,board,r,focus.id)).join('')+'</div><small class="follow-help">'+(locked?'המצלמה נשארת עליך · לחצו על שם לפרטים':'לחצו על שם כדי לעבור לנתיב שלו')+'</small>'+(field.length<=3?'<div id="medal">'+showcase(mine)+'</div>':'')+'<div id="race-buttons">'+onlineRaceButtons()+'</div></div>'
 show('<div class="climb" style="--lanes:'+n+'"><div class="climb-head"><span>שאלה <bdi dir="ltr">'+r.number+' / '+(r.length||'∞')+'</bdi></span><h2>'+esc(game.topic.main||game.topic.prompt)+'</h2></div><div class="race-grid"><div class="map-wrap">'+course+nav+'</div>'+order+'</div></div>','#bcaaff')
 scorePlayer.scene(true)
 const viewport=$('.mount'),world=$('.runway'),ruler=$('.ruler')
 const nodes=[...world.querySelectorAll('.sprinter')],digits=nodes.map(el=>el.querySelector('.bib b'))
 const far=$('.far-runner')
 const fx=wakePainter(world.querySelector('.track-vfx'))
 const pose=nodes.map((el,i)=>trackPuppet(el,players[i],players[i].total===leading.total))
 let geometry=[],vw,vh
 const distances=[],metreLabels=[],self=field.indexOf(mine)
 // DOM order is the final accessible order. During motion only the visual
 // order changes, keeping the active button focused when two runners pass.
 const rows=field.map(p=>{
  const row=$('.climb-row[data-follow="'+p.id+'"]')
  return {row,pos:row.querySelector('.pos'),total:row.querySelector('.running-total')}
 })
 const stats=locked?['#track-place','#track-metres','#track-first','#track-gap'].map(id=>$(id)):null
 function trackStats(){
  const places=lanePlaces(metreLabels)
  for(let i=0;i<field.length;i++){
   const item=rows[i]
   if(item.place!==places[i]){
    item.place=places[i]
    item.pos.textContent=item.place
    item.row.style.order=item.place
   }
  }
  if(!stats)return
  const {place,first,current,margin}=liveStanding(field,metreLabels,self)
  const gap=field.length===1?'במסלול':margin===0?'בתיקו':margin>0?'יתרון '+metres(margin):metres(-margin)+' לפסגה'
  const labels=['מקום '+place+' מתוך '+field.length,racePoints(current),first===mine?'בפסגה':first.name,gap]
  stats.forEach((node,i)=>{if(node.textContent!==labels[i])node.textContent=labels[i]})
 }
 const marker=Array.from({length:20},()=>ruler.appendChild(document.createElement('b')))
 const x=p=>geometry[players.indexOf(p)].x
 let scale,zero,lens,step,progress=0,deadline=game.raceAt+2600
 const y=m=>zero-scale*m
 const here=p=>travel(p.total,p.result.score,progress)
 function paintRuler(){
  const top=viewport.scrollTop
  const start=Math.max(0,Math.floor((zero-top-viewport.clientHeight)/(step*scale)))
  if(far){
   const peer=players.find(p=>p.id!==focus.id)
   const at=y(here(peer))-top
   const above=at<geometry[players.indexOf(peer)].w+42
   far.hidden=!(above||at>viewport.clientHeight+14)
   if(!far.hidden){
    far.classList.toggle('below',!above)
    far.classList.toggle('peer-left',peer===players[0])
    far.dataset.follow=peer.id
    const label=(above?'↑ ':'↓ ')+(vw>425?peer.name+' · ':'')+metres(here(peer))
    if(far.textContent!==label)far.textContent=label
   }
  }
  marker.forEach((el,i)=>{
   const m=(start+i)*step
   el.style.transform='translateY('+Math.round(y(m)-top)+'px)'
   if(el.dataset.m!==String(m)){el.dataset.m=m;el.textContent=m?(vw<480?String(m):metres(m)):'זינוק'}
  })
 }
 function camera(smooth=false){
  const distance=here(focus),high=viewport.clientHeight
  if(locked){
   const target=Math.min(lens.high,Math.max(lens.low,high*(.7-.05*Math.sin(progress*Math.PI))))
   viewport.scrollTo({left:0,top:y(distance)-target,behavior:'instant'})
   return
  }
  const dy=n===2?scale*(here(players[0]===focus?players[1]:players[0])-distance):0
  const target=Math.max(Math.min(geometry[players.indexOf(focus)].w+69,high*.80),high*.69+(Math.abs(dy)<high*.47?dy*.48:0))
  viewport.scrollTo({left:x(focus)-(viewport.clientWidth+52)/2,top:y(distance)-target,behavior:smooth&&!reduced?'smooth':'instant'})
 }
 function layout(){
  const h=vh=viewport.clientHeight
  vw=viewport.clientWidth
  world.style.setProperty('--limit',Math.max(42,Math.min(132,h*.34))+'px')
  fx.resize(vw,vh)
  scale=Math.min(.98,Math.max(.35,(h-145)/460))
  if(locked){
   lens=trackLens(players,mine,h,Math.max(...nodes.map(el=>el.offsetWidth)),scale)
   scale=lens.scale
  }
  step=tickStep(scale)
  // Limit the empty stretch of track behind very long-running rooms.
  const height=Math.ceil(Math.min(4000000,leading.total*scale+2*h))
  zero=h+leading.total*scale
  world.style.height=height+'px'
  world.style.setProperty('--unit',(scale*step)+'px')
  world.style.setProperty('--start',zero+'px')
  $('.start-stripe').hidden=zero>height
  const origin=world.getBoundingClientRect().left
  geometry=nodes.map(node=>{
   const rect=node.parentNode.getBoundingClientRect()
   return {x:rect.left-origin+rect.width/2,w:node.offsetWidth}
  })
  paint()
 }
 function paint(){
  const t=progress
  const energy=Math.min(1,t*7,(1-t)*6)
  const landing=t>.86&&t<1?Math.sin((t-.86)*Math.PI/.14):0
  const charge=t<.1?Math.sin(t*10*Math.PI):0
  field.forEach((p,i)=>{
   const v=Math.round(here(p))
   metreLabels[i]=v
   if(rows[i].m!==v){
    rows[i].m=v
    rows[i].total.textContent=racePoints(v)
   }
  })
  players.forEach((p,i)=>{
   const d=here(p),label=metres(d)
   distances[i]=y(d)
   nodes[i].style.transform='translate3d(-50%,'+distances[i]+'px,0)'
   if(digits[i].textContent!==label)digits[i].textContent=label
  })
  trackStats()
  if(follow)camera()
  const left=viewport.scrollLeft,top=viewport.scrollTop
  fx.clear(left,top)
  for(let i=0;i<n;i++){
   const {x:cx,w}=geometry[i],dx=cx-left,dy=distances[i]-top
   const result=players[i].result
   if(!result.score)continue
   // Park every puppet on arrival, even outside the spectator's current view.
   if(t<1&&(dx<-w||dx>vw+w||dy<-200||dy>vh+w+50))continue
   pose[i](t,energy,charge,landing)
   if(!reduced)fx.draw(result.rank,dx,dy,w,t,energy,landing,players[i].id)
  }
  paintRuler()
 }
 const manual=()=>{if(!locked)follow=false}
 for(const event of ['wheel','pointerdown','keydown','touchstart'])viewport.addEventListener(event,manual,{passive:true})
 if(!locked)viewport.addEventListener('scroll',paintRuler,{passive:true})
 $('.climb').addEventListener('click',e=>{
  const el=e.target.closest('[data-follow]')
  if(!el)return
  const picked=field.find(p=>p.id===Number(el.dataset.follow))
  if(!picked)return
  if(locked){
   modal(labelName(picked.name),'<p>מקום '+(1+board.findIndex(p=>p.total===picked.total))+' · '+racePoints(picked.total)+' נק׳ · '+metres(picked.total)+'</p>'+showcase(picked)+btn('חזרה למרוץ','close','check'))
   return
  }
  focus=picked;follow=true
  for(const row of document.querySelectorAll('.climb-row'))row.setAttribute('aria-pressed',row.dataset.follow===el.dataset.follow?'true':'false')
  if($('#medal'))$('#medal').innerHTML=showcase(focus)
  const row=$('.climb-row[aria-pressed=true]')
  const list=$('.race-list')
  list.scrollTop=row.offsetTop-(list.clientHeight-row.clientHeight)/2
  camera(progress===1)
 })
 const size=new ResizeObserver(()=>{if(!viewport.isConnected)size.disconnect();else layout()})
 size.observe(viewport)
 function animate(){
  if(!viewport.isConnected)return
  const now=performance.now()
  progress=reduced?1:Math.min(1,Math.max(0,1-(deadline-now)/2600))
  paint()
  if(progress<1){frame=requestAnimationFrame(animate);return}
  if(locked&&mine.result.score>0&&mine.result.rank>=3&&now<deadline+650){
   celebrateRank(r,mine,viewport.parentNode,reduced)
  }
 }
 drawReviewTimer();beat=setInterval(drawReviewTimer,150)
 if(!reduced&&performance.now()<deadline){
  const k=mine.result.rank
  play(k>=0?[392,523,659]:[290,210],.11)
 }
 const selected=$('.climb-row[aria-pressed=true]')
 const list=$('.race-list')
 if(!locked&&list&&selected)list.scrollTop=selected.offsetTop-(list.clientHeight-selected.clientHeight)/2
 layout();animate()
}

// Announce only the viewer's confirmed, non-cancelled reward. A roster
// change can repaint the same result without issuing a second fanfare.
function celebrateRank(r,p,course,reduced){
 if(net.cheered===r.turn||document.hidden)return
 net.cheered=r.turn
 const {rank:k,score,word}=p.result
 const banner=document.createElement('div')
 banner.className='rank-flash level-'+k
 banner.setAttribute('role','status')
 banner.style.setProperty('--prize',colors[k])
 banner.innerHTML='<div class="rank-halo"></div><div class="rank-stamp"><span dir="ltr">'+icon(k)+ranks[k]+
  '</span><strong><bdi>'+esc(word)+'</bdi><bdi dir="ltr">+'+racePoints(score)+'</bdi></strong></div>'
 course.append(banner)
 if(!reduced){
  const stamp=banner.querySelector('.rank-stamp')
  stamp.animate([
   {opacity:0,transform:'rotate(-12deg) scale(.42)'},
   {opacity:1,transform:'rotate(2deg) scale(1.05)',offset:.16},
   {transform:'rotate(-4deg) scale(.96)',offset:.26},
   {opacity:1,transform:'rotate(-3deg) scale(1)',offset:.82},
   {opacity:0,transform:'translateY(-25%) rotate(-3deg) scale(.96)'}
  ],{duration:1550,easing:'ease-out',fill:'both'})
 }
 playReward(k)
 setTimeout(()=>banner.remove(),1550)
}
