// "Pitaya FM" — an original 100 BPM score for Salados. One character = a swung
// eighth, lower case starts at C4, upper case at C5. A dash holds a note.
const saladosScore=(()=>{
 const rate=24000,step=rate*.3,bar=step*8,tail=rate*1.5
 const pitches={c:60,d:62,e:64,f:65,g:67,a:69,b:71,C:72,D:74,E:76,F:77,G:79}
 // Bass + compact electric-piano voicings, leaving space for the lead.
 const chords={
  F:[41,57,60,64,67],e:[40,55,59,62,67],d:[38,53,57,60,64],
  G:[43,53,59,62,64],C:[48,55,59,62,64],a:[45,55,59,60,64],
  E:[40,56,59,62,64],A:[45,55,61,64,69],c:[40,55,60,64,67]
 }
 const head=['C-a.gaC-','b--.g.e.','..faC-D-','b---.ag.','e-g..DE-','C--.b.a.','..ga.fe-','d--...ga']
 const reply=['E-.DC-a.','g--..eg.','a-C-.a.g','e---....','f.a.D-C-','b--.g...','..aCD-E-','D---.C.b']
 const breakLine=['...e.a..','.g.d....','..c.f.a.','..b...g.','e--.....','....c.e.','..a...f.','d--..g..']
 const bridge=['a..f.aC-','D---..b.','g-.e..gb','C--.a...','.ga..C.D','b--.e.b.','C-E-.C.a','g--...ed']
 const last=['C-.a.g.a','b--D-.g.','e.gb.D--','..a.g.e.','f--.aC.D','b-.a..g.','e-g.C---','....e.ga']
 // Separate verses, answers and instrumental breaks. Harmony, phrasing and
 // orchestration change independently over the course of a match.
 const form=[
  ['FedGCadG',head,'chip',1],['aeFcdeFG',reply,'bell',2],
  ['FedGCadG',breakLine,'keys',0],['FedGCadG',head,'bell',2],
  ['dGeaFEaG',bridge,'chip',1],['aeFcdeFG',reply,'keys',0],
  ['FGeAdGCC',last,'chip',2],['dGeaFEaG',bridge,'bell',1]
 ]
 const bars=form.length*8
 const samples=new Map()
 function instrument(voice,note){
  const key=voice+note
  if(samples.has(key))return samples.get(key)
  const seconds=({kick:.29,rim:.16,hat:.087,keys:1.48,bell:1.5,bass:.94,chip:1.45})[voice]
  const data=new Float32Array(Math.ceil(rate*seconds))
  const tau=Math.PI*2,pitch=tau*440*2**((note-69)/12)
  const sin=Math.sin,exp=Math.exp
  let noise=3437,last=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,x=t*pitch
   let s
   switch(voice){
    case 'chip':{
     // Rounded pulse with a delayed, very slight vibrato.
     const a=x+.12*sin(t*tau*4.8)*Math.min(1,t*4)
     s=(sin(a)+.19*sin(2*a)+.095*sin(3*a)+.037*sin(5*a))*(.63*exp(-4.2*t)+.37*exp(-.6*t))
     break
    }
    case 'keys':
     s=(sin(x+.52*exp(-9*t)*sin(x*2.002))+.19*sin(x*1.003)+.12*sin(2*x))*exp(-2.35*t)
     break
    case 'bell':
     s=(sin(x)+.26*sin(2.003*x)*exp(-4*t)+.13*sin(3.01*x)*exp(-9*t))*exp(-3.55*t)
     break
    case 'bass':
     s=(sin(x)+.32*sin(2*x)+.12*sin(3*x)*exp(-6*t))*exp(-2.25*t)
     break
    case 'kick':
     s=sin(tau*(56*t+1.9*(1-exp(-46*t))))*exp(-14*t)
     break
    default:{
     noise=(Math.imul(1664525,noise)+1013904223)>>>0
     const white=noise/2147483648-1
     s=voice==='rim'?(.5*white+.7*sin(t*tau*350)+.28*sin(t*tau*520))*exp(-32*t):(white-last)*exp(-59*t)
     last=white
    }
   }
   const attack=voice==='keys'?.013:voice==='chip'?.009:voice==='bass'?.006:voice==='bell'?.004:.0015
   data[i]=s*Math.min(1,t/attack)
  }
  samples.set(key,data)
  return data
 }

 function render(index){
  const [progression,phrase,instrumentName,beat]=form[Math.floor(index/8)%form.length]
  const i=index%8,pass=Math.floor(index/bars),alt=(Math.floor(index/8)+pass)%3
  const voice=pass%2&&instrumentName!=='keys'?(instrumentName==='chip'?'bell':'chip'):instrumentName
  const [root,...keys]=chords[progression[i]]
  const L=new Float32Array(bar+tail),R=new Float32Array(bar+tail)
  // Cross-bar releases overlap the following bar, including the turnaround.
  function put(name,note,at,volume,length=1,pan=0,delay=0){
   const sound=instrument(name,note)
   const start=Math.round(step*(at+(at%2===1?.086:0)+delay))
   const size=Math.min(Math.round(step*length),sound.length,L.length-start)
   const release=Math.min(Math.round(size*.35),name==='bass'?1080:3400)
   for(let j=0;j<size;j++){
    const v=sound[j]*volume*Math.min(1,(size-j-1)/release)
    L[start+j]+=v*(1-pan);R[start+j]+=v*(1+pan)
   }
  }
  const bass=(pos,note,dur,level)=>put('bass',note,pos,level,dur)
  bass(0,root,beat?1.62:2.7,.096)
  if(beat&&i%2===0)bass(3,root+7,.68,.056)
  bass(4,(i+alt)%3===1?root+12:root,beat?1.52:2.35,.078)
  if(beat===2||i===7)bass(7,root+7,.65,.052)
  for(let k=0;k<keys.length;k++){
   const pan=(k%2===0?-1:1)*.24
   put('keys',keys[k],0,.026,beat?2.33:4,pan,k*.04)
   if(beat||i%2)put('keys',keys[k],(i+alt)%2?5:4,.018,2,-pan,k*.022)
  }
  if((beat===2&&i%2===1)||(!beat&&i%2===0)){
   for(const [k,pos] of [1,3,5].entries())put('bell',keys[(k+alt)%4]+12,pos,.012,1.75,.32)
  }
  if(beat||i%2===0)put('kick',0,0,.089)
  if(beat){
   put('kick',0,beat===2&&i%2?3:4,.065)
   if(beat===2&&i%4===2)put('kick',0,5,.047)
   for(const at of [2,6])put('rim',0,at,.033,.8,-.09,.032)
   for(const at of [1,3,5,7])if(at!==7||i%4!==3)put('hat',0,at,at===3?.009:.013,.45,.22)
  }
  const notes=phrase[i]
  for(let j=0;j<notes.length;j++){
   const note=pitches[notes[j]]
   if(!note)continue
   let hold=1
   while(notes[j+hold]==='-')hold++
   const level=(voice==='chip'?.066:voice==='bell'?.076:.058)*(hold===1?.91:1)
   put(voice,note,j,level,hold-.11,-.06)
   put(voice,note,j,level*.18,hold*.88,.57,1.5)
  }
  return [L,R]
 }
 return {rate,bar,bars,render}
})()
