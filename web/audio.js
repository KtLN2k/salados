// Music and cues share a context and master level, with independent mute and fades.
function readSound(){
 const volume=load('volume',80)
 return {
  muted:load('mute',false)===true,
  volume:Number.isInteger(volume)&&volume>=1&&volume<=100?volume:80,
  music:load('music',true)!==false,
  clicks:load('clicks',true)!==false,
  countdown:load('countdown',true)!==false,
  effects:load('effects',true)!==false
 }
}
const soundPrefs=readSound()
let audio,output
const outputLevel=()=>soundPrefs.volume/80

function adjustSound(key,value){
 if(key==='volume'){
  if(!Number.isFinite(value))return
  const level=Math.min(100,Math.max(0,Math.round(value)))
  if(level){
   soundPrefs.volume=level
   save('volume',level)
  }
  // Zero is mute. Turning sound back on restores the last nonzero volume.
  key='muted';value=!level
 }
 if(!['muted','music','clicks','countdown','effects'].includes(key))return
 soundPrefs[key]=Boolean(value)
 save(key==='muted'?'mute':key,soundPrefs[key])
 if(output){
  if(soundPrefs.muted){
   output.disconnect()
   output=null
  }else output.gain.setTargetAtTime(outputLevel(),audio.currentTime,.01)
 }
 if(key==='muted'||key==='music')scorePlayer.sync()
}

function openAudio(){
 audio??=new (window.AudioContext||window.webkitAudioContext)()
 if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
 return audio
}

function effectOutput(){
  if(!output){
   output=audio.createGain()
   output.gain.value=outputLevel()
   output.connect(audio.destination)
  }
  return output
}

function play(notes=[320],length=.08,channel='effects'){
 if(soundPrefs.muted||soundPrefs[channel]===false)return
 try{
  openAudio()
  effectOutput()
  notes.forEach((f,i)=>{
   const osc=audio.createOscillator(),gain=audio.createGain(),st=audio.currentTime+length*.8*i
   osc.type='triangle';osc.frequency.setValueAtTime(f,st);osc.frequency.exponentialRampToValueAtTime(f*1.06,st+length)
   gain.gain.setValueAtTime(.001,st);gain.gain.exponentialRampToValueAtTime(.15,st+.008);gain.gain.exponentialRampToValueAtTime(.001,st+length)
   osc.connect(gain).connect(output);osc.start(st);osc.stop(st+length+.02)
  })
  return true
 }catch{return false}
}

