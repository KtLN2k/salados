import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'
const questions=runInNewContext(readFileSync('worker/bank.js','utf8')+';questionIndex')
const DB=dbForPreview()
const tokens=Array.from({length:15},()=>crypto.randomUUID())
let time=Date.now()
Date.now=()=>time
async function request(i,action,state={},opts={},expected=200){
 const resp=await worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[i],action,name:'שחקן '+i,code:state.code,turn:state.turn,...opts})}),{DB})
 const data=await resp.json()
 assert.equal(resp.status,expected,action+' '+i+' '+(data.error||''))
 assert(!tokens.some(token=>JSON.stringify(data).includes(token)))
 return data
}
let r=await request(0,'create',{}, {limit:10,length:0})
await request(0,'start',r,{},400)
await request(2,'join',r,{name:'שחקן 0'},400)
const all=Array.from({length:10},(_,i)=>i)
await Promise.all(all.slice(1).map(i=>request(i,'join',r)))
r=await request(0,'sync',r)
assert.equal(r.players.length,10)
assert.equal(new Set(r.players.map(p=>p.tone)).size,10)
await request(11,'join',r,{},400)
await request(12,'sync',r,{},401)
await request(7,'start',r,{},403)
r=await request(0,'start',r)
assert.equal(r.q,null)
assert.equal(r.end-r.start,25000)
await request(11,'join',r,{},400)
await request(0,'answer',r,{word:'test'},409)
time+=4100
r=await request(0,'sync',r)
assert(r.q)
const t=questions.get(r.q.id)
const row=t.rows[r.q.mode==='old'?0:5],fallback=t.rows[r.q.mode==='old'?1:4][0]
await request(0,'answer',r,{word:row[0],score:999999})
const other=await request(1,'sync',r)
assert.equal(other.mine.length,0)
assert(!other.players.some(p=>p.result||p.answers||p.word))
assert(!JSON.stringify(other.mine).includes(row[0]))
await request(0,'answer',r,{word:fallback},409)
await request(1,'answer',r,{word:'   '},400)
const miss=await request(1,'answer',r,{word:'ZZZZZZZZZZZ'})
assert(!miss.players[1].done&&miss.note)
assert.deepEqual(miss.mine,[])
const anotherMiss=await request(1,'answer',r,{word:'גגגגגגגגגג'})
assert(!anotherMiss.players[1].done&&anotherMiss.note)
const accepted=await request(1,'answer',r,{word:fallback})
assert(accepted.players[1].done)
assert.deepEqual(accepted.mine,[{locked:true}])
await request(1,'answer',r,{word:row[1]},409)
const reconnect=await request(1,'sync',r)
assert(reconnect.players[1].done)
assert(!JSON.stringify(reconnect).includes('ZZZZZZZZZZZ'))
const attempt=await Promise.allSettled([request(2,'answer',r,{word:t.rows[2][0]}),request(2,'answer',r,{word:t.rows[2][0]})])
assert.equal(attempt.filter(x=>x.status==='fulfilled').length,1)
assert.match(attempt.find(x=>x.status==='rejected').reason.message,/הסיבוב סגור/)
await Promise.all(all.slice(3).map(i=>request(i,'answer',r,{word:t.rows[2][0]})))
r=await request(0,'sync',r)
assert.equal(r.phase,'results')
assert.equal(r.players[0].result.word,row[0])
assert(r.players[0].total>=600&&r.players[0].total<=650)
assert.equal(r.players[1].result.word,fallback)
assert(r.players[1].total>=500&&r.players[1].total<=550)
assert(r.players[2].result.cancelled.length===1)
assert(r.players.slice(2).every(p=>p.total===0))
const turn=r.turn
await request(2,'next',r,{},403)
await request(0,'next',r,{},409)
assert.equal(r.autoAt,r.revealed+5000)
time=r.autoAt-1
assert.equal((await request(1,'sync',r)).phase,'results')
time++
const starts=await Promise.all(all.map(i=>request(i,'sync',r)))
assert.equal(new Set(starts.map(s=>s.turn)).size,1)
r=starts[0]
assert.equal(r.number,2)
assert(r.q&&r.start===time)
await request(1,'answer',r,{word:'abc',turn},409)
const sum=r.players[0].total
assert.equal(r.end-r.start,25000)
time=r.start+20000
const extra=await request(0,'sync',r)
assert.equal(extra.phase,'play')
assert.equal(extra.end-time,5000)
time=r.end-1
assert.equal((await request(0,'sync',r)).phase,'play')
time=r.end
const ended=await Promise.all(all.map(i=>request(i,'sync',r)))
assert(ended.every(e=>e.phase==='results'&&e.players[0].total===sum))
await request(0,'leave',r)
r=await request(1,'sync',r)
assert.equal(r.host,r.me)
r=await request(1,'final',r);assert.equal(r.phase,'final')
r=await request(1,'again',r);assert.equal(r.phase,'lobby')
assert.equal(r.players.length,9);assert(r.players.every(p=>!p.total))
console.log('10 independent seats, join/submit races, host migration, timing, secrecy, duplicates, endless and replay passed')
for(const length of [5,10,20]){
 r=await request(0,'create',{}, {limit:2,length,unique:false})
 await request(1,'join',r)
 await request(2,'join',r,{},400)
 const seen=new Set()
 for(let i=0;i<length;i++){
  if(!i)r=await request(0,'start',r)
  else{
   time=r.autoAt
   r=await request(1,'sync',r)
   assert(r.q&&r.start===time)
  }
  assert.equal(r.end-r.start,25000)
  time+=4010
  r=await request(0,'sync',r)
  assert(!seen.has(r.q.id));seen.add(r.q.id)
  assert(!questions.get(r.q.id).lex&&r.q.id!=='aleph')
  const word=questions.get(r.q.id).rows[0][0]
  const x=await request(0,'answer',r,{word})
  assert.deepEqual(x.mine,[{locked:true}])
  const reconnect=await request(0,'sync',r)
  assert(reconnect.players[0].done)
  await request(0,"answer",r,{word},409)
  const last=await request(1,'answer',r,{word})
  assert.equal(last.phase,'results')
  assert(last.players.every(p=>p.result.score<=650))
  assert.equal(last.autoAt,time+5000)
  assert.equal(last.last,i===length-1)
  time=last.autoAt-1
  r=await request(0,'answer',last,{word})
  assert.equal(r.phase,'results');assert.equal(r.number,i+1)
  assert.equal(r.players[0].total,r.players[1].total)
  assert(r.players.every(p=>p.result.score>0))
 }
 await request(0,'next',r,{},409)
 time=r.autoAt
 r=await request(1,'sync',r);assert.equal(r.phase,'final')
 assert.equal((await request(0,'sync',r)).turn,r.turn)
}
r=await request(0,'create')
await request(1,'join',r)
time+=41000
r=await request(1,'sync',r);assert.equal(r.host,r.me)
time+=10801000
await request(1,'sync',r,{},404)
console.log('Head-to-head, 5/10/20 questions, countdown, reconnect, late answers, shared scores, expiry and recovery passed')

