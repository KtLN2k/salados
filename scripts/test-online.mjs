import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'
const questions=runInNewContext(readFileSync('worker/bank.js','utf8')+';questionIndex')
const DB=dbForPreview()
const tokens=Array.from({length:100},()=>crypto.randomUUID())
let time=Date.now()
Date.now=()=>time
async function request(i,action,state={},opts={},expected=200){
 const resp=await worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[i],action,name:'שחקן '+i,code:state.code,turn:state.turn,...opts})}),{DB})
 const data=await resp.json()
 assert.equal(resp.status,expected,action+' '+i+' '+(data.error||''))
 assert(!tokens.some(token=>JSON.stringify(data).includes(token)))
 return data
}
const start=performance.now()
assert((await request(0,'find')).waiting)
await request(0,'cancelSearch')
assert((await request(0,'find')).cancelled)
assert((await request(1,'find')).waiting)
time+=9000
assert((await request(2,'find')).waiting)
const paired=await request(3,'find')
assert.equal((await request(2,'find')).code,paired.code)
assert.equal((await request(3,'sync',paired)).phase,'ready')
time+=12000
assert.equal((await request(3,'sync',paired)).reason,'unconfirmed')
const pair=async (i,recent=[])=>{
 assert((await request(i,'find')).waiting)
 const room=await request(i+1,'find')
 const waiting=await request(i,'sync',room,{recent:recent.slice(0,7)})
 assert.equal(waiting.phase,'ready')
 assert.equal(waiting.players.length,2)
 assert(!waiting.players.some(p=>p.name.includes('שחקן ')))
 assert(!waiting.displayKey&&!waiting.q&&!waiting.start)
 const ready=await request(i+1,'sync',room,{recent:recent.slice(7)})
 assert(ready.duel&&ready.phase==='play'&&ready.host===0&&!ready.q)
 return ready
}
let r=await pair(4)
for(const act of ['join','sync','display'])await request(0,act,r,{},403)
for(const act of ['again','next','start','final','done'])await request(4,act,r,{},403)
const seen=new Set()
for(let n=1;n<=7;n++){
 assert.equal(r.number,n)
 assert.equal(r.end-r.start,25000)
 time=r.start+500
 r=await request(4,'sync',r)
 assert(!seen.has(r.q.id));seen.add(r.q.id)
 assert(questions.get(r.q.id).approved&&r.q.mode==='rare')
 assert.equal(r.q.main,questions.get(r.q.id).main)
 const word=questions.get(r.q.id).rows[1][0]
 assert((await request(4,'answer',r,{word:'zzzxxzz'})).note)
 await request(4,'answer',r,{word})
 await request(4,'answer',r,{word},409)
 assert(!(await request(5,'sync',r)).players.some(p=>p.result||p.word))
 r=await request(5,'answer',r,{word})
 assert.equal(r.phase,'results')
 assert(r.players[0].total===r.players[1].total&&r.players[0].result.score>0)
 assert.equal(r.autoAt,r.revealed+5000)
 assert.equal(r.last,n===7)
 time=r.autoAt-1
 assert.equal((await request(4,'sync',r)).phase,'results')
 time+=10
 r=await request(5,'sync',r)
}
assert.equal(r.reason,'complete')
const done=r
await request(4,'leave',done)
assert.equal((await request(5,'sync',done)).players.filter(p=>!p.out).length,2)
const prior=[...seen,...[...questions.keys()].filter(k=>!seen.has(k)).slice(0,7)]
r=await pair(6,prior)
const saved=JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(r.code).first().body)
assert(prior.every(id=>!saved.deck.includes(id)&&saved.q.id!==id))
assert(!saved.avoid&&!r.avoid)
await request(6,'leave',r)
assert.equal((await request(7,'sync',r)).reason,'abandoned')
r=await pair(8)
for(let j=0;j<5;j++){time+=5000;r=await request(8,'sync',r)}
assert.equal(r.reason,'abandoned')
r=await pair(33)
time=r.start+500
r=await request(33,'sync',r)
await request(33,'answer',r,{word:questions.get(r.q.id).rows[0][0]})
time+=14500
await request(33,'sync',r);await request(34,'sync',r)
time=r.end+1
await request(33,'leave',r)
assert.equal((await request(34,'sync',r)).reason,'abandoned')
const crowd=Array.from({length:20},(_,i)=>i+10)
await Promise.all(crowd.map(i=>request(i,'find')))
time+=1500;await Promise.all(crowd.map(i=>request(i,"find")));time+=1500
const matches=await Promise.all(crowd.map(i=>request(i,'find')))
assert(matches.every(m=>m.code&&matches.filter(n=>n.code===m.code).length===2))
assert.equal(new Set(matches.map(r=>r.code)).size,10)
const cancel=await request(12,'cancelSearch')
assert.equal(cancel.code,matches[2].code)
await request(12,'leave',cancel)
assert.equal((await request(crowd.find(i=>i!==12&&matches[i-10].code===cancel.code),'sync',cancel)).reason,'unconfirmed')
console.log('Duel queue, cancellation, expiry, concurrent pairing, disconnect, rematch and 7 auto rounds passed',Math.round(performance.now()-start),'ms')
const bench=performance.now()
r=await request(10,'create',{},{limit:20,unique:false})
await request(10,'start',r,{},400)
await Promise.all(crowd.slice(1).map(i=>request(i,'join',r)))
await request(30,'join',r,{},400)
r=await request(10,'start',r)
assert.equal(r.players.length,20)
assert.equal(new Set(r.players.map(p=>p.tone)).size,20)
time=r.start+100
r=await request(10,'sync',r)
const word=questions.get(r.q.id).rows[4][0]
await Promise.all(crowd.map(i=>request(i,'answer',r,{word})))
const results=await Promise.all(crowd.map(i=>request(i,'sync',r)))
assert.equal(new Set(results.map(s=>s.revealed)).size,1)
time=results[0].autoAt-1
const resumed=await request(27,'sync',r)
assert.equal(resumed.me,results[17].me)
assert.deepEqual(resumed.players,results[17].players)
assert.equal(resumed.revealed,results[17].revealed)
time+=1
const continued=await Promise.all(crowd.map(i=>request(i,'sync',r)))
assert.equal(new Set(continued.map(s=>s.turn)).size,1)
assert(continued.every(s=>s.number===2&&s.q&&s.start===time&&s.players.every(p=>!p.done&&!p.result)))
assert.deepEqual(continued[0].players.map(p=>p.total),resumed.players.map(p=>p.total))
for(const s of results){
 assert.equal(s.phase,'results')
 assert(s.players.every(p=>p.total>0&&p.total===s.players[0].total))
 assert.deepEqual(s.players,results[0].players)
}
console.log('20 concurrent seats, answers and synchronized totals passed',Math.round(performance.now()-bench),'ms on local sqlite')

