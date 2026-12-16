import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext,Script} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'
const read=f=>readFileSync('web/ziko-'+f+'.js','utf8')
for(const f of ['data','engine','art','rooms'])new Script(read(f))
new Script(readFileSync('web/ziko.js','utf8'))
const [Z,data]=runInNewContext(read('data')+'\n'+read('engine')+'\n;[Ziko,zikoData]')
const valid=q=>q.gap&&q.choices?q.gap:q.answer
let checked=0
assert.equal(Z.ms,30000)
assert.equal(Z.rounds,7)
assert.equal(Z.runners.length,4)
for(const p of Z.puzzles){
 const q={kind:'letter',...p}
 for(const w of [p.example,p.other]){
  assert(Z.check(q,w),w+' '+p.group)
  assert(!Z.check(q,'9'+w))
  assert(!Z.check(q,'שגוי'+w))
 }
}
for(const k of ['nature','land','hebrew','words'])assert.equal(new Set(data[k].map(row=>row[1])).size,data[k].length,'Duplicate '+k)
for(const grade of [1,2,3,4,5,6]){
 for(const subject of Object.keys(Z.subjects)){
  const played=[]
  for(let i=0;i<50;i++){
   const qs=Z.deck(grade,subject,played.slice(-200))
   assert.equal(qs.length,7)
   if(subject==='math')assert.equal(new Set(qs.map(q=>q.id.split(':')[1])).size,7)
   assert(!qs.some(q=>q.prompt.includes('undefined')))
   assert.equal(new Set(qs.map(q=>q.id)).size,7)
   if(subject==='mix')assert.equal(new Set(qs.map(q=>q.subject)).size,4)
   for(const q of qs){
    checked++
    if(grade===1)assert(q.choices)
    assert(q.hint&&q.why&&q.prompt&&q.answer)
    if(subject!=='mix')assert.equal(q.subject,subject)
    const hit=Z.check(q,valid(q))
    assert(hit,JSON.stringify(q))
    assert(!Z.check(q,'!?!'))
    assert(Z.award(hit,grade,29000,0,0,1)>=500)
    if(q.choices){
     assert.equal(q.choices.filter(c=>Z.check(q,c)).length,1,JSON.stringify(q))
     assert.equal(new Set(q.choices).size,q.choices.length)
     assert(q.choices.length>=3)
    }
    if(q.valid){
     assert(q.valid.length>1)
     for(const v of q.valid)assert(Z.check(q,v))
    }
    if(q.kind==='missing'&&!q.choices)assert(Z.check(q,q.gap))
    played.push(q.id)
   }
  }
 }
 for(const type of Z.mathSet(grade))for(let i=0;i<55;i++){
  const q=Z.typedMath(grade,type,!!(i%2))
  assert(Z.check(q,q.answer))
  const val=Number(q.answer)
  assert(Number.isInteger(val)&&val>=0&&val<=Z.caps[grade],q.id)
  if(q.valid)assert(q.valid.every(x=>Number(x)<=Z.caps[grade]))
  if(type==='digits'){
   const sum=+q.prompt.match(/\d+/)[0]
   const n=q.prompt.includes('אי־')?1:0
   for(let m=10;m<=99;m++)assert.equal(!!Z.check(q,String(m)),m%2===n&&m%10+Math.floor(m/10)===sum)
  }
  if(type==='both'||type==='multiple'){
   const [from,to,a,b=1]=q.prompt.match(/\d+/g).map(Number)
   for(let m=from;m<=to;m++)assert.equal(!!Z.check(q,String(m)),m>from&&m<to&&!(m%a)&&!(m%b))
  }
 }
}
assert.equal(Z.award({rare:0},1,1,0,0,0),Z.award({rare:0},1,30000,0,0,0))
assert.equal(Z.award({rare:0},3,1,0,0,0),571)
assert.equal(Z.award({rare:0},3,30000,0,6,0),1200)
assert.equal(Z.award({rare:0},3,0,0,6,0),0)
assert.equal(Z.award({rare:5},6,30000,5,6,0),2000)
assert.throws(()=>Z.deck(7,'words'))
assert.throws(()=>Z.deck(1,'__proto__'))
console.log({checked,land:data.land.length,nature:data.nature.length,hebrew:data.hebrew.length,words:data.words.length,letter:Z.puzzles.length,groups:data.groups.length,math:Z.mathSet(6).length})
const DB=dbForPreview()
const tokens=Array.from({length:11},()=>crypto.randomUUID())
let time=Date.now()
Date.now=()=>time
async function api(i,action,s={},params={},expected=200,kind='ziko'){
 const req=new Request('https://example.org/api/'+kind,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[i],action,code:s.code,turn:s.turn,name:'PRIVATE',fruit:i%4,...params})})
 const res=await worker.fetch(req,{DB})
 const d=await res.json()
 assert.equal(res.status,expected,[action,i,d.error].join(' '))
 assert(!tokens.some(t=>JSON.stringify(d).includes(t)))
 if(kind==='ziko')assert(!JSON.stringify(d).includes('PRIVATE'))
 return d
}
const stored=s=>JSON.parse(DB.prepare('SELECT body FROM rooms WHERE code=?').bind(s.code).first().body)
for(const path of ['/ziko','/ziko/','/ziko?room=123456','/']){
 const reply=await worker.fetch(new Request('https://example.org'+path),{DB})
 assert.equal(reply.status,200)
 assert.equal((await reply.text()).includes('ziko-rooms.js'),path!=='/')
}
await api(0,'create',{},{grade:8,subject:'land'},400)
await api(0,'create',{},{grade:1,subject:['math']},400)
let r=await api(0,'create',{},{grade:1,subject:'mix',teams:true,unique:true,length:20})
assert.equal(r.length,7);assert.equal(r.unique,false);assert.equal(r.teams,false)
const other=await api(0,'create',{},{},200,'room')
await api(0,'sync',other,{},404)
await api(0,'sync',r,{},404,'room')
await api(0,'start',r,{},400)
await api(1,'join',r)
assert.equal(stored(r).players.length,2)
assert(!JSON.stringify(stored(r)).includes('PRIVATE'))
await api(1,'start',r,{},403)
let lastScore=0
for(let index=0;index<7;index++){
 const prev=r
 r=await api(0,index?'next':'start',r)
 assert.equal(r.end-r.start,30000)
 assert.equal(r.q,null);assert.equal(r.number,index+1)
 await api(0,'answer',r,{word:'0'},409)
 time=r.start+100
 r=await api(1,'sync',r)
 const q=stored(r).q,word=valid(q)
 for(const field of ['gap','answer','why','valid','id','group'])assert(!Object.hasOwn(r.q,field))
 await api(0,'answer',prev,{word},409)
 const retry=await api(0,'answer',r,{word:'PRIVATE'})
 assert(!retry.players[0].done&&retry.note)
 assert.equal(retry.end,r.end)
 assert(!JSON.stringify(stored(r)).includes('PRIVATE'))
 const locked=await api(0,'answer',r,{word,score:999999})
 assert(locked.players[0].done)
 assert(!locked.players[0].result)
 assert(!locked.q.answer)
 await api(0,'answer',r,{word},409)
 time+=300
 r=await api(1,'answer',r,{word})
 assert.equal(r.phase,'results')
 assert.equal(r.q.answer,q.answer)
 const delta=index===6?2:1
 assert.equal(r.players[1].result.score-r.players[0].result.score,70*delta)
 assert.equal(r.players[0].total,lastScore+(500+40*Math.min(index,5))*delta)
 lastScore=r.players[0].total
 assert.equal((await api(1,'sync',r)).players[0].total,lastScore)
}
r=await api(0,'final',r)
assert.equal(r.phase,'final')
assert.equal(DB.prepare('SELECT count(*) AS n FROM question_counts').bind().first().n,0)
r=await api(0,'again',r)
for(let i=2;i<10;i++)r=await api(i,'join',r)
assert.equal(r.players.length,10)
assert.equal(new Set(r.players.map(p=>p.name)).size,10)
await api(10,'join',r,{},400)
r=await api(0,'start',r)
time=r.end+2
r=await api(1,'sync',r)
assert.equal(r.phase,'results')
assert(r.players.every(p=>!p.total))
console.log('Ziko rooms, retries, timing, privacy, scoring, capacity and isolation OK')