// Projector, team membership and roster use the same API as a phone.
// Award outfits to these fixture profiles. New players may only equip Apple.
const profiles=Array.from({length:4},()=>crypto.randomUUID())
for(const profile of profiles){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('salados/v1/guest/'+profile))
 DB.prepare('INSERT INTO racer_progress(player,points) VALUES (?,?)').bind(Buffer.from(hash).toString('hex'),15000).run()
}
r=await request(0,'create',{}, {teams:true,fruit:6,unique:false,profile:profiles[0]})
const view=r.displayKey
assert(view)
for(const i of [1,2,3]){
 const peer=await request(i,'join',r,{fruit:i===3?999:i,profile:profiles[i]})
 assert.equal(peer.displayKey,undefined)
 if(i!==3)await request(0,'start',r,{},400)
}
const screen=state=>request(12,'display',state,{token:view})
const lobby=await screen(r)
assert.equal(lobby.players.length,4)
assert.deepEqual(lobby.players.map(p=>p.fruit),[6,1,2,0])
assert.equal(lobby.displayKey,undefined)
await request(12,'start',r,{token:view},403)
await request(12,'display',r,{},403)
r=await request(0,'start',r)
assert.equal((await screen(r)).q,null)
assert.equal(r.end-r.start,25000)
assert.deepEqual(r.players.map(p=>p.team),[0,1,0,1])
time=r.start+21000
r=await request(0,'sync',r)
const activeTopic=questions.get(r.q.id)
const common=activeTopic.rows[0][0]
await request(0,'answer',r,{word:common})
const partial=await screen(r)
assert.equal(partial.phase,'play')
assert.equal(partial.end-time,4000)
assert(partial.players[0].done)
assert(!partial.players.some(p=>p.result||p.answers||p.token))
assert(!partial.mine.length)
await Promise.all([1,2,3].map(i=>request(i,'answer',r,{word:common})))
r=await screen(r)
assert.equal(r.phase,'results')
assert(r.players.every(p=>p.result.word===common&&p.total===r.players[0].total))
assert.equal(r.players.length,4)
assert(r.players.every(p=>p.result.speed===(activeTopic.type==='H'?4:8)))
const query='SELECT uses FROM question_counts WHERE topic=? AND answer_key=?'
const before=DB.prepare(query).bind(activeTopic.id,'@total').first().uses
await Promise.all(Array.from({length:12},(_,i)=>request(i%4,'sync',r)))
assert.equal(DB.prepare(query).bind(activeTopic.id,'@total').first().uses,before)
assert.equal((await request(0,'sync',r)).myXP,(1+r.players[0].result.rank)*10)
await request(3,'leave',r)
await request(0,'next',r,{},409)
r=await request(0,'sync',r)
assert(r.last)
time=r.autoAt
r=await request(1,'sync',r)
assert.equal((await screen(r)).phase,'final')
assert.equal((await request(0,'again',r)).players.length,3)
console.log('Balanced teams, equal points across fruit, spectator isolation and once-only aggregation passed')

