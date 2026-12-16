import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
const read=name=>readFileSync('web/'+name,'utf8')
const html=read('index.html')
assert(html.indexOf('music.js')<html.indexOf('audio.js')&&html.includes('music.js'))
assert(!read('sprint.js').includes('<button'))
assert(!read('mobile.css').includes('#splash button'))
assert(read('sprint.js').includes("layer.addEventListener('click',stop)"))
const synth=read('music.js'),engine=read('audio.js')
const score=runInNewContext(synth+';saladosScore',{Math,Float32Array})
const {bars,bar,rate}=score
assert(bars*bar/rate>150)
const digest=arr=>createHash('sha256').update(arr).digest('hex')
let peak=0,minRms=1,maxRms=0
const unique=new Set()
let tail=[[],[]]
for(let i=0;i<=bars;i++){
 const channels=score.render(i)
 unique.add(digest(channels[0]))
 for(let c=0;c<2;c++){
  let power=0
  for(let j=0;j<bar;j++){
   const sample=channels[c][j]+(tail[c][j]??0)
   power+=sample*sample
   peak=Math.max(peak,Math.abs(sample))
  }
  minRms=Math.min(minRms,Math.sqrt(power/bar))
  maxRms=Math.max(maxRms,Math.sqrt(power/bar))
  tail[c]=channels[c].slice(bar)
 }
}
assert(peak<.62&&minRms>.01&&maxRms/minRms<3)
assert(unique.size>48)
assert.notEqual(digest(score.render(0)[0]),digest(score.render(bars)[0]))
console.log('Music:',bars,'bars,',unique.size,'distinct mixes incl. turnaround, peak',peak.toFixed(3),'RMS range',minRms.toFixed(3),maxRms.toFixed(3))

// Control the clock to verify suspending, resuming, ramp levels and the
// number of simultaneous players independently of a real sound device.
let now=0,seq=0,contexts=0
const jobs=new Map(),handlers={},memory=new Map(),voices=[],gains=[]
function later(fn,ms){jobs.set(++seq,{fn,time:now+ms/1000});return seq}
function advance(seconds){
 const to=now+seconds
 while(true){
  const task=[...jobs].sort((a,b)=>a[1].time-b[1].time)[0]
  if(!task||task[1].time>to)break
  jobs.delete(task[0]);now=task[1].time;task[1].fn()
 }
 now=to
}
class Ctx{
 constructor(){contexts++;this.state='running'}
 get currentTime(){return now}
 createGain(){
  const gain={value:0,setTargetAtTime(v){this.value=v},cancelScheduledValues(){}}
  gains.push(gain)
  return {gain,connect(){},disconnect(){}}
 }
 createBuffer(channels,size,hz){
  assert.equal(hz,rate);assert.equal(channels,2)
  return {getChannelData(){return new Float32Array(size)}}
 }
 createBufferSource(){
  return {connect(){},disconnect(){},start(at,offset){voices.push({at,offset,source:this})},stop(at){this.stopped=at}}
 }
}
const on=(event,fn)=>{handlers[event]=fn}
const document={addEventListener:on,hidden:false}
const ui=runInNewContext(engine+';({scorePlayer,adjustSound,readSound})',{
 document,window:{AudioContext:Ctx,addEventListener:on},saladosScore:score,setTimeout:later,clearTimeout:id=>jobs.delete(id),
 load:(k,d)=>memory.get(k)??d,save:(k,v)=>memory.set(k,v)
})
const fire=type=>handlers[type]({})
ui.scorePlayer.install()
ui.scorePlayer.scene(false)
fire('pageshow')
assert.equal(contexts,0)
fire('click');fire('click');fire('keydown')
advance(.1)
assert.equal(voices.length,1);assert.equal(contexts,1)
const startLevel=gains[0].value
ui.scorePlayer.scene(true)
const soft=gains[0].value
ui.scorePlayer.hush()
assert(startLevel>soft&&soft>gains[0].value&&gains[0].value>0)
ui.scorePlayer.scene(false)
ui.adjustSound('volume',40)
assert.equal(gains[0].value,startLevel/2)
advance(2.85)
assert.equal(voices.length,2)
assert(Math.abs(voices[1].at-voices[0].at-bar/rate)<.001)
ui.adjustSound('music',false)
assert.equal(ui.readSound().music,false);assert.equal(ui.readSound().effects,true)
assert(voices.every(v=>v.source.stopped))
fire('click');advance(5)
assert.equal(voices.length,2)
ui.adjustSound('music',true);advance(.1)
assert.equal(voices.length,3);assert(Math.abs(voices[2].offset-(2.95-voices[1].at))<.001)
document.hidden=true;fire('visibilitychange');advance(6)
assert.equal(voices.length,3)
document.hidden=false;fire('visibilitychange');advance(.1)
assert.equal(voices.length,4)
ui.adjustSound('muted',true);advance(4)
assert.equal(voices.length,4)
assert(ui.readSound().music)
ui.adjustSound('muted',false);advance(.1)
assert.equal(voices.length,5)
fire('pagehide');advance(8)
assert.equal(voices.length,5)
assert.equal(jobs.size,0)
console.log('Music: first gesture, independent switch, master volume, timer ducking, sleep and resume passed')
