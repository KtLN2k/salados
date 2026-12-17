import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const src=file=>readFileSync('web/'+file+'.js','utf8')
const game=src('game'),form=game.slice(game.indexOf('function tryAgain('),game.indexOf("document.addEventListener('click'"))
const sent=[],entry={isConnected:true,focus(){},blur(){},select(){}},button={}
let now=0,offer,decline
const fields={'#entry':entry,'#status':{querySelector(k){return k==='.decline-fix'?(decline={}):(offer={})}},'form button':button}
const play=runInNewContext(src('bank')+';let clock;const game={fruits:[0],who:0,topic:questionIndex.get("marketfruit")};'+form+
 ';({start(judge=false,id="marketfruit"){game.topic=questionIndex.get(id);game.judge=judge;clock={end:25000}},submit})',{
 $:key=>fields[key],esc:String,actor:()=>'',icon:()=>'',play(){},performance:{now:()=>now},onlineAnswer:word=>sent.push(word)
})
function tryFix(){
 now=0;offer=null;play.start();entry.value='tbbx';play.submit()
 assert.equal(entry.value,'tbbx')
 assert.equal(entry.disabled,false)
 assert.ok(offer)
 return offer.onclick
}
const stale=tryFix();play.start();stale()
const expired=tryFix();now=25001;expired()
const edited=tryFix();entry.value='מנגו';edited()
assert.deepEqual(sent,[])
const confirm=tryFix();confirm();confirm()
assert.deepEqual(sent,['אננס'])
assert.equal(button.disabled,true)
play.start(true);now=0;entry.disabled=false;entry.value='תפוח ורד טרי'
play.submit();play.submit()
assert.deepEqual(sent,['אננס','תפוח ורד טרי'])
assert.equal(entry.disabled,false)

assert(!game.includes('OpenAI'))
play.start(true);offer=null;entry.value='tbbx'
play.submit();play.submit()
assert.equal(sent.at(-1),'tbbx')
assert.equal(offer,null,'give the actual input a chance before suggesting another answer')

const beforeChoices=sent.length
const pumpkin=()=>{
 play.start(true,'s363add6b491c');entry.value='דלעת';entry.disabled=false;button.disabled=false
 play.submit()
 assert.match(fields['#status'].innerHTML,/האם התכוונת.*כרכרת דלעת/)
 assert.equal(entry.value,'דלעת')
}
pumpkin();assert.equal(sent.length,beforeChoices)
offer.onclick();decline.onclick()
assert.equal(sent.at(-1),'כרכרת דלעת')
pumpkin();decline.onclick();offer.onclick()
assert.equal(sent.at(-1),'דלעת')
pumpkin();entry.value='סוס';offer.onclick();decline.onclick()
assert.equal(sent.length,beforeChoices+2)
tryFix();decline.onclick();offer.onclick()
assert.equal(sent.length,beforeChoices+2)
for(const word of ['חציל','סלט חצילים']){
 play.start(true,'hummus');entry.value=word;play.submit()
 assert.equal(sent.at(-1),word)
}
console.log('Explicit yes/no, valid shorthand, refusal, editing and unaltered dishes passed')

const events={},actions={},list={dataset:{}},position={},rows=Array.from({length:20},(_,i)=>({
 place:i===1?1:i+1,nickname:i?'שם '+i:'<test>',score:2000-(i===1?0:i)*10,fruit:i%8,look:i*10
}))
let page='hall',route='',back=0
const el={'#board-rows':list,'#my-position':position,'#league-title':{focus(){}}}
const context={
 $:key=>key==='#'+page?{isConnected:true}:el[key],
 actions,openLocker(){},icon:()=>'',portrait:()=>'',actor:()=>'',metres:String,labelName:s=>s.replaceAll('<','&lt;'),
 window:{addEventListener:(event,fn)=>events[event]=fn},document:{hidden:true,addEventListener(){}},setInterval(){},
 net:null,game:null,pendingJoin:null,dialog:{open:false},displayHash:null,soloFruit:0,soloLook:0,
 location:{get hash(){return route}},history:{pushState(s,_,url){this.state=s;route=url},back(){back++;route='';events.hashchange()}},
 show:html=>{assert.match(html,/id="standings"/);page='standings'},home(){page='hall'}
}
const hall=runInNewContext(src('players')+';'+src('hall')+';({drawTable,updatePersonal})',context)
actions.seeBoard()
assert.equal(route,'#leaders')
assert.equal(page,'standings')
hall.drawTable({rows:[]})
assert.match(list.innerHTML,/מי יכבוש/)
hall.drawTable({mode:'today',rows})
assert.equal(list.innerHTML.match(/<li /g).length,20)
assert.equal(list.innerHTML.match(/data-place="1"/g).length,2)
assert(!list.innerHTML.includes('<test>'))
hall.updatePersonal({mine:{place:28,score:720}})
assert.match(position.textContent,/28.*720/)
actions.leaveBoard()
assert.equal(back,1)
assert.equal(page,'hall')
route='#leaders';events.hashchange()
assert.equal(page,'standings')
console.log('Leaderboard page and back, 20 entries, ties, personal place and timed single-use corrections passed')

