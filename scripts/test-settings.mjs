import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=['audio','settings'].map(file=>readFileSync('web/'+file+'.js','utf8')).join('\n;\n')
const memory=new Map([['salados-mute',true],['salados-volume',120],['elsewhere','keep']])
const localStorage={
 get length(){return memory.size},key:i=>[...memory.keys()][i],removeItem:k=>memory.delete(k)
}
let voices=0,disconnected=0,level=0
class AudioContext {
 currentTime=0
 createGain(){
  return {gain:{set value(v){level=v},setTargetAtTime(v){level=v},setValueAtTime(){},exponentialRampToValueAtTime(){}},
   connect(){return this},disconnect(){disconnected++}}
 }
 createOscillator(){
  return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(g){return g},start(){voices++},stop(){}}
 }
}
const location={hash:'#settings',search:''}
const boot=()=>runInNewContext(source+';({adjustSound,play,playReward,soundPrefs,eraseDeviceData,settingsTab,openSettingsRoute,termsText,privacyText})',{
 window:{AudioContext},document:{hidden:false},location,game:null,localStorage,URLSearchParams,
 load:(k,d)=>memory.get('salados-'+k)??d,save:(k,v)=>memory.set('salados-'+k,v)
})
const ui=boot()
assert.equal(ui.soundPrefs.volume,80)
ui.play()
assert.equal(voices,0)
ui.adjustSound('muted',false)
assert.equal(ui.play(),true)
assert.equal(voices,1)
ui.adjustSound('volume',40)
assert.equal(level,.5)
for(const key of ['countdown','clicks','effects']){
 ui.adjustSound(key,false)
 ui.play([330],.1,key)
 assert.equal(boot().soundPrefs[key],false)
}
assert.equal(voices,1)
ui.play([200,300],.1,'preview')
assert.equal(voices,3)
ui.adjustSound('volume',0)
assert.equal(disconnected,1)
ui.play([200],.1,'preview')
assert.equal(voices,3)
assert.equal(boot().soundPrefs.muted,true)
ui.adjustSound('muted',false)
assert.equal(boot().soundPrefs.volume,40)
ui.adjustSound('volume',95)
assert.equal(boot().soundPrefs.volume,95)
assert.equal(ui.settingsTab()[1],'סאונד')
location.hash='#privacy'
assert.match(ui.privacyText(),/נתוני האתר/)
assert.match(ui.termsText(),/משחק הוגן/)
location.search='?room=123456'
assert.equal(ui.openSettingsRoute(),false)
location.hash='#screen=abcdef'
assert.equal(ui.settingsTab(),undefined)
ui.playReward(5)
assert.equal(voices,3)
ui.adjustSound('effects',true)
for(const k of [2,3,4,5]){
 const before=voices
 ui.playReward(k)
 assert.equal(voices-before,k===2?0:4+2*(k+1))
}
ui.adjustSound('muted',true)
const muted=voices
ui.playReward(5)
assert.equal(voices,muted)
ui.eraseDeviceData()
assert.deepEqual([...memory.keys()],['elsewhere'])
console.log('Settings • sound channels, mute, saved level, room link isolation, local cleanup OK')