// Replay only approved concepts from past choices. This isolated database
// also exercises a cold start, late polls and a simultaneous human pairing.
{
 const db=dbForPreview()
 const one=sql=>db.prepare(sql).bind().first()
 const person={nickname:'אור',profile:crypto.randomUUID(),fruit:2}
 const call=async(token,action,r={},extra={})=>{
  const data={action,token,code:r.code,turn:r.turn,...person,...extra}
  const response=await worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}),{DB:db})
  const view=await response.json()
  assert.equal(response.status,200,view.error)
  assert(!JSON.stringify(view).includes(token))
  assert(!view.computerMove&&!view.played)
  return view
 }
 const wait=async token=>{
  const queue=await call(token,'find')
  assert.equal(queue.computerAt,time+10000)
  time+=6000
  assert.equal((await call(token,'find')).computerAt,queue.computerAt)
  time+=3999
  assert((await call(token,'computer')).waiting)
  time++
 }
 const chosen=new Map()
 for(const t of questions.values()){
  if(!t.approved||t.type!=='R'||t.archived||t.redirect)continue
  const e=t.entries.find(e=>e.i===4)
  if(!e)continue
  chosen.set(t.id,e)
  for(const key of ['@rounds','@total',e.key])db.prepare('INSERT INTO question_counts VALUES(?,?,1)').bind(t.id,key).run()
  if(chosen.size===7)break
 }
 const token=crypto.randomUUID()
 assert((await call(token,'computer')).cancelled)
 await wait(token)
 const [room,again]=await Promise.all([call(token,'computer'),call(token,'computer')])
 assert(room.code&&room.code===again.code)
 assert.equal(one('SELECT count(*) n FROM rooms').n,1)
 assert.equal((await call(person.profile,'board')).waitingCount,0)
 assert.equal((await call(person.profile,'board')).online,1)
 let state=await call(token,'sync',room)
 const used=new Set()
 for(let i=1;i<=7;i++){
  assert(state.computer&&state.duel&&!state.ranked&&state.number===i)
  assert.equal(state.players[0].name,'המחשב')
  time=state.start+200
  state=await call(token,'sync',state)
  const id=state.q.id,expected=chosen.get(id)
  assert(expected&&!used.has(id),id)
  used.add(id)
  const word=questions.get(id).rows[0][0]
  if(i===1){
   time=state.start+15000
   state=await call(token,'sync',state)
   assert(state.players[0].done&&!state.players[0].result)
   assert(!JSON.stringify(state).includes(expected.word))
   time=state.end+50
   state=await call(token,'sync',state)
  }else{
   state=await call(token,'answer',state,{word})
   assert.equal(state.phase,'play')
   assert(!state.players[0].done)
   time=state.start+14000
   state=await call(token,'sync',state)
  }
  assert.equal(state.phase,'results')
  const bot=state.players[0].result
  assert.equal(bot.word,expected.word)
  assert.equal(bot.rank,4)
  assert(bot.score>=524&&bot.score<=543)
  assert.equal(db.prepare('SELECT uses FROM question_counts WHERE topic=? AND answer_key=?').bind(id,expected.key).first().uses,1)
  time=state.autoAt
  state=await call(token,'sync',state)
 }
 assert.equal(state.reason,'complete')
 assert(!state.replay)
 assert.equal(one('SELECT count(*) n FROM duel_scores').n,0)
 assert.equal(one("SELECT sum(uses) n FROM question_counts WHERE answer_key='@total'").n,13)
 db.prepare('DELETE FROM question_counts').bind().run()
 const cold=crypto.randomUUID()
 await wait(cold)
 state=await call(cold,'sync',await call(cold,'computer'))
 time=state.start+14000
 state=await call(cold,'sync',state)
 assert(state.players[0].done&&!state.players[0].result)
 state=await call(cold,'answer',state,{word:questions.get(state.q.id).rows[0][0]})
 assert(state.players[0].result.score>0&&state.players[0].result.rank<=2)
 await call(cold,'leave',state)
 const daily=crypto.randomUUID()
 await wait(daily)
 await call(daily,'cancelSearch')
 assert((await call(daily,'computer')).cancelled)
 const race=crypto.randomUUID()
 await wait(race)
 const [choice,other]=await Promise.all([call(race,'computer'),call(crypto.randomUUID(),'find',{},{nickname:'גיל',profile:crypto.randomUUID()})])
 assert(choice.code&&(other.waiting||other.code===choice.code))
 assert.equal(one('SELECT count(*) n FROM rooms').n,3)
 console.log('10s queue, explicit computer choice, private history, seven unranked rounds, cold start and racing claims passed')
}
