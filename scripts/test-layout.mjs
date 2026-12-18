import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'

const src=file=>readFileSync('web/'+file+'.js','utf8')
// The page has prompts only. Every attempt goes to the server, and its
// suggestion or clarification comes back as a choice on the same field.
const game=src('game'),form=game.slice(game.indexOf('function tryAgain('),game.indexOf("document.addEventListener('click'"))
assert(!/\b(?:resolve|correctionFor|clarificationFor|retryText|exampleBands)\(/.test(game+src('rooms')+src('projection')))
const sent=[],entry={isConnected:true,focus(){},blur(){},select(){}},button={}
let now=0,offer,decline
const fields={'#entry':entry,'#status':{querySelector(k){return k==='.decline-fix'?(decline={}):(offer={})}},'form button':button}
const play=runInNewContext(src('prompts')+';let clock;const game={fruits:[0],who:0};'+form+
 ';({start(){clock={end:25000}},submit,tryAgain})',{
 $:key=>fields[key],esc:String,actor:()=>'',icon:()=>'',play(){},performance:{now:()=>now},onlineAnswer:(word,confirmed)=>sent.push(word+(confirmed?' ✓':''))
})
// Send a word, then show the server's reply as transmitPick does.
function answer(word,note,choice){
 now=0;offer=null;decline=null;play.start();entry.disabled=false;button.disabled=false;entry.value=word
 play.submit();play.submit()
 assert.equal(sent.at(-1),word)
 assert.equal(entry.disabled,false,'keep the keyboard open while the server checks')
 assert.equal(button.disabled,true)
 const before=sent.length
 play.tryAgain(note,choice)
 assert.equal(sent.length,before)
 assert.equal(entry.value,word)
 assert.equal(button.disabled,false)
 return offer?.onclick
}
const fix=()=>answer('tbbx','התכוונת ל״אננס״? נסו שוב',{word:'אננס'})
const count=sent.length
const stale=fix();play.start();stale()
const expired=fix();now=25001;expired()
const edited=fix();entry.value='מנגו';edited()
assert.equal(sent.length,count+3)
const confirm=fix();confirm();confirm()
assert.equal(sent.at(-1),'אננס ✓')
assert.equal(button.disabled,true)
fix();decline.onclick();offer.onclick()
assert.equal(sent.at(-1),'tbbx')
assert.equal(answer('ZZZZ','אין התאמה לשאלה · נסו מילה אחרת',null),undefined)
const pumpkin=()=>{
 answer('דלעת','האם התכוונת ל״כרכרת דלעת״?',{word:'כרכרת דלעת',keep:true})
 assert.match(fields['#status'].innerHTML,/האם התכוונת.*כרכרת דלעת/)
}
pumpkin();offer.onclick();decline.onclick()
assert.equal(sent.at(-1),'כרכרת דלעת ✓')
pumpkin();decline.onclick();offer.onclick()
assert.equal(sent.at(-1),'דלעת ✓')
const beforeEdit=sent.length
pumpkin();entry.value='סוס';offer.onclick();decline.onclick()
assert.equal(sent.length,beforeEdit+1)

// rooms.js turns the reply into that choice, only for the text it checked.
{
 const rooms=src('rooms'),calls=[],shown=[],field={value:'',setSelectionRange(){}}
 let reply
 const pick=runInNewContext(rooms.slice(rooms.indexOf('// Every attempt goes to the server'),rooms.indexOf('function onlineTimeout(){'))+';({onlineAnswer,fetchSheet})',{
  net:{state:{turn:'t1'}},game:{judge:false},$:key=>key==='#entry'?field:{},
  mySeat:()=>({done:false}),onlineRemaining:()=>9000,scheduleSync(){},tryAgain:(note,choice)=>shown.push([note,choice]),
  command:async(action,extra)=>{calls.push([action,{...extra}]);return reply},
  roomRequest:async body=>{calls.push(['request',{...body}]);return {id:body.id,prompt:'שאלה',rows:[[],[],[],[],[],[]]}},keepSheet:sheet=>shown.push(['sheet',sheet.id])
 })
 const send=async(word,confirmed,data,typed=word)=>{reply=data;field.value=typed;pick.onlineAnswer(word,confirmed);await new Promise(setImmediate)}
 await send('דלעת',false,{note:'האם התכוונת ל״כרכרת דלעת״?',clarify:'כרכרת דלעת'})
 assert.deepEqual(calls.at(-1),['answer',{word:'דלעת',turn:'t1',confirmed:false}])
 assert.deepEqual(JSON.parse(JSON.stringify(shown.at(-1))),['האם התכוונת ל״כרכרת דלעת״?',{word:'כרכרת דלעת',keep:true}])
 await send('tbbx',false,{note:'התכוונת ל״אננס״? נסו שוב',suggestion:'אננס'})
 assert.deepEqual(JSON.parse(JSON.stringify(shown.at(-1)[1])),{word:'אננס'})
 await send('tbbx',false,{note:'התכוונת ל״אננס״? נסו שוב',suggestion:'אננס'},'tbbx ע')
 assert.equal(shown.at(-1)[1],false,'no offer once the field changed')
 await send('כרכרת דלעת',true,{phase:'play'})
 assert.equal(calls.at(-1)[1].confirmed,true)
 const session={code:'123456',token:'x'}
 pick.fetchSheet(session,{q:{id:'coffee'},turn:'t2'});pick.fetchSheet(session,{q:{id:'coffee'},turn:'t2'})
 await new Promise(setImmediate)
 assert.equal(calls.filter(c=>c[0]==='request').length,1)
 assert.deepEqual(shown.at(-1),['sheet','coffee'])
}

// A check that failed on the server goes once more on its own, also after the
// clock. A second failure shows its note and nothing is sent a third time.
{
 const rooms=src('rooms'),calls=[],shown=[],field={value:'',setSelectionRange(){}},status={}
 let replies=[],left=9000
 const net={state:{turn:'t1'}}
 const pick=runInNewContext(rooms.slice(rooms.indexOf('// Every attempt goes to the server'),rooms.indexOf('function onlineTimeout(){'))+';({onlineAnswer,transmitPick})',{
  net,game:{judge:false},$:key=>key==='#entry'?field:key==='#status'?status:{},
  mySeat:()=>({done:false}),onlineRemaining:()=>left,scheduleSync(){},tryAgain:(note,choice)=>shown.push([note,choice]),
  command:async(action,extra)=>{calls.push([action,{...extra}]);return replies.shift()},
  roomRequest:async()=>({}),keepSheet(){}
 })
 const failed={note:'הבדיקה לא הושלמה. שלחו שוב, הזמן נשמר',retry:true}
 replies=[failed,{phase:'play',mine:['שקית בד']}]
 field.value='שקית בד'
 pick.onlineAnswer('שקית בד',false)
 await new Promise(setImmediate)
 assert.equal(calls.length,2)
 assert.deepEqual(calls.map(c=>c[1].word),['שקית בד','שקית בד'])
 assert.equal(status.textContent,'בודקים שוב…')
 assert.equal(shown.length,0,'the first failure needs no action from the player')
 calls.length=0;net.pick=null
 replies=[failed,{note:'הבדיקה לא הושלמה. נסו תשובה אחרת'}]
 field.value='קופסת פח'
 pick.onlineAnswer('קופסת פח',false)
 await new Promise(setImmediate)
 assert.equal(calls.length,2)
 assert.equal(shown.at(-1)[0],'הבדיקה לא הושלמה. נסו תשובה אחרת')
 // After the clock, only a failed check may go once more.
 calls.length=0;left=0
 net.pick={word:'קופסת פח',turn:'t1',confirmed:false}
 await pick.transmitPick(net)
 assert.equal(calls.length,0)
 net.state.retry=true
 replies=[{phase:'results'}]
 await pick.transmitPick(net)
 assert.equal(calls.length,1)
}

// The server gives the same help, holds the answers until the reveal and
// writes nothing for a plain miss.
{
 const bank=runInNewContext(readFileSync('worker/bank.js','utf8')+';({questionIndex,resolve})')
 const prompts=src('prompts'),DB=dbForPreview(),tokens=[crypto.randomUUID(),crypto.randomUUID()],realNow=Date.now
 let time=Date.parse('2026-12-10T09:00:00Z')
 Date.now=()=>time
 const call=async(i,action,state={},opts={},expected=200)=>{
  const res=await worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[i],action,name:'שחקן '+i,code:state.code,turn:state.turn,...opts})}),{DB})
  const data=await res.json()
  assert.equal(res.status,expected,action+' '+(data.error||''))
  return data
 }
 const room=async(id,adjust)=>{
  let s=await call(0,'create',{},{limit:2,length:5})
  await call(1,'join',s)
  s=await call(0,'start',s)
  time=s.start+10
  const r=JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(s.code).first().body)
  r.q={id,mode:'rare',adjust}
  DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(r),s.code).run()
  return call(0,'sync',s)
 }
 const t=bank.questionIndex.get('marketfruit'),rare=t.rows.slice(4).flat()
 const up=t.rows[4].find(w=>!t.main.includes(w)),down=t.rows[1][0]
 let s=await room('marketfruit',{[bank.resolve(t,up,false).key]:1})
 const open=JSON.stringify(s)
 assert.equal(s.q.main,t.main)
 assert(!s.q.adjust&&!s.q.ladder,'learned shifts and examples wait for the reveal')
 for(const word of rare)if(!t.main.includes(word))assert(!open.includes(word)&&!prompts.includes(word),word)
 await call(0,'answers',s,{id:t.id},409)
 const miss=await call(1,'answer',s,{word:'ZZZZZZZZZZZ',confirmed:false})
 assert(miss.note&&!miss.suggestion&&!miss.mine.length)
 assert.equal(miss.rev,s.rev,'a plain miss writes nothing')
 const typo=await call(1,'answer',s,{word:'tbbx',confirmed:false})
 assert.equal(typo.suggestion,'אננס')
 assert(!typo.mine.length)
 await call(0,'answer',s,{word:up,confirmed:false})
 const done=await call(1,'answer',s,{word:down,confirmed:false})
 assert.equal(done.phase,'results')
 assert.equal(done.q.ladder.length,6)
 assert(done.q.ladder.every(band=>band.size>=band.examples.length&&band.examples.length<=3))
 assert.equal(done.q.ladder.reduce((n,b)=>n+b.size,0),t.entries.filter(e=>!e.derived).length)
 assert(done.q.ladder[5].examples.includes(up),'the learned shift moves the example up a tier')
 const [first,second]=done.players.map(p=>p.result)
 assert.equal(first.rank,5);assert(first.listed&&second.listed)
 await call(0,'answers',s,{id:'coffee'},409)
 const sheet=await call(0,'answers',s,{id:t.id})
 assert.equal(JSON.stringify(sheet.rows),JSON.stringify(t.rows))
 assert.equal(sheet.prompt,t.main)
 // Leaving a room ends access to its answer sheets for that seat only.
 await call(1,'leave',done)
 await call(1,'answers',done,{id:t.id},401)
 assert.equal((await call(0,'answers',done,{id:t.id})).id,t.id)
 s=await room('s363add6b491c')
 const ask=await call(0,'answer',s,{word:'דלעת',confirmed:false})
 assert.equal(ask.clarify,'כרכרת דלעת')
 assert(!ask.mine.length&&!ask.suggestion)
 assert.equal(ask.rev,s.rev)
 assert((await call(0,'answer',s,{word:'דלעת',confirmed:true})).mine.length)
 // A tab from before the split checked locally and sends no flag.
 assert((await call(1,'answer',s,{word:'דלעת'})).players[1].done)
 for(const word of ['חציל','סלט חצילים']){
  s=await room('hummus')
  const locked=await call(0,'answer',s,{word,confirmed:false})
  assert(locked.mine.length&&!locked.clarify,word)
 }
 Date.now=realNow
}
console.log('Server suggestions and clarifications, explicit yes/no, editing, post-reveal ladder and answer list, quiet misses passed')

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