// Schedule a short distance ahead on the audio clock. Screen changes only
// adjust the mix. Stopping the timer and voices also keeps hidden tabs quiet.
const scorePlayer=(()=>{
 let unlocked=false,hidden=false,focus=1,bus=null,job,origin=0,position=0,next=0
 const active=new Set()
 // Sample the actual music signal only while the sound settings are visible.
 let meterFrame
 function meter(){
  if(meterFrame||!bus||!audio.createAnalyser)return
  const el=document.querySelector('.music-meter')
  if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const source=bus,analyser=audio.createAnalyser()
  analyser.fftSize=512
  analyser.minDecibels=-76
  analyser.maxDecibels=-27
  analyser.smoothingTimeConstant=.52
  const bins=new Uint8Array(analyser.frequencyBinCount)
  source.connect(analyser)
  const step=audio.sampleRate/analyser.fftSize
  const edges=[0,180,410,670,1600].map(hz=>Math.round(hz/step))
  let last=-100
  function update(time){
   if(!el.isConnected||source!==bus){
    meterFrame=null
    if(source===bus)source.disconnect(analyser)
    el.removeAttribute('style')
    if(bus)meter()
    return
   }
   if(time-last>=75){
    last=time
    analyser.getByteFrequencyData(bins)
    for(let band=0;band<4;band++){
     let peak=0
     for(let j=edges[band];j<edges[band+1];j++)peak=Math.max(peak,bins[j])
     el.style.setProperty('--b'+band,Math.round(peak/255*14)+'px')
    }
   }
   meterFrame=requestAnimationFrame(update)
  }
  meterFrame=requestAnimationFrame(update)
 }
 function mix(){
  if(bus)bus.gain.setTargetAtTime(.86*outputLevel()*focus,audio.currentTime,.14)
 }
 function stop(){
  if(!bus)return
  clearTimeout(job)
  const now=audio.currentTime
  position=Math.max(position,now-origin)
  bus.gain.cancelScheduledValues(now)
  bus.gain.setTargetAtTime(0,now,.012)
  const old=bus
  for(const source of active)source.stop(now+.075)
  active.clear()
  setTimeout(()=>old.disconnect(),110)
  bus=null
 }
 function pump(){
  if(!bus)return
  try{
   const {rate,bar,render}=saladosScore
   const stride=bar/rate
   const now=audio.currentTime
   // If a device stalls, go directly to the audible bar instead of catching up
   // with a burst of missed notes.
   next=Math.max(next,Math.floor((now-origin)/stride))
   const start=origin+next*stride
   if(start<=now+.55){
    const [left,right]=render(next++)
    const buffer=audio.createBuffer(2,left.length,rate)
    buffer.getChannelData(0).set(left)
    buffer.getChannelData(1).set(right)
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.connect(bus)
    source.onended=()=>{active.delete(source);source.disconnect()}
    const when=Math.max(start,origin+position,audio.currentTime)
    source.start(when,when-start)
    active.add(source)
   }
   job=setTimeout(pump,Math.max(60,(origin+next*stride-audio.currentTime-.46)*1000))
  }catch{stop()}
 }
 function sync(){
  if(!unlocked||hidden||soundPrefs.muted||!soundPrefs.music)return stop()
  try{
   const ctx=openAudio()
   if(bus)return mix()
   bus=ctx.createGain()
   bus.gain.value=0
   bus.connect(ctx.destination)
   mix()
   origin=ctx.currentTime+.045-position
   next=Math.floor(position*saladosScore.rate/saladosScore.bar)
   job=setTimeout(pump,0)
   meter()
  }catch{stop()}
 }
 function gesture(e){
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  unlocked=true
  if(!bus||audio?.state==='suspended'||audio?.state==='interrupted')sync()
 }
 function install(){
  hidden=document.hidden
  // Runs after UI handlers so a first press on mute cannot start the song.
  window.addEventListener('click',gesture)
  window.addEventListener('keydown',gesture)
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;sync()})
  window.addEventListener('pagehide',()=>{hidden=true;stop()})
  window.addEventListener('pageshow',()=>{hidden=document.hidden;sync()})
 }
 return {install,sync,meter,scene(quiet){focus=quiet ? .47 : 1;mix()},hush(){focus=.22;mix()}}
})()

// A short bass hit, climbing bells and a sustained chord on the last beat.
function playReward(rank){
 const phrases={3:[392,494,587,784],4:[440,554,659,880,1109],5:[523,659,784,988,1047,1319]}
 const notes=phrases[rank]
 if(!notes||soundPrefs.muted||!soundPrefs.effects||document.hidden)return
 try{
  openAudio()
  const bus=effectOutput(),now=audio.currentTime
  function note(f,start,duration,level,wave,end=f){
   const v=audio.createOscillator(),g=audio.createGain()
   v.type=wave;v.frequency.setValueAtTime(f,start)
   if(end!==f)v.frequency.exponentialRampToValueAtTime(end,start+duration)
   g.gain.setValueAtTime(.0001,start)
   g.gain.exponentialRampToValueAtTime(level,start+.012)
   g.gain.exponentialRampToValueAtTime(.0001,start+duration)
   v.connect(g).connect(bus);v.start(start);v.stop(start+duration+.02)
  }
  note(180,now,.24,.2,'sine',54)
  notes.forEach((f,i)=>{
   const start=now+i*.084
   const tail=i===notes.length-1 ? .68 : .31
   note(f,start,tail,.15,'triangle')
   note(f*2.003,start,tail*.66,.035,'sine')
  })
  for(const f of notes.slice(0,3))note(f/2,now+.084*(notes.length-1),.76,.075,'sine')
 }catch{} // Audio can be locked until the next gesture on a phone.
}