// Exercise the actual match UI with a controlled clock and delayed HTTP responses.
{
 const rooms=src('rooms'),ui={},nodes={},timers=new Map(),requests=[],joined=[]
 let ms=0,timerID=0,html='',daily=0
 const jump=async target=>{
  for(;;){
   const event=Array.from(timers.values()).sort((a,b)=>a.at-b.at)[0]
   if(!event||event.at>target)break
   ms=event.at;timers.delete(event.id)
   event.fn()
   await Promise.resolve()
  }
  ms=target
 }
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 const respond=async data=>{requests.shift().resolve(data);await flush()}
 const start=async()=>{
  ui.seek()
  assert.match(html,/שחקו מול המחשב.*לחידה היומית/)
  assert.equal(requests[0].action,'find')
  await respond({waiting:true,now:ms,computerAt:ms+10000})
  const initial=ms
  await jump(initial+9999)
  assert.equal(nodes['#search-options'].hidden,true)
  await jump(initial+10000)
  assert.equal(nodes['#seeking h1'].textContent,'אין כרגע יריב פנוי')
  assert.equal(nodes['#search-options'].hidden,false)
  assert.equal(requests[0].action,'find')
 }
 runInNewContext(rooms.slice(rooms.indexOf('let searching='),rooms.indexOf('function resumeSearch')),{
  actions:ui,net:null,pendingJoin:false,onlineName:'טל',soloFruit:1,soloLook:0,crypto,rand:()=>0,playerKey:()=>1,
  document:{hidden:false},history:{replaceState(){}},tag:()=>'',actor:()=>'',labelName:String,btn:String,raceHistory:()=>({}),
  home(){},game:null,show:s=>{html=s;nodes['#search-options']={hidden:true}},
  $:key=>key==='#hall'?null:(nodes[key]??={}),
  Date:{now:()=>ms},setInterval(){},clearInterval(){},clearTimeout:id=>timers.delete(id),
  setTimeout(fn,delay){const id=++timerID;timers.set(id,{id,fn,at:ms+delay});return id},
  roomRequest:({action})=>new Promise(resolve=>requests.push({action,resolve})),connectRoom:state=>joined.push(state)
 })
 ui.spark=()=>daily++
 await start()
 ui.seekDaily()
 assert.equal(daily,1)
 assert.equal(requests[1].action,'cancelSearch')
 await respond({code:'123456'})
 await respond({cancelled:true,code:'123456'})
 assert.equal(requests[0].action,'leave')
 await respond({left:true})
 assert.equal(joined.length,0)
 assert.equal(timers.size,0)
 await start()
 ui.seekComputer();ui.seekComputer()
 await respond({waiting:true,now:ms,computerAt:ms})
 await jump(ms)
 assert.equal(requests.length,1)
 assert.equal(requests[0].action,'computer')
 await respond({code:'654321'})
 assert.equal(requests[0].action,'sync')
 await respond({computer:true})
 assert(joined[0].computer)
 await start()
 await respond({code:'432156'})
 assert(nodes['#search-options'].hidden)
 await respond({ranked:true})
 assert(joined[1].ranked)
 assert.equal(timers.size,0)
 console.log('Match UI at 9.999s and 10s, daily cancellation, late polls, double click and human match passed')
}