// The home view has no table nodes. It must survive polling, offline events,
// navigation, and a late lobby response after the full table opens.
{
 const requests=[],slots={'#hall':{isConnected:true},'#population':{}}
 const ui=runInNewContext(src('hall')+';({refreshHall,hallOffline})',{
  $:key=>slots[key],actions:{},openLocker(){},setInterval(){},
  window:{addEventListener(){}},document:{hidden:false,addEventListener(){}},
  net:null,displayHash:null,crypto,load:()=>null,save(){},updateCareer(){},actor:()=>'',soloFruit:0,soloLook:0,
  roomRequest:req=>new Promise(resolve=>requests.push({...req,resolve}))
 })
 const poll=ui.refreshHall()
 assert.equal(requests[0].mode,'lobby')
 requests[0].resolve({online:3,points:100})
 await poll
 assert.equal(slots['#population'].textContent,'3 מחוברים')
 ui.hallOffline()
 assert.equal(slots['#population'].textContent,'אין חיבור')
 const late=ui.refreshHall()
 slots['#hall'].isConnected=false
 delete slots['#hall']
 slots['#standings']={isConnected:true}
 const board=ui.refreshHall()
 assert.equal(requests[2].mode,'today')
 requests[1].resolve({online:7})
 await late
 assert.equal(slots['#population'].textContent,'אין חיבור')
 slots['#queue-count']={}
 slots['#my-position']={}
 slots['#board-rows']={dataset:{}}
 requests[2].resolve({online:5,waitingCount:1,rows:[],mode:'today'})
 await board
 assert.equal(slots['#population'].textContent,'5 מחוברים')
 assert.match(slots['#queue-count'].textContent,/שחקן אחד/)
}

