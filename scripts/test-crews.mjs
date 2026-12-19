import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/salados/index.js'
const DB=dbForPreview()
for(const table of ['crew_results','crew_scores'])await DB.prepare('DROP TABLE '+table).bind().run()
const questions=runInNewContext(readFileSync('worker/bank.js','utf8')+';questionIndex')
let now=Date.parse('2026-12-19T20:00Z')
Date.now=()=>now
const users=Array.from({length:16},()=>crypto.randomUUID())
const request=async (i,action,state={},data={})=>{
 const body={action,token:users[i],name:'שחקן '+i,code:state.code,turn:state.turn,...data}
 const r=await worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{DB})
 const d=await r.json()
 assert.equal(r.status,200,JSON.stringify(d).slice(0,250))
 assert(!users.some(u=>JSON.stringify(d).includes(u)))
 return d
}
const get=async i=>(await request(i,'board',{}, {mode:'lobby',crews:true,side:1,wins:120,points:5000})).crew
const first=await get(0)
assert.equal(first.wins,0)
assert.equal(first.points,0)
const join=await Promise.all([0,1,2,3,4,5,6,7].map(get))
assert.equal(join[0].side,first.side)
assert.equal(join.filter(t=>t.side===0).length,4)
const opponent=join.findIndex(t=>t.side!==first.side),spectator=join.findIndex((t,i)=>i&&t.side===first.side)
async function runRace(winner,tie=false){
 const profile=users[winner],look=1010
 let s=await request(10,'create',{},{profile,fruit:9,look,unique:false})
 const equipped=s.players[0].look
 assert.equal(s.players[0].fruit,9)
 s=await request(11,'join',s,{profile:users[opponent],fruit:11})
 s=await request(10,'start',s)
 now=s.start+500
 s=await request(11,'sync',s)
 const q=questions.get(s.q.id)
 const word=q.rows[s.q.mode==='old'?0:5][0]
 s=await request(10,'answer',s,{word})
 assert(s.mine.length)
 s=await request(11,tie?'answer':'done',s,{word})
 assert.equal(s.phase,'results')
 const score=s.players[0].total
 assert(score>0)
 await Promise.all(Array.from({length:6},(_,j)=>request(10+j%2,'sync',s)))
 return {equipped,score}
}
const stage=await runRace(0)
assert.equal(stage.equipped,0)
const today=await get(0)
assert.equal(today.teams[first.side].score,stage.score)
assert.equal(today.points,stage.score)
assert.equal(today.teams[first.side].racers,1)
assert.equal(today.wins,0)
assert(!JSON.stringify(today).includes('player'))
now=Date.parse('2026-12-19T22:00Z')
const after=await get(0)
assert.equal(after.wins,1)
assert.equal(after.points,0)
assert.equal(after.last.day,'2026-12-19')
assert.equal(after.last.points,stage.score)
assert.equal((await get(opponent)).wins,0)
assert.notEqual((await get(opponent)).side,after.side)
assert.equal((await get(spectator)).wins,0)
assert.equal((await runRace(0,true)).equipped,1010)
now+=86400000
const tied=await get(0)
assert.equal(tied.last.red,tied.last.blue)
assert.equal(tied.wins,1)
assert.equal((await get(opponent)).wins,0)
assert.equal((await get(0)).wins,1)
console.log('Crews: automatic balance, private totals, atomic round credit, team win, tie, midnight and saved prize passed')