// Pin only this local fixture. Submit through the real Worker handler, including
// retry, duplicate detection, one accepted answer and anonymous D1 counters.
let food=await request(0,'create',{}, {limit:2,length:5,unique:true})
await request(1,'join',food)
const setDeck=ids=>{
 const entry=DB.prepare('SELECT body FROM rooms WHERE code=?').bind(food.code).first()
 const body=JSON.parse(entry.body)
 body.bankVersion=5
 body.deck=ids
 DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(body),food.code).run()
}
const countKey=(id,key)=>DB.prepare('SELECT uses FROM question_counts WHERE topic=? AND answer_key=?').bind(id,key).first()?.uses||0
for(const id of ['chef','cookHeat']){
 setDeck([id])
 if(id!=='chef')time=food.autoAt
 food=await request(0,id==='chef'?'start':'sync',food)
 time=food.start+350
 food=await request(0,'sync',food)
 assert.equal(food.q.id,id)
 const before=countKey(id,'טיגונ')
 const wrong=await request(0,'answer',food,{word:'לטגן מקלדת'})
 assert(wrong.note&&!wrong.players[0].done)
 assert.equal(countKey(id,'טיגונ'),before)
 await request(0,'answer',food,{word:'טיגון'})
 await request(0,'answer',food,{word:'אפייה'},409)
 food=await request(1,'answer',food,{word:'לטגן במחבת'})
 assert.equal(food.phase,'results')
 assert.deepEqual(food.players.map(p=>p.result.cancelled),[['טיגון'],['לטגן במחבת']])
 assert(food.players.every(p=>p.result.word==='כפילות'&&p.result.score===0))
 await request(0,'sync',food)
 assert.equal(countKey(id,'טיגונ'),before+2)
 assert.equal(countKey(id,'לטגנמקלדת'),0)
}
console.log('Cooking actions: retry, aliases, locked answers, duplicates and D1 counts passed')

// A rejoin resumes from the same result. A viewer cannot drive a paused room.
r=await request(0,'create',{}, {limit:2,length:5,recent:['coffee']})
const spectator=r.displayKey
await request(1,'join',r,{recent:['marketfruit']})
r=await request(0,'start',r)
const roomBody=()=>JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(r.code).first().body)
const body=roomBody()
for(const k of ['aleph','coffee','marketfruit','lex573d5c4bbe9c'])assert(!body.deck.includes(k)&&body.q.id!==k)
time=r.end
r=await request(0,'sync',r)
assert.equal(r.phase,'results')
time+=12000
assert.equal((await request(0,'sync',r)).autoAt,undefined)
assert.equal((await request(12,'display',r,{token:spectator})).phase,'results')
r=await request(1,'sync',r)
assert.equal(r.number,2)
assert.equal(r.start,time)
assert.equal(r.end-time,25000)
const old=roomBody()
old.bankVersion=5;old.deck=['aleph','lex573d5c4bbe9c','coffee']
DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(old),r.code).run()
time=r.end
await request(0,'sync',r)
r=await request(1,'sync',r)
time=r.autoAt
r=await request(1,'sync',r)
assert.equal(r.q.id,'coffee')
console.log('Shared five-second transitions, paused room, cross-room history and legacy deck migration passed')

