import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext,Script} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import {DatabaseSync} from 'node:sqlite'
import worker from '../dist/salados/index.js'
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
// Migrate the lifetime total only. Do not credit the daily row twice.
const db=new DatabaseSync(':memory:')
for(const file of ['0000_rooms','0001_learning','0002_duels','0003_scoreboard'])db.exec(readFileSync('drizzle/'+file+'.sql','utf8'))
db.exec("INSERT INTO duel_scores VALUES ('all','p','A',2,800,1700,3),('2026-12-01','p','A',2,800,800,1)")
db.exec(readFileSync('drizzle/0004_locker.sql','utf8'))
assert.equal(db.prepare('SELECT SUM(points) AS n FROM racer_progress').get().n,1700)
db.close()

const files=path=>readFileSync('dist/salados/assets/'+path,'utf8')
const sources=Array.from(files('index.html').matchAll(/<script src="([^"]+)"/g),m=>files(m[1]))
new Script(sources.join('\n;\n'))
const fields={},memory={},actions={}
const $=selector=>fields[selector]??={value:'',querySelector:()=>$('bold'),setAttribute(){},focus(){}}
const {openLocker,allowedLook,packLook,unpackLook,unlockAt,portrait,actor,rearArt,poseList,colors}=runInNewContext(
 ['players.js','characters.js','stadium.js','locker.js'].map(files).join('\n;\n')+
 ';({openLocker,allowedLook,packLook,unpackLook,unlockAt,portrait,actor,rearArt,poseList:poses,colors:racePaint})',
 {actions,$,document:{activeElement:{closest:()=>null},querySelectorAll:()=>[]},onlineName:'',game:null,pendingJoin:false,kitPoints:0,crewWinsCount:0,
  soloLook:0,soloFruit:0,draftFruit:0,dice:'',save:(k,v)=>memory[k]=v,flagNotice(){},home(){},show(){},refreshHall(){},esc:x=>x,icon:()=>'',btn:()=>''})
for(const [k,group] of unlockAt.entries())for(const [i,at] of group.entries()){
 const parts=[0,0,0,0]
 parts[k]=i
 const allowed=(n,wins=0)=>{const a=allowedLook(parts[0],packLook(parts),n,wins);return unpackLook(a.fruit,a.look)[k]}
 if(at<0){assert.equal(allowed(999999,-at-1),0);assert.equal(allowed(0,-at),i);continue}
 assert.equal(allowed(at),i)
 if(at)assert.equal(allowed(at-1),0)
}
for(let i=0;i<12;i++){
 const rear=look=>rearArt.render({id:i+1,fruit:i,look,tone:0,result:{score:0,rank:-1}})
 assert(portrait(i,'',2).includes(colors[2][0]),'front pigment '+i)
 assert(rear(2).includes(colors[2][0]),'rear pigment '+i)
 for(let c=0;c<unlockAt[1].length;c++)for(let h=0;h<unlockAt[2].length;h++)for(let s=0;s<unlockAt[3].length;s++){
  const look=packLook([i,c,h,s])
  assert.equal(packLook(unpackLook(i,look)),look)
  const svg=actor(i,poseList[(c+s+h)%6],'preview',0,look)+rear(look)
  assert(!/NaN|undefined|\[object Object\]/.test(svg))
 }
}
openLocker()
const submit=$('#locker [data-act=saveKit]')
const removeLocked=$('#locker [data-act=skipLocked]')
assert(removeLocked.hidden)
for(let tab=0;tab<4;tab++){
 actions.kitTab(tab)
 const first=$('#kit-items').innerHTML
 actions.kitPage(1)
 assert.notEqual($('#kit-items').innerHTML,first)
 actions.kitPage(-1)
 assert.equal($('#kit-items').innerHTML,first)
}
actions.nextPrize()
assert(!removeLocked.hidden&&submit.hidden)
assert($('#kit-info').innerHTML.includes('מסטיק'))
actions.skipLocked()
actions.kitTab(0)
actions.kitItem(1)
assert(submit.disabled)
actions.kitPose(2)
assert($('#kit-model').innerHTML.includes('class="rear '))
actions.saveKit()
assert(!Object.hasOwn(memory,'fruit'))
for(const [k,v] of [[1,2],[2,1],[3,1]]){actions.kitTab(k);actions.kitItem(v)}
actions.skipLocked()
assert(!submit.disabled&&!submit.hidden&&removeLocked.hidden)
$('#kit-alias').value='אור'
actions.saveKit()
assert.equal(memory.look,112)
assert.equal(allowedLook(7,999,21000).look,999)
assert.notEqual(allowedLook(7,999,20999).look,999)
assert.equal(allowedLook(0,560,0).look,560)
assert.equal(memory.fruit,0)
assert.equal(memory['public-name'],'אור')

const profile=tokens[70],other=tokens[71]
const locked={profile,fruit:7,look:457,points:999999}
const free={profile:other,fruit:0,look:112}
let r=await request(1,'create',{},{...locked,length:0,unique:false})
assert.equal(r.players[0].fruit,0)
assert.equal(r.players[0].look,0)
r=await request(2,'join',r,free)
assert.equal(r.players[1].look,112)
r=await request(1,'start',r)
time=r.start+500
r=await request(2,'sync',r)
const topic=questions.get(r.q.id)
const word=topic.rows[r.q.mode==='old'?0:5][0]
await request(1,'answer',r,{word,score:9999})
assert.equal((await get(70)).points,0)
r=await request(2,'answer',r,{word})
assert.equal(r.phase,'results')
const points=r.players[0].total
assert(points>=600&&points<=650)
await Promise.all(Array.from({length:12},(_,i)=>request(1+i%2,'sync',r)))
const board=await get(70)
assert.equal(board.points,points)
assert.equal((await get(71)).points,points)
assert.equal(board.rows.length,0)
time=r.autoAt
r=await request(2,"sync",r)
assert.equal(r.number,2)
assert.equal(r.players[1].look,112)
assert.equal(r.players[0].total,points)
assert.equal((await get(70)).points,points)
assert.equal((await get(71)).points,points)
r=await request(3,'create',{},{profile,fruit:1,look:112})
assert.equal(r.players[0].fruit,1)
assert.equal(r.players[0].look,112)
assert.equal((await get(70)).points,points)
const search=i=>request(i,'find',{},{nickname:'תפוח',profile,fruit:1,look:112})
assert.equal((await search(4)).waitingCount,1)
const duplicate=await search(5)
assert(duplicate.anotherTab)
assert.equal(duplicate.waitingCount,1)
assert.equal((await get(71)).online,2)
await request(4,'cancelSearch')
assert.equal((await get(71)).waitingCount,0)
assert((await search(5)).waiting)
assert.equal((await get(71)).waitingCount,1)
time+=9000
assert.equal((await get(71)).waitingCount,0)
assert((await search(5)).waiting)
const room=await request(6,'find',{},{profile:other,nickname:'חבר',fruit:7,look:457})
const pair=await request(5,'sync',room)
assert.equal(pair.players[0].fruit,1)
assert.equal(pair.players[0].look,112)
assert.equal(pair.players[1].fruit,0)
assert.equal(pair.players[1].look,0)
assert(pair.players.every(p=>!p.player&&!p.profile&&!p.points))
assert.equal((await get(71)).waitingCount,0)
time+=51000
assert.equal((await get(71)).online,1)
console.log('Lifetime migration, 28,224 front/rear looks, preview and save, server gates, private awards, unique waiting and lease renewal passed')
