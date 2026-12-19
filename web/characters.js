// Drawing coordinates use the centre of the runner's feet as the origin.
// Timing here is for posing only. No character data is read by scoring.
const cast=[
 // name, role, accent, stride, bounce, tilt, attitude, ultimate, signature
 ['Apple','הכוכב הראשי','#bffa36',37,7,6,4,'orbit','ניצוץ כוכבים'],
 ['Banana','המצחיקן','#ffdc39',43,11,13,-13,'tumble','סלטה כפולה'],
 ['Watermelon','הגדול והכבד','#ff685d',50,4,4,2,'quake','רעידת אדמה'],
 ['Strawberry','הקטנה והזריזה','#ff527e',29,9,15,8,'dash','זינוק ברק'],
 ['Pineapple','השחצן','#ffb52c',40,7,-3,-7,'crown','הכתרה'],
 ['Kiwi','המסתורי','#88db86',34,5,14,-4,'blink','היעלמות'],
 ['Lemon','העצבני','#f6f036',31,8,18,11,'zap','סערת ברקים'],
 ['Avocado','האדיש','#9ce46a',47,4,-5,-9,'float','ריחוף'],
 ['Coconut','גולש הגלים','#e9b580',41,5,8,-6,'surfRide','גל ענק'],
 ['Cherries','צמד מנצח','#ff5770',32,8,10,4,'twinHop','קפיצה כפולה'],
 ['Orange','סוחט מהירות','#ffa02d',34,9,10,7,'citrusSpin','סחרור כתום'],
 ['Cauliflower','ראש בעננים','#fef2ca',44,6,-4,-6,'cloudPuff','ענן ניצחון']
]
const poses=['idle','run','win','loss','wrong','ultimate']
const poseLabels=['בהמתנה','ריצה','ניצחון','הפסד','טעות','ULTIMATE']
const fruitData=i=>cast[validFruit(i)]
const ink='#151412',ivory='#fffdf4'
// Swap pigment on the fruit itself, leaving the facial art, running bib,
// outline and identity of each fruit intact. The rear kit sits below the bib.
const racePaint=[null,['#ff615b','#be294b'],['#51d8ff','#2388ed'],['#ff9fda','#e145a0'],['#84f7cb','#14ac86'],['#c49bff','#8053ee'],['#ffba4a','#f36429'],['#fff6d0','#f4b642'],['#ff9575','#ed4a61'],['#7371e5','#3f3887'],['#14e7dd','#087d91'],['#ffce32','#d36a0a']]
const pigment=[
 ['c0fa34 bdff36','71cf41 66bf38'],['ffdf39 ffe046','ffb327 f89221'],
 ['ff5752 78de68','36c86b 168a59'],['ff4775 ff4771','d62960 db244a'],
 ['ffc539 ffc237','fa8429'],['b5ed58 bb794e','aa724d 78452d'],
 ['fcf13c ffed35','ffbc2a f3ad20'],['c2f478 ade642','378356 318753'],
 ['b97448','753d2a'],['ff3654','b61542'],['ff9824','f35a19'],['fff1d3','e6be80']
].map(row=>row.map(s=>s.split(' ')))
function dressArt(art,id,look,back=false){
 if(!look)return art
 const [,color,hat,kit]=unpackLook(id,look)
 const paint=racePaint[color],skin=pigment[id]
 if(paint)art=art.replace(/fill="#([a-f0-9]{6})"/g,(tag,c)=>skin[0].includes(c)?'fill="'+paint[0]+'"':skin[1].includes(c)?'fill="'+paint[1]+'"':tag)
 const x=back?[0,18,0,0,0,0,0,0,0,0,0,0][id]:[0,-10,0,0,1,0,-1,0,0,0,0,0][id]
 const y=(back?[-78,-79,-78,-76,-76,-78,-78,-85,-79,-68,-79,-84]:[-55,-64,-60,-54,-58,-57,-59,-64,-59,-51,-61,-66])[id]
 const scale=[1,.72,1.13,.83,.93,.96,1,.73,1.06,1.08,1.04,1.12][id]
 const svg=(d,c='none',w=3)=>'<path d="'+d+'" fill="'+c+'" stroke-width="'+w+'"/>'
 const group=(trans,d)=>'<g transform="'+trans+'" stroke="#151412" stroke-linejoin="round" stroke-linecap="round">'+d+'</g>'
 const light='#fffdf2',dark='#1a1720',blue='#39d4ff',hot='#ff4a60',gold='#ffd849'
 let top='',clothes=''
 if(hat===1)top=svg('M-26 -3Q0 -8 26 -3L27 4Q0 0 -27 5Z',hot)+svg('M-19 -2L-9 -3 -13 1 -22 2Z',light,0)+(back?svg('M16 1L34 10 24 11 26 21 12 3Z',hot):'')
 if(hat===2)top=svg('M-25 1Q-25 -23 -1 -24Q24 -26 27 0Q5 -4 -25 1Z',blue)+svg('M-2 -23Q11 -17 11 -2','none',2)+
  (back?svg('M-10 -3Q0 -17 10 -3L10 0H-10Z',dark)+svg('M-10 -2H10V2H-10Z',gold,1.8):svg('M-25 0Q18 -8 42 1L36 6Q11 2 -25 5Z',blue)+svg('M-10 -17L-1 -18 -6 -12 0 -12 -13 -5 -9 -11 -15 -11Z',gold,1.5))
 if(hat===3)top=svg('M-31 14C-36 -30 36 -30 31 14','none',9)+
  [-1,1].map(a=>group('scale('+a+' 1)',svg('M25 1Q38 -4 38 7V19Q33 28 25 20Z','#9961ff')+svg('M32 5V17','none',2))).join('')+
  '<path d="M-23 -8Q-5 -23 19 -11" fill="none" stroke="#bfa6ff" stroke-width="3"/>'
 if(hat===4)top=svg('M-25 0L-27 -21 -13 -12 -1 -29 11 -12 26 -23 23 0Z',gold)+svg('M-26 -4H24V3H-26Z','#ff9624')+svg('M-6 -8L0 -15 6 -8 0 -3Z',hot,2)
 if(hat===5)top=svg('M-27 -2L-20 -20Q0 -33 20 -20L27 -2Z',dark)+svg('M-9 -24L-5 -2H5L9 -24Z',gold,2)+svg('M-30 -4Q3 -10 30 -4L27 7Q1 -1 -27 7Z','#f7497e')+svg('M-19 -2L-6 -4 -13 2 -22 3Z',light,0)
 // Headgear is anchored above the eyes and mirrored for the track.
 const mirror=art=>art+group('scale(-1 1)',art)
 if(hat===6)top=svg('M-23 0Q-26 -25 0 -23Q25 -24 23 0Z','#ff7643')+
  svg('M-5 -23C-11 -33 9 -36 6 -23Z',light,2.5)+
  svg('M-10 -21Q-16 -12 -14 -4M8 -21Q15 -12 14 -4','none',1.7)+
  svg('M-27 -6Q0 -11 27 -6L26 4Q0 -1 -26 4Z',gold)+
  (back?'':svg('M6 -6H19V2H6Z',light,1.8)+svg('M9 -2H16','none',2))
 if(hat===7)top=mirror(svg('M5 -7L24 -24Q28 -12 25 3Z',dark)+svg('M13 -7L22 -17 22 -4Z','#ff89bc',0))+
  svg('M-27 -1Q0 -14 27 -1L26 4Q0 -6 -26 4Z','#ff79bf')
 if(hat===8)top=svg('M-29 10V-3C-29 -34 29 -34 29 -3V10L22 7V-2Q0 -10 -22 -2V7Z',light)+
  svg('M-9 -22Q0 -25 9 -22L6 -6H-6Z',hot,2.2)+
  (back?svg('M-22 -2Q0 -9 22 -2L22 9Q0 2 -22 9Z',blue,2.3):mirror(svg('M22 -3L30 -8V10L22 7Z',blue,2)))
 if(hat===9)top=svg('M-22 -5L-7 -32L12 -38L6 -28L22 -5Z','#512c96')+
  svg('M-30 -4Q2 -10 33 -4L29 2Q0 -1 -29 2Z','#9961ff')+
  svg('M-7 -21L-2 -19 3 -24 2 -17 7 -14 1 -14 -2 -9 -3 -15 -9 -16 -5 -17Z',gold,1.3)
 if(hat===10)top=svg('M-28 4Q-29 -25 0 -24Q29 -25 28 4L19 1Q0 -6 -19 1Z',blue)+
  mirror(svg('M19 -7L44 -23 40 -14 46 -15 33 -1 20 3Z',light)+svg('M24 -5L36 -12','none',2))+
  svg('M-3 -19H6L1 -12H7L-6 -3 -2 -10H-7Z',gold,1.6)
 if(hat===11)top=svg('M-29 0L-36 -19 -18 -14Q0 -43 17 -14L35 -20 28 0Z',dark)+
  svg('M-30 -3Q0 -7 30 -3L27 4Q0 -1 -28 4Z',hot)+
  svg('M-5 -12C-15 -22 13 -24 6 -12L4 -8H-4Z',light,1.6)+svg('M-3 -15H-2M2 -15H3','none',2.4)
 if(hat===12)top=svg('M-25 -4L-18 -20Q0 -25 18 -20L25 -4Z','#ff8862')+
  svg('M-25 -6Q0 -1 25 -6L32 4Q0 0 -32 4Z',gold)+svg('M-17 -12L-12 -10M8 -13L15 -15','none',2)
 if(hat===13)top=svg('M-30 -10Q0 -19 30 -10V3Q0 -4 -30 3Z',dark)+
  svg('M-24 -8Q0 -14 24 -8L21 -3Q0 -8 -21 -3Z','#36fbd7',1.3)+
  mirror(svg('M-31 -5L-36 -22 -32 -25 -26 -9Z',hot,2))
 if(kit===1)clothes=svg('M-13 0L-43 0 -34 6 -42 13 -12 8Z',hot)+svg('M-21 -5Q0 5 21 -5L19 3 2 12 -19 4Z',hot)+svg('M-14 1L-1 6 9 2','none',1.8)
 if(kit===2)clothes=svg('M-23 -6L-9 -4 0 1 10 -4 23 -6 27 3 20 5 22 14 -21 14 -19 5 -27 3Z',blue)+svg('M-8 -3L-2 1 -7 13H-15Z',light,1.7)+svg('M13 -4L21 -5 17 13H9Z',dark,1)
 if(kit===3)clothes=svg('M-22 -4L-11 -8 0 1 11 -8 22 -5 27 7 18 8 20 14 -20 14 -17 8 -27 7Z','#8053ee')+svg('M-23 -6L-8 -3 0 1 8 -3 23 -6 19 2 8 7 0 4 -8 7 -19 2Z',light,2.3)+svg('M0 4V13','none',2.5)
 if(kit===4)clothes=svg('M-23 -6L-9 -6 0 1 9 -6 23 -6 27 5 21 5 22 15H-22L-20 5 -27 5Z',dark)+svg('M-18 -5L0 3 18 -5 17 2 0 11 -17 2Z',gold,1)+svg('M-21 11L-4 15H-21ZM21 11L4 15H21Z',hot,0)
 if(kit===5)clothes=back?svg('M-23 -2Q0 10 23 -2L23 5Q0 16 -23 5Z','#f54176'):
  mirror(svg('M0 2L16 -6Q22 1 17 11L1 6Z','#f54176')+svg('M9 2L3 4','none',1.8))+svg('M-5 -1H5V8H-5Z',gold,2.4)
 const shirt=(main,sleeve)=>svg('M-20 -6L-10 -5Q0 4 10 -5L20 -6 27 4 20 7 18 14H-18L-20 7 -27 4Z',main)+
  mirror(svg('M17 -5L21 -6 27 4 19 7Z',sleeve,2.1))
 if(kit===6)clothes=shirt(light,blue)+svg('M-18 3H18V6H-18ZM-17 9H17V12H-17Z','#1859ad',0)
 if(kit===7)clothes=shirt('#3078d0','#78bafa')+svg('M-16 -6L-9 -6 0 0 -8 7ZM16 -6L9 -6 0 0 8 7Z',light,2)+
  svg('M0 0V14M-15 8H-8M8 8H15','none',2)
 if(kit===8)clothes=shirt('#bc2d4b',light)+svg('M-15 -5Q0 10 15 -5M-18 10H18','none',2)+
  svg('M6 3H14L12 9H8Z',gold,1.3)
 if(kit===9)clothes=svg('M-21 -4L-42 8 -52 1 -45 15 -54 20 -26 22 -4 11 17 1Z','#e62c51')+
  svg('M-23 -4Q0 5 23 -4L21 3 0 11 -21 3Z','#9030b3')+svg('M-7 1H7L0 10Z',gold,2)+
  svg('M-42 17L-26 15 -14 7','none',2.4)
 if(kit===10)clothes=shirt('#147bcf',hot)+svg('M-15 -4L-4 12H4L-7 -2Z',light,1)+svg('M8 3H15L12 10H8Z',gold,1)
 if(kit===11)clothes=shirt(dark,'#b2ceef')+svg('M-18 -3L-10 6H10L18 -3M-12 11H12','none',2)+
  svg('M-12 0L0 4 12 0 9 9 0 13 -9 9Z','#14e7dd',2)+svg('M-3 5H3V9H-3Z',gold,1.5)
 if(kit===12)clothes=shirt('#17ceb0','#fc8456')+svg('M-14 -4L0 4 14 -4 10 5 0 9 -10 5Z',light,1.8)+
  mirror(svg('M11 7L14 5 14 8 17 9 14 10 13 13 12 10 9 9Z',gold,.9))
 if(kit===13)clothes=shirt('#495787',gold)+mirror(svg('M19 5L27 25 29 16 35 19 31 4Z','#ff752b',2)+
  svg('M18 6L16 -9 23 -17 31 -9 32 6Z',light)+svg('M17 -8L23 -16 30 -8Z',hot,2)+svg('M19 2H31V6H19Z',blue,1.6))
 return art+(clothes?group('translate('+(id===1?(back?4:0):0)+' '+(back?-41:id===1?-20:-18)+') scale('+(id===2?1.19:id===3?.8:.94)+')',clothes):'')+
  (top?group('translate('+x+' '+y+') scale('+scale+')',top):'')
}
function fruitArt(id,look=0){
 id=validFruit(id)
 const f=(d,c='none',s=3.7)=>'<path d="'+d+'" fill="'+c+'" stroke-width="'+s+'"/>'
 const spot=(x,y,r,c=ink,stroke=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke-width="'+stroke+'"/>'
 const cut=(d,c=ink)=>f(d,c,0)
 const glint=d=>'<path d="'+d+'" stroke="'+ivory+'" stroke-width="3.1" fill="none"/>'
 const eye=(x,y,r=7)=>spot(x,y,r,ivory,2.7)+spot(x+1.6,y,3.5)+spot(x+3,y-1.7,1,ivory)
 const shades=f('M-28 -47L31 -51 28 -39Q22 -30 13 -36L8 -43Q5 -31 -7 -33L-18 -43Z',ink,2.6)+glint('M-5 -43l-4 6M23 -46l-4 6')
 const tooth=f('M-4 -29Q6 -27 16 -32Q11 -19 -1 -24Z',ivory,2.6)
 const sprout=f('M-2 -61Q3 -84 25 -81Q25 -62 -2 -61Z','#64d653')+f('M1 -64Q9 -72 15 -74','none',2)
 let img=''
 switch(validFruit(id)){
 case 0:
  img=sprout+f('M0 -59Q0 -70 -12 -74','none',6)+
   f('M0 -61C40 -79 43 -32 17 -18Q10 -14 0 -18C-27 -7 -45 -53 -23 -63Q-12 -67 0 -61Z','#c0fa34')+
   cut('M-29 -45Q-17 -13 0 -25Q14 -19 29 -38Q17 -12 0 -20Q-22 -10 -29 -45','#71cf41')+glint('M-24 -49Q-22 -57 -15 -57')+shades+f('M3 -28q9 7 16 -2','none',3)+cut('M19 -68l2 -5 2 5 5 1 -5 2 -2 5 -2 -5 -5 -2Z',ivory)
  break
 case 1:
  img=f('M-25 -74L-30 -83L-20 -88L-16 -78Q0 -75 6 -56C12 -38 23 -37 34 -42L37 -35C14 1 -36 -18 -28 -59Z','#ffdf39')+
   cut('M-22 -71Q-13 -64 -12 -49Q-7 -20 26 -31Q9 -15 -10 -24Q-31 -33 -22 -71','#ffb327')+
   f('M-22 -55Q-20 -31 -6 -29','none',2.6)+cut('M-28 -82l7 -4 4 7 -6 4ZM30 -39l5 6 4 -6Z','#6c4130')+
   eye(-7,-53,7)+eye(5,-54,6)+f('M-6 -43Q3 -40 15 -44Q16 -28 3 -32Z',ink,2.4)+f('M5 -34Q18 -42 19 -33Q15 -24 5 -34Z','#fe7791',2)+glint('M-20 -70l4 7')+f('M-16 -62l7 -3M3 -66l5 3','none',2.5)
  break
 case 2:
  img=f('M-39 -45C-36 -84 33 -86 39 -48C46 -6 -36 -3 -39 -45Z','#36c86b')+
   f('M-33 -45Q-32 -71 0 -71Q31 -71 34 -45C32 -15 -32 -15 -33 -45Z',ivory,2.2)+
   cut('M-29 -44Q-29 -67 0 -67Q27 -67 30 -46C31 -22 -28 -20 -29 -44','#ff5752')+
   f('M-35 -54Q-5 -65 35 -57L37 -48Q4 -54 -37 -45Z','#59d6ff',3)+glint('M-24 -53L-10 -56')+
   [-22,-14,-4,8,19].map((x,i)=>f('M'+x+' '+(-63+(i%2)*3)+'l1 2','none',2.7)).join('')+
   f('M-13 -43L-4 -41M14 -43L23 -44','none',4.5)+f('M-3 -35Q7 -39 18 -34L16 -30H-2Z',ivory,2.4)+f('M9 -35v4','none',1.9)+f('M-25 -36l4 1M26 -38l-2 2M-14 -31l2 1','none',2)
  break
 case 3:
  img=f('M-27 -47C-28 -65 25 -73 27 -48Q28 -29 8 -17Q1 -12 -10 -22Q-24 -33 -27 -47Z','#ff4775')+
   cut('M-24 -47Q-17 -31 6 -23L15 -25Q6 -12 -2 -20Q-21 -33 -24 -47','#d62960')+
   f('M-24 -58L-30 -68L-12 -66L-7 -78L3 -67L15 -73L17 -64L29 -61L17 -54L4 -59L-8 -52L-10 -59Z','#75de69',3.5)+
   f('M-19 -45Q-13 -53 -6 -45M12 -46Q18 -54 22 -47M-17 -49L-21 -52M21 -49L24 -53','none',3)+
   f('M-3 -40L14 -41Q8 -25 -3 -40Z',ink,2)+spot(6,-35,2.5,'#ffacc3')+
   [[-16,-38],[-7,-29],[4,-24],[17,-35],[0,-51]].map(([x,y])=>spot(x,y,1.65,'#fffbb7')).join('')+glint('M-21 -50l2 -3')
  break
 case 4:
  img=f('M-19 -56L-35 -79L-15 -73L-20 -92L-3 -77L6 -99L10 -76L29 -88L21 -67L34 -68L15 -53Z','#4fd382',3.8)+
   f('M-8 -59L-17 -73M-1 -62L4 -81M7 -58L22 -74','none',2.5)+
   f('M-25 -45Q-22 -67 1 -64Q22 -66 26 -47L30 -28Q29 -13 3 -15Q-26 -11 -28 -28Z','#ffc539')+
   f('M-23 -28l11 9m-9 -3l11 -10m-5 14l12 -10m-4 10l7 -5m13 3l8 -9m-37 -32l9 8 10 -9','none',2.2)+
   f('M-21 -49L32 -56L24 -40L15 -39L9 -47L4 -37L-7 -35Z',ink,2.4)+glint('M-2 -45l-3 6M24 -51l-5 7')+
   f('M3 -30Q18 -29 22 -35L20 -28Q9 -21 3 -30Z',ivory,2.2)+spot(-23,-34,4.7,'#ffec4d',2.6)
  break
 case 5:
  img=f('M-30 -43Q-32 -65 -8 -70Q20 -76 30 -53Q38 -28 12 -18Q-17 -8 -30 -36L-34 -38Z','#aa724d')+
   f('M-21 -43Q-19 -68 7 -65Q27 -63 28 -42Q28 -21 6 -21Q-19 -19 -21 -43Z','#b5ed58',2.7)+
   spot(5,-44,11,'#fcf5bb')+Array.from({length:13},(_,n)=>{const a=n*Math.PI*2/13;return spot(4+15*Math.cos(a),-43+15*Math.sin(a),1.65)}).join('')+
   f('M-28 -56L-48 -66L-41 -56L-50 -52L-29 -49Z','#885aff',2.8)+
   f('M-29 -54Q-5 -48 29 -54L31 -40Q15 -32 -29 -38Z',ink,2.4)+
   cut('M-11 -47L2 -44Q-5 -38 -11 -47M13 -44L25 -49Q23 -40 13 -44',ivory)+
   f('M-28 -33Q-4 -38 25 -34L17 -23Q-4 -8 -23 -25Z','#885aff',3)+f('M-14 -29l20 5M-7 -33l20 6','none',2)
  break
 case 6:
  img=f('M-22 -58Q-40 -76 -45 -59Q-39 -47 -22 -58Z','#54d265')+
   f('M-31 -42Q-43 -50 -31 -57Q-12 -80 21 -57Q34 -51 34 -38Q46 -24 30 -26C11 -6 -26 -16 -31 -42Z','#fcf13c')+
   cut('M-23 -35Q0 -12 30 -31Q24 -18 5 -18Q-13 -18 -23 -35','#ffbc2a')+
   f('M-16 -53L1 -46Q-11 -31 -16 -53M11 -47L26 -53Q22 -34 11 -47',ivory,2.8)+spot(-5,-45,2.5)+spot(15,-45,2.5)+
   f('M-17 -55L2 -48M10 -48L26 -57','none',4)+f('M-6 -30Q8 -41 18 -30L17 -27Q2 -30 -6 -27Z',ivory,2.5)+glint('M-23 -55l6 -5')+
   f('M-23 -45l3 1m-2 4l2 1','none',2)
  break
 case 7:
  img=f('M-29 -33C-30 -44 -20 -50 -16 -66Q-9 -89 11 -74Q18 -69 20 -56Q37 -32 23 -21Q18 -13 0 -15Q-29 -13 -29 -33Z','#378356')+
   f('M-23 -33Q-22 -41 -12 -60Q-8 -75 2 -74Q13 -72 16 -56Q33 -23 10 -20Q-21 -15 -23 -33Z','#c2f478',2.5)+
   spot(5,-33,13,'#ae572e',3)+cut('M-5 -30Q7 -23 16 -35Q13 -16 0 -23Z','#773d2a')+glint('M-2 -37l4 -4')+
   f('M-12 -57L0 -57M10 -57L19 -57','none',3.5)+spot(-4,-54,2.2)+spot(16,-54,2.2)+f('M3 -49h6','none',2.5)+
   f('M-12 -68l5 -5M-18 -58l5 -5','none',2.4)
  break
 case 8:
  // A cut coconut with a striped straw, white flesh and rough shell.
  img=f('M-33 -54Q-39 -14 1 -15Q36 -15 33 -54Z','#b97448')+
   cut('M-30 -50Q-17 -16 27 -34Q22 -16 0 -17Q-27 -18 -30 -50','#753d2a')+
   f('M-33 -55C-32 -75 32 -75 33 -55C31 -42 -31 -42 -33 -55Z',ivory)+
   f('M-22 -56Q0 -68 22 -56Q2 -49 -22 -56Z','#75ebdd',2.2)+
   f('M9 -56L16 -78 29 -84 32 -79 21 -74 15 -56Z','#ff6d6d',2.6)+glint('M15 -67l3 1M18 -74l2 1M25 -79l1 2')+
   f('M-23 -62Q-32 -81 -46 -75Q-35 -58 -23 -62Z','#91dc45',2.8)+
   f('M-25 -44L25 -46 21 -34Q10 -29 5 -40H0Q-7 -28 -21 -34Z',ink,2)+glint('M-11 -42l-4 5M19 -43l-4 5')+
   f('M-3 -29Q5 -23 15 -30','none',2.8)+f('M-25 -35l3 4m3 1l2 3M27 -42l-1 4','none',2)
  break
 case 9:
  // Two independent faces on a single forked stem.
  img=f('M-19 -45Q-18 -66 6 -83Q9 -63 20 -48','none',6)+
   '<path d="M-19 -45Q-18 -66 6 -83Q9 -63 20 -48" stroke="#8bc93f" fill="none" stroke-width="2.5"/>'+
   f('M6 -81Q24 -92 37 -73Q20 -68 6 -81Z','#7fdf43',3)+
   [-1,1].map((sign,i)=>'<g transform="translate('+sign*18+' '+(i?-40:-35)+')">'+
    spot(0,0,20,'#ff3654',3.2)+cut('M-18 1Q-1 19 18 -2Q14 17 0 18Q-15 16 -18 1','#b61542')+glint('M-13 -8l5 -5')+
    (i?f('M-9 -3q4 -5 7 0M4 -3q4 -5 7 0','none',2.7):spot(-6,-3,2.5)+spot(7,-3,2.5))+
    (i?f('M-6 4H7Q0 17 -6 4Z',ivory,2):f('M-5 5Q0 10 6 5','none',2.5))+'</g>').join('')
  break
 case 10:
  img=sprout+f('M0 -66L-5 -77','none',5)+spot(0,-45,31,'#ff9824',3.7)+
   cut('M-28 -42Q-4 -12 28 -48Q28 -23 6 -17Q-22 -13 -28 -42','#f35a19')+
   glint('M-21 -55Q-16 -66 -6 -66')+eye(-6,-47,7)+eye(12,-48,7)+
   f('M-14 -57l10 2M9 -57l10 -4','none',3)+tooth+
   [[-22,-40],[-18,-34],[-17,-41],[22,-38],[23,-42]].map(([x,y])=>spot(x,y,1.3,'#a64211')).join('')
  break
 case 11:
  img=f('M-30 -42Q-43 -51 -30 -61Q-30 -76 -15 -74Q-5 -92 9 -77Q24 -82 26 -67Q44 -63 33 -47Q44 -32 25 -27Q9 -9 -11 -23Q-37 -21 -30 -42Z','#fff1d3')+
   cut('M-28 -39Q-16 -23 2 -32Q16 -23 32 -44Q32 -27 17 -25L-13 -22Z','#e6be80')+
   f('M-24 -57Q-16 -65 -10 -58M-10 -68Q-5 -74 2 -68M10 -60Q18 -68 25 -58','none',2.4)+
   f('M0 -17Q-36 -9 -41 -44Q-21 -41 -15 -31L-16 -40 0 -24Q19 -45 35 -41Q32 -8 0 -17Z','#59cb64',3.1)+
   f('M-25 -32L-5 -20M8 -21L23 -32','none',2.3)+
   eye(-9,-47,8)+eye(11,-47,8)+f('M-19 -49H-27M19 -49H25M0 -47H3M-3 -34Q2 -30 7 -35','none',2.8)
  break
 }
 return '<g class="fruit" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round">'+dressArt(img,id,look)+'</g>'
}
function portrait(i,extra='',look=0){
 const id=validFruit(i)
 return '<svg aria-hidden="true" class="skin '+extra+' f'+id+'" viewBox="-46 -94 92 88" overflow="visible">'+fruitArt(id,look)+'</svg>'
}
function fruitBody(i,tone=0,look=0){
 const stripe='<path d="M-8 -1h23" stroke-width="2.6" stroke="#141311"/>'
 return `<g class="stride" stroke="#151412" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" fill="#fffdf1">
 <g class="rear-arm"><path d="M15 -32Q34 -19 38 -41" fill="none" stroke-width="7"/><path d="M31 -38q-5 -12 3 -12l9 -1q9 2 4 13l-7 4z"/><path d="M38 -48l-1 5M44 -48l-1 4" stroke-width="2"/></g>
 ${[1,0].map(n=>`<g class="leg leg${n}"><path d="M${n?6:-6} -23L${n?10:-12} -13L${n?6:-14} -4" stroke-width="7" fill="none"/><g transform="translate(${n?6:-14} -4)"><path d="M-8 -5h13q13 -7 15 4l-1 6h-28z"/><path d="M-6 -5H4L0 0h-6Z" fill="#bffa36" stroke-width="1.5" style="filter:hue-rotate(${validTone(tone)}deg)"/>${stripe}</g></g>`).join('')}
 ${fruitArt(i,look)}
 <g class="arm"><path d="M-19 -32Q-35 -18 -39 -29" fill="none" stroke-width="7"/><path d="M-32 -28l-10 5q-13 -4 -10 -13l9 -6q11 0 11 14Z"/><path d="M-47 -37l3 4m2 -6l3 4" stroke-width="2"/></g>
 </g>`
}
const signatureArt=[
 'M0 -103L5 -93 18 -90 9 -83 11 -72 0 -78 -12 -72 -9 -84 -19 -91 -6 -93Z',
 'M-57 -62Q-59 -100 -14 -95L-22 -104 1 -95 -20 -82 -15 -91Q-52 -92 -57 -62Z',
 'M-61 -3L-82 -18 -64 -16 -70 -32 -38 -6ZM48 -3L72 -28 69 -14 85 -19 64 -3Z',
 'M-80 -55H-34L-39 -48ZM-85 -42H-30L-37 -36ZM-66 -30H-23L-29 -23Z',
 'M-25 -114L-11 -107 0 -122 10 -107 23 -115 16 -97H-19Z',
 'M-56 -66L-50 -55 -39 -52 -51 -48 -56 -35 -60 -47 -70 -52 -60 -57ZM47 -96l4 9 12 4 -12 4 -4 9 -4 -9 -10 -4 10 -4Z',
 'M-41 -101L-68 -69 -55 -72 -69 -46 -34 -81 -48 -78ZM48 -81l-9 25 12 -5 -9 24 27 -35 -14 4 8 -17Z',
 'M-61 -28Q-93 6 36 -3Q65 -6 66 -27Q75 5 0 8Q-83 10 -61 -28Z',
 'M-66 -33Q-93 -98 -32 -91Q-57 -78 -42 -60Q-63 -70 -66 -33Z',
 'M-56 -71Q-91 -97 -69 -108L-56 -101Q-30 -116 -38 -91ZM52 -69Q30 -100 49 -95L56 -89Q81 -99 64 -77Z',
 'M-66 -60L-42 -78 -44 -62 -22 -74 -51 -41 -48 -58ZM55 -87L79 -72 58 -70 68 -52 41 -74 58 -74Z',
 'M-72 -60Q-95 -85 -62 -91Q-44 -117 -26 -93L-40 -76ZM50 -48Q21 -74 57 -78Q76 -95 83 -69Z'
]
function actor(i,state='idle',cls='mini-run',tone=0,look=0){
 const id=validFruit(i),[name,,color,stride,lift,lean,angle,special]=cast[id]
 return `<svg class="${cls} actor f${id} ${state}" aria-hidden="true" viewBox="-76 -110 152 124" overflow="visible" style="--juice:${color};--period:${stride*10}ms;--breath:${stride*39}ms;--rise:${lift}px;--lean:${lean}deg;--att:${angle}deg;--special:${special};--direction:${id%2?1:-1}">
 <ellipse cy="2" rx="32" ry="5" fill="#151412" opacity=".35"/>
 <g class="pose">${fruitBody(id,tone,look)}</g>
 <path class="emblem" d="${signatureArt[id]}" fill="#ffe043" stroke="#151412" stroke-width="2.6" stroke-linejoin="round"/>
 <path class="wrong-mark" d="M32 -86l6 -6 10 11 12 -12 6 7 -12 11 10 11 -6 6 -11 -11 -11 10 -6 -6 11 -10Z" stroke="#151412" stroke-width="3" fill="#ff5a48"/>
 </svg>`
}
function shelfArrows(action,label,content='<span aria-live="polite"></span>'){
 const arrow=flip=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="'+(flip?'M15 5L8 12L15 19':'M9 5L16 12L9 19')+'"/></svg>'
 return '<div class="shelf-arrows"><button type="button" aria-label="'+label+' · עמוד קודם" data-act="'+action+':-1">'+arrow(false)+'</button>'+content+'<button type="button" aria-label="'+label+' · עמוד הבא" data-act="'+action+':1">'+arrow(true)+'</button></div>'
}
function shelfPage(page,count){
 const size=Math.ceil(count/2)
 const start=page*size
 return {start,end:start+size,label:(page+1)+' מתוך 2'}
}
function castPicker(){
 return '<section class="pick-fruit" aria-label="בחירת דמות"><div class="show-fruit" aria-live="polite"></div><div class="fruit-shelf"><div class="fruits">'+cast.map(([name,role],i)=>'<button type="button" class="fruit-choice" aria-label="'+name+' · '+role+'" data-act="pick:'+i+'" aria-pressed="'+(i===draftFruit)+'">'+portrait(i)+'</button>').join('')+'</div>'+shelfArrows('fruitPage','דמויות')+'</div></section>'
}
function showFruitPage(step=0){
 const shelf=$('.fruit-shelf')
 if(!shelf)return
 const page=step?(Number(shelf.dataset.page)+step+2)%2:Math.floor(draftFruit/6)
 const {start,end,label}=shelfPage(page,cast.length)
 shelf.dataset.page=page
 shelf.querySelector('.shelf-arrows span').textContent=label
 shelf.querySelectorAll('.fruit-choice').forEach((el,i)=>el.hidden=i<start||i>=end)
}
function refreshFruit(){
 showFruitPage()
 const id=draftFruit,[name,role,color]=cast[id]
 const tile=$('.show-fruit')
 if(!tile)return
 tile.style.setProperty('--juice',color)
 tile.innerHTML='<button type="button" data-act="audition" aria-label="צפייה באנימציות של '+name+'">'+actor(id,'idle','poster',0,soloLook)+'<div><strong dir="ltr">'+name+'</strong><span>'+role+'</span></div></button>'
 for(const [j,b] of [...document.querySelectorAll('.fruit-choice')].entries()){
  b.setAttribute('aria-pressed',String(j===id))
  const locked=unlockAt[0][j]>kitPoints
  b.classList.toggle('gated',locked)
  b.setAttribute('aria-label',cast[j][0]+' · '+(locked?'נפתח ב־'+racePoints(unlockAt[0][j])+' נקודות':cast[j][1]))
 }
 if($('.skin-btn'))$('.skin-btn').innerHTML=portrait(id,'',soloLook)
}
function audition(i=0){
 const [name,role,color,,,,,,signature]=cast[draftFruit]
 modal(name,'<section class="audition" style="--juice:'+color+'"><button class="cast-close" aria-label="סגירה" data-act="close">'+icon('x')+'</button><p>'+role+' · '+signature+'</p><div class="spotlight">'+actor(draftFruit,poses[i],'stage-fruit',draftTone,soloLook)+'</div><div class="pose-menu">'+poseLabels.map((s,j)=>'<button aria-pressed="'+(i===j)+'" data-act="pose:'+j+'">'+s+'</button>').join('')+'</div><p class="hint">כל הפירות מקבלים אותו זמן ואותו ניקוד.</p></section>'+btn('למסלול','close','check'))
}
