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
const get=(i,mode='today')=>request(i,'board',{}, {mode})
time=Date.parse('2026-12-15T20:40:00Z')
assert.equal((await get(70)).online,1)
assert.equal((await get(70)).online,1)
await request(71,'pulse')
assert.equal((await get(70)).online,2)
assert.deepEqual(await get(70,'lobby'),{online:2,points:0})
time+=51000
assert.equal((await get(71)).online,1)
assert.equal((await get(71)).rows.length,0)
await request(8,'find',{},{profile:tokens[70],nickname:'<html>'},400)
await request(8,'find',{},{profile:tokens[70],nickname:'טל 0501234567'},400)
const search=(i,who,nickname)=>request(i,'find',{},{profile:tokens[who],nickname})
assert((await search(8,70,'פרי')).waiting)
assert((await search(9,70,'פרי')).waiting)
await request(8,'cancelSearch');await request(9,'cancelSearch')
async function match(index,who=70,alias='לימון טיל'){
 assert((await search(index,who,alias)).waiting)
 const room=await search(index+1,who+1,'תות בר')
 const a=await request(index,'sync',room)
 assert(a.players.every(p=>!p.player&&!p.token))
 assert.equal(a.players[0].name,alias)
 const state=await request(index+1,'sync',room)
 assert(state.ranked&&state.number===1)
 return state
}
async function playSeven(i,state,fast=true){
 let s=state
 const ids=[]
 for(let j=1;j<=7;j++){
  assert.equal(s.number,j)
  time=s.start+1000
  s=await request(i,'sync',s)
  ids.push(s.q.id)
  const rows=questions.get(s.q.id).rows
  const word=rows[fast?4:1][0]
  const pair=await Promise.all([request(i,'answer',s,{word,score:500000}),request(i+1,'answer',s,{word})])
  s=pair.find(x=>x.phase==='results')
  assert(s)
  assert(s.players[0].total===s.players[1].total)
  time=s.autoAt+1
  s=await request(i,'sync',s)
 }
 assert.equal(s.reason,'complete')
 assert(s.players.every(p=>p.best.score>0&&p.best.word))
 return {s,ids}
}
let {s,ids}=await playSeven(1,await match(1))
const first=s.players[0].total
assert(first>0&&first<=4550)
await Promise.all(Array.from({length:10},(_,i)=>request(i%2+1,'sync',s)))
assert.equal((await get(70,'total')).mine.score,first)
assert.equal((await get(70)).points,first)
assert.equal((await get(70)).rows.length,2)
assert((await get(70)).rows.every(x=>x.place===1&&!x.player))
assert(!(await get(72)).mine)
await request(3,'offer',s,{},403)
await request(1,'accept',s,{},409)
const offered=await request(1,'offer',s)
assert.equal(offered.replay.state,'waiting')
assert.equal((await request(2,'sync',s)).replay.by,offered.me)
await request(1,'accept',s,{},409)
await request(2,'withdraw',s,{},409)
const again=await request(2,'accept',s)
assert.equal(again.phase,'ready')
assert(!again.ranked&&again.players.every(p=>p.total===0&&!p.best))
await request(2,'accept',s,{},409)
const active=await request(1,'sync',again)
const rematch=await playSeven(1,active)
assert(!ids.some(k=>rematch.ids.includes(k)))
assert.equal((await get(70,'total')).mine.score,first)
s=rematch.s
assert.equal((await get(70)).points,first+s.players[0].total)
await request(1,'offer',s)
assert.equal((await request(2,'decline',s)).replay.state,'declined')
await request(1,'offer',s,{},409)
await request(2,'accept',s,{},409)
s=(await playSeven(4,await match(4,70,'ליים'),false)).s
const second=s.players[0].total
const best=Math.max(first,second)
assert.equal((await get(70)).mine.score,best)
assert.equal((await get(70,'total')).mine.score,first+second)
assert.equal((await get(70,'record')).mine.score,best)
assert.equal((await get(70)).mine.nickname,'ליים')
await request(4,'offer',s)
time+=25001
await request(5,'accept',s,{},409)
assert.equal((await request(5,'sync',s)).replay.state,'expired')
s=(await playSeven(6,await match(6,72))).s
await request(7,'leave',s)
assert.equal((await request(6,'sync',s)).replay.state,'left')
await request(6,'offer',s,{},409)
s=await match(10,76)
await request(10,'leave',s)
assert(!(await get(76)).mine)
assert((await get(70)).day==='2026-12-15')
time=Date.parse('2026-12-15T22:00:00Z')
assert.equal((await get(70)).day,'2026-12-16')
assert(!(await get(70,'total')).mine&&!(await get(70)).rows.length)
assert.equal((await get(70,'record')).mine.score,best)
time=Date.parse('2026-06-04T20:59:59Z')
assert.equal((await get(70)).day,'2026-06-04')
time+=1000
assert.equal((await get(70)).day,'2026-06-05')
console.log('Online presence, aliases, daily best and sum, lifetime best, ties, summer/winter midnights, rematches, duplicates, disconnect and withdrawal checks passed')

// More than one page of racers, a tied cutoff and a player outside the first 20.
for(let i=0;i<23;i++){
 DB.prepare('INSERT INTO duel_scores(period,player,nickname,fruit,best,total,games) VALUES (?,?,?,?,?,?,?)')
  .bind('all','local-'+i,'ספורט '+i,i%8,4510-i,4510-i,1).run()
}
const long=await get(70,'record')
assert.equal(long.rows.length,20)
assert(long.mine.place>20&&long.rows.every((r,i)=>r.place===i+1&&r.score===4510-i))
assert(!JSON.stringify(long).includes('local-'))
s=(await playSeven(20,await match(20,80,'תות בר'))).s
assert.equal((await get(81)).mine.nickname,'תות בר')
assert.notEqual(s.players[0].name,s.players[1].name)
await request(20,'offer',s)
assert.equal((await request(20,'withdraw',s)).replay.state,'withdrawn')
await request(21,'accept',s,{},409)
assert((await get(81)).mine.score>0)
console.log('Top 20 plus personal standing, matching aliases and inviter cancellation passed')
