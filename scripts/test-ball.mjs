import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker from '../dist/server/index.js'
const cards=runInNewContext(readFileSync("tools/ball.js","utf8")+";ballCards")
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
const raw=async r=>JSON.parse((await DB.prepare('SELECT body FROM rooms WHERE code=?').bind(r.code).first()).body)
for(const c of cards){
 assert(c.prompt.length<48&&c.prompt.trim())
 assert.equal(new Set(c.answers).size,3)
 assert(c.answers.every(x=>x.trim()&&x.length<22))
}
assert.equal(new Set(cards.map(c=>c.prompt+c.display)).size,cards.length)
const make=async n=>{
 const first=await request(0,'create',{}, {ball:true,teams:true,limit:2,length:5})
 assert(first.ball&&!first.teams&&!first.unique&&first.limit===10)
 await request(0,'start',first,{},400)
 for(let i=1;i<n;i++)await request(i,'join',first)
 if(n===10)await request(n,'join',first,{},400)
 const started=await request(0,'start',first)
 assert.equal(started.q,null)
 return started
}
let r=await make(10)
const displayKey=r.displayKey
const holder=()=>r.ball.holder-1
const open=async()=>{
 assert.equal(r.phase,'play')
 assert(!r.q&&!('queue' in r.ball))
 time=r.start
 r=await request(holder(),'sync',r)
 assert.equal(r.q.choices.length,3)
 assert(!('correct' in r.q))
 assert.equal((r.end-r.start)/1000,Math.max(5,11-r.ball.round))
 return (await raw(r)).q.correct
}
const advance=async()=>{
 time=r.revealed+1700
 r=await request(0,'sync',r)
}
await request(holder(),'answer',r,{choice:0},409)
let correct=await open()
const panel=await request(12,'display',r,{token:displayKey})
assert.deepEqual(panel.q,r.q)
assert.equal(panel.me,-1)
assert.equal(panel.players.length,10)
await request(12,'answer',r,{token:displayKey,choice:correct},403)
await request((holder()+1)%10,'answer',r,{choice:correct},403)
for(const choice of [-1,3,false,'1',null])await request(holder(),'answer',r,{choice},400)
for(const action of ['done','final','next'])await request(0,action,r,{},409)
const rotation=new Set(),seen=new Set()
let prev=-1
for(let i=0;i<cards.length;i++){
 if(i%10===0)rotation.clear()
 if(i)correct=await open()
 assert.equal(r.ball.round,Math.floor(i/10)+1)
 assert.notEqual(holder(),prev)
 assert(!rotation.has(holder()))
 prev=holder()
 rotation.add(prev)
 const key=r.q.prompt+r.q.display
 assert(!seen.has(key))
 seen.add(key)
 const old=r
 r=await request(prev,'answer',r,{choice:correct})
 assert.equal(r.phase,'results')
 assert.equal(r.ball.outcome,'hit')
 assert.equal(r.q.correct,correct)
 if(!i)await request(prev,'answer',old,{choice:correct},409)
 await advance()
}
for(let i=0;i<9;i++){
 correct=await open()
 const lost=holder()
 assert(!r.players[lost].knocked)
 if(i%2===0)r=await request(lost,'answer',r,{choice:(correct+1)%3})
 else{time=r.end;r=await request(lost,'sync',r)}
 assert.equal(r.ball.outcome,i%2?'timeout':'wrong')
 assert.equal(r.players[lost].knocked,true)
 assert.equal(r.players.filter(p=>!p.knocked).length,9-i)
 assert.equal((await request(lost,'sync',r)).phase,i===8?'final':'results')
 if(i<8)await advance()
}
assert.equal(r.ball.winner,r.players.find(p=>!p.knocked).id)
for(let i=0;i<10;i++)await request(i,'sync',r)
r=await request(0,'again',r)
assert(r.phase==='lobby'&&r.players.every(p=>!p.knocked)&&r.ball.round===0)
r=await request(0,'start',r)
assert.equal(r.players.length,10)
r=await make(3)
const left=holder()
await request(left,'leave',r)
await request(left,'sync',r,{},401)
r=await request((left+1)%3,'sync',r)
assert(r.ball.outcome==='left'&&r.phase==='results'&&r.host!==left+1)
time+=1800
r=await request((left+1)%3,'sync',r)
assert.notEqual(holder(),left)
await request((left+1)%3,'leave',r)
r=await request((left+2)%3,'sync',r)
assert.equal(r.phase,'final')
assert.equal(r.ball.winner,1+(left+2)%3)
r=await make(2)
for(let i=0;i<5;i++){
 const before=holder(),choice=await open()
 r=await request(before,'answer',r,{choice})
 await advance()
 assert.notEqual(holder(),before)
}
const idx=await open(),seat=holder()
const pair=await Promise.all([0,1].map(k=>worker.fetch(new Request('https://example.org/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tokens[seat],action:'answer',code:r.code,turn:r.turn,choice:(idx+k)%3})}),{DB})))
assert.deepEqual(pair.map(x=>x.status).sort(),[200,409])
console.log('Last ball:',cards.length,'unique cards, 10 seats, private rotations, timeouts, knockouts, projection, replay, leaves, duel and simultaneous answers passed')
// Exercise the actual client renderer as holder, opponent, spectator and host.
let html=''
const el={style:{},classList:{add(){},toggle(){}},clientHeight:245,clientWidth:360}
const ui=runInNewContext(readFileSync('web/ball.js','utf8')+';lastBallClient.renderBall',{
 actions:{},dialog:{},beat:null,netKey:'',net:{},document:{body:el,querySelectorAll:()=>[]},$:()=>el,
 offset:0,onlineRemaining:()=>5000,matchMedia:()=>({matches:true}),scorePlayer:{scene(){}},
 esc:x=>x,actor:()=>'',labelName:x=>x,btn:x=>x,icon:()=>'',hosting:r=>r.host===r.me,mySeat:r=>r.players.find(p=>p.id===r.me),
 netGame(){},show:x=>{html=x},scheduleSync(){},play(){},clearInterval(){},setInterval(){}
})
const game={phase:'play',ball:{holder:1,from:2,round:1},players:[{id:1,name:'one'},{id:2,name:'two'}],host:1,me:1,start:time,end:time+10000}
ui({...game,turn:'travel'})
assert(html.includes('בדרך אל')&&!html.includes('ball-option'))
game.q={prompt:'test',choices:['a','b','c'],topic:'topic'}
ui({...game,turn:'question'})
assert(html.includes('my-pass')&&!html.includes('disabled')&&html.includes('הכדור אצלך!'))
for(const me of [2,-1]){
 ui({...game,turn:'watch'+me,me})
 assert.equal(html.match(/disabled/g).length,3)
}
game.q.correct=2
ui({...game,turn:'reveal',phase:'results',ball:{...game.ball,outcome:'hit',picked:2}})
assert(html.includes('ball-option right'))
ui({...game,turn:'end',phase:'final',ball:{...game.ball,winner:1,outcome:'timeout'}})
assert(html.includes('ניצחת')&&html.includes('עוד משחק בחדר'))
console.log('Client render for throw, holder, spectator, reveal and podium passed')

const served=async file=>(await worker.fetch(new Request('https://example.org/'+file),{DB})).text()
const [htmlDoc,js,css]=await Promise.all(['','rooms.js','rooms.css'].map(served))
assert(!htmlDoc.includes('src="ball.js"')&&!htmlDoc.includes('href="ball.css"'))
assert(htmlDoc.includes('src="rooms.js"')&&htmlDoc.includes('href="rooms.css"'))
assert(js.startsWith(readFileSync('web/ball.js','utf8'))&&js.endsWith(readFileSync('web/rooms.js','utf8')))
assert(css.includes('.ball-court')&&css.includes('.room-tabs'))
new Function(js)
console.log('Published room bundles contain the full arena without a second request')