// Upgrade a running v6 race with the retired duplicate still in its queue.
const v6=roomBody()
v6.bankVersion=6;v6.deck=['link974ae90ff47c','sea'];delete v6.legacyRace
DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(v6),r.code).run()
time=r.end
await request(0,'sync',r)
r=await request(1,'sync',r)
time=r.autoAt
r=await request(1,'sync',r)
assert.equal(r.q.id,'sea')
assert.equal(roomBody().legacyRace,true)
assert.equal(roomBody().bankVersion,9)
console.log('Running v6 round keeps the remaining deck and skips the retired prompt')

// A tab from the 1,200-prompt release can only validate its original bank.
const v7=roomBody()
v7.bankVersion=7
delete v7.editionRace
delete v7.legacyRace
v7.deck=['sf233f1e35201','marketfruit']
DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(v7),r.code).run()
time=r.end
await request(0,'sync',r)
r=await request(1,'sync',r)
time=r.autoAt
r=await request(1,'sync',r)
assert.equal(r.q.id,'marketfruit')
assert.equal(roomBody().editionRace,true)
assert.equal(roomBody().bankVersion,9)
console.log('Running v7 race preserves the unplayed, supported queue')

// A v8 client and a pre-rollout room must never be dealt an unknown ID,
// even if the unplayed remainder contains only retired entries.
let mixed=await request(0,'create',{}, {limit:2,length:5,raceSeen:'A'.repeat(504)})
await request(1,'join',mixed)
mixed=await request(0,'start',mixed)
const readMixed=()=>JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(mixed.code).first().body)
const cached=readMixed()
assert(cached.v8Race)
assert(cached.deck.every(id=>questions.get(id).approved&&!id.startsWith('q-')))
cached.bankVersion=8
delete cached.v8Race
cached.deck=['oldride','clocks','aleph','q-ancient','class']
DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(cached),mixed.code).run()
time=mixed.end
mixed=await request(0,'sync',mixed)
time=mixed.autoAt
mixed=await request(1,'sync',mixed)
assert.equal(mixed.q.id,'class')
assert.equal(mixed.q.main,'מקצוע בבית ספר')
assert.equal(mixed.q.mode,'rare')
assert(readMixed().v8Race)
console.log('Mixed v8 and current clients stay on reviewed categories and share one title')

// After the reveal each result carries the share of earlier rounds that chose
// the same answer. During play neither the snapshot nor the question holds it.
const chef=questions.get('chef')
for(const [key,n] of [['@total',200],['@rounds',30],['טיגונ',30]])
 DB.prepare('INSERT OR REPLACE INTO question_counts VALUES(?,?,?)').bind('chef',key,n).run()
let shared=await request(0,'create',{}, {limit:2,length:5})
await request(1,'join',shared)
{
 const entry=JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(shared.code).first().body)
 entry.bankVersion=5;entry.deck=['chef']
 DB.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(entry),shared.code).run()
}
shared=await request(0,'start',shared)
time=shared.start+350
shared=await request(0,'sync',shared)
assert.equal(shared.q.id,'chef')
const stored=JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(shared.code).first().body)
assert.deepEqual({...stored.share,keys:{...stored.share.keys}},{total:200,keys:{...stored.share.keys,'טיגונ':15}})
assert(Object.values(stored.share.keys).every(pct=>pct>=1)&&!('share' in stored.q))
const rare=chef.rows[5].find(w=>!countKey('chef',questions.get('chef').map.get(w)?.key||w))
assert(rare)
const during=await request(0,'answer',shared,{word:'טיגון'})
assert(!JSON.stringify(during).includes('share')&&!JSON.stringify(during).includes('"pct"'))
assert(!JSON.stringify(await request(12,'display',shared,{token:shared.displayKey||stored.displayKey})).includes('share'))
shared=await request(1,'answer',shared,{word:rare})
assert.equal(shared.phase,'results')
assert.deepEqual(shared.players.map(p=>p.result.share),[{of:200,pct:15},{of:200,pct:0}])
assert.deepEqual((await request(12,'display',shared,{token:stored.displayKey})).players[0].result.share,{of:200,pct:15})
console.log('Answer share stays on the server until the reveal and covers earlier rounds only')
