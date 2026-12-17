import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'
const questions=runInNewContext(readFileSync('web/bank.js','utf8')+';questionIndex')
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
