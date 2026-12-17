import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/salados/index.js'
const sparkFor=runInNewContext(readFileSync('tools/spark.js','utf8')+';sparkFor')
const DB=dbForPreview()
const tokens=Array.from({length:40},()=>crypto.randomUUID())
let time=Date.parse('2026-12-17T18:00Z')
Date.now=()=>time
const request=async (i,extra={},status=200)=>{
 const response=await worker.fetch(new Request('https://local.test/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[i],action:'spark',...extra})}),{DB})
 const d=await response.json()
 assert.equal(response.status,status,JSON.stringify(d))
 assert(!JSON.stringify(d).includes(tokens[i]))
 return d
}
const vote=(i,day,answer,status)=>request(i,{action:'sparkVote',day,answer},status)
const first=await request(0)
assert.deepEqual(Object.keys(first).sort(),['art','day','kind','options','prompt'])
assert.equal(first.day,'2026-12-17')
assert.equal(first.art.chests.length,3)
const candidates=[0,1,2].filter(x=>[x!==1,x===0,x!==0].filter(Boolean).length===1)
assert.deepEqual(candidates,[sparkFor(first.day).correct])
const weekdays=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת']
let calendarQuestions=0
for(const invalid of [null,true,'1',-1,4,0.5,{}])await vote(0,first.day,invalid,400)
assert(!(await request(0)).result)
await Promise.all(Array.from({length:20},(_,i)=>vote(0,first.day,i%4)))
let current=await request(0)
assert.equal(current.result.total,1)
assert(!(await request(1)).result)
await Promise.all(Array.from({length:20},(_,i)=>vote(i+1,first.day,i%4)))
const updated=await request(1)
assert.equal(updated.result.total,21)
assert.equal(updated.result.matched,5+Number(current.result.distribution[0].mine))
assert.equal(updated.result.passed,updated.result.distribution[1].n)
assert.equal(updated.result.failed+updated.result.passed,21)
assert.deepEqual(await vote(0,first.day,2),await request(0))
time=Date.parse('2026-12-17T22:00Z')
await vote(0,first.day,1,409)
const day2=(await request(0)).day
assert.equal(day2,'2026-12-18')
assert(!(await request(0)).result)
await vote(0,day2,'1e1',400)
assert((await vote(0,day2,'011')).result.won)
assert.equal((await vote(1,day2,'11')).result.matched,2)
for(let i=2;i<=15;i++)await vote(i,day2,String(i+20))
assert.equal((await request(15)).result.distribution.reduce((s,o)=>s+o.n,0),16)
time+=86400000
const day3=(await request(0)).day
await vote(0,day3,'<script>',400)
await vote(0,day3,'',400)
assert((await vote(0,day3,' אֲבַטִּיחַ ')).result.won)
await vote(1,day3,'שלום')
const text=await vote(2,day3,'שָׁלוֹם')
assert.equal(text.result.matched,2)
assert.equal(text.result.failed,2)
assert(!JSON.stringify(text).includes('שלום'))
assert(!JSON.stringify(await request(0)).includes('שלום'))
const prompts=new Set()
for(let i=0;i<371;i++){
 time=Date.parse('2026-12-17T12:00Z')+86400000*i
 const d=await request(36)
 assert(!d.result&&!d.why&&!d.answers&&!d.correct&&!d.solution)
 const c=sparkFor(d.day)
 assert(c.why.length>20&&c.answers[c.correct])
 if(c.kind==='choice')assert.equal(new Set(d.options).size,4,JSON.stringify(d))
 else assert(!d.options)
 const calendar=c.prompt.match(/^שלשום היה יום (.+?)\. איזה יום יהיה בעוד (\d+) ימים מהיום/)
 if(calendar){
  const start=weekdays.indexOf(calendar[1])
  assert.notEqual(start,-1)
  const date=new Date(Date.UTC(2026,0,4+start))
  date.setUTCDate(date.getUTCDate()+2+Number(calendar[2]))
  assert.equal(c.answers[c.correct],weekdays[date.getUTCDay()])
  calendarQuestions++
 }
 prompts.add(JSON.stringify([d.prompt,d.art]))
 const solved=await vote(36,d.day,c.kind==='choice'?c.correct:c.answers[c.correct].split('|')[0])
 assert(solved.result.won,d.day)
 assert.equal(solved.result.distribution.filter(x=>x.mine).length,1)
 assert.equal(solved.result.distribution.reduce((s,x)=>s+x.n,0),solved.result.total)
}
assert.equal(prompts.size,371)
assert.equal(calendarQuestions,17)
time=Date.parse('2027-07-10T20:59:59Z')
assert.equal((await request(0)).day,'2027-07-10')
time+=1000
assert.equal((await request(0)).day,'2027-07-11')
console.log('Daily Spark: 371 cards, private answers, first ballot wins, distributions, typed variants, Israel time passed')