{
 const memory={},lamp={classList:{toggle:(key,on)=>lamp[key]=on},setAttribute:(key,value)=>lamp[key]=value}
 const menu=runInNewContext(src('spark')+';'+src('lobby')+';lobbyNews',{
  window:{addEventListener(){}},document:{addEventListener(){}},setInterval(){},
  soundPrefs:{muted:false},icon:()=>'',localDay:()=>0,$:key=>key==='.spark-lamp'?lamp:null,
  load:key=>memory[key],save:(key,value)=>memory[key]=value
 })
 const bar=menu.homeBar()
 for(const action of ['seeBoard','rules','updates','sound','profile','spark'])assert(bar.includes('data-act="'+action+'"'))
 assert.match(bar,/החידה היומית/)
 assert(!bar.includes('spark-invite'))
 menu.syncLamp('1970-01-01',true)
 assert(lamp.played)
 assert.match(lamp['aria-label'],/לתוצאות/)
 assert.match(menu.homeBar(),/spark-lamp played/)
 menu.syncLamp('1970-01-02',false)
 assert(!lamp.played)
 assert.equal(lamp['aria-label'],'החידה היומית')
}
console.log('Compact lobby, reconnect, stale poll, table navigation and daily completion marker passed')

{
 const stadium=src('stadium')
 const {shareLabel,climbRow}=runInNewContext(stadium.slice(stadium.indexOf('function shareLabel('),stadium.indexOf('function climbRunner('))+';({shareLabel,climbRow})',{
  colors:[],laneTag:()=>'',labelName:()=>'',rank:()=>'',racePoints:String,esc:w=>w.replaceAll('<','&lt;')
 })
 const a={score:300,word:'<תשובה ארוכה>',rank:2,share:{of:200,pct:15}}
 for(const invalid of [{of:99,pct:5},{of:100,pct:-1},{of:100,pct:101},{of:100,pct:1.5},undefined])
  assert.equal(shareLabel({...a,share:invalid}),'')
 assert.equal(shareLabel({...a,score:0}),'')
 assert.match(shareLabel({...a,share:{of:200,pct:0}}),/&lt;1%/)
 const player={id:1,total:300,result:a}
 const row=climbRow(player,[player],{me:1},1)
 assert.match(row,/&lt;תשובה ארוכה><\/small><small class="answer-share"><bdi dir="ltr">15%/)
 assert(!row.includes('<תשובה ארוכה>'))
}
console.log('Answer share on a separate line, escaping, sample minimum and percentage bounds passed')
