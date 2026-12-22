const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const context={console,assert,localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}}}
vm.runInNewContext(fs.readFileSync('worker/bank.js','utf8')+'\n'+`
console.log('topics:',catalog.length,'answer entries:', catalog.reduce((s,t)=>s+t.rows.flat().length,0))
for(const t of catalog){
 assert.equal(t.rows.length,6)
 t.rows.forEach((row,i)=>row.forEach(word=>{
  const got=resolve(t,word)
  assert.equal(got.i,i,word)
 }))
}
let previous=[],cycle=new Set()
for(let run=0;run<1000;run++){
 const n=[7,10][run%2],d=makeDeck(n)
 assert.equal(new Set(d.map(t=>t.prompt)).size,n)
 for(const t of d){
  assert(!t.reference)
  if(cycle.size===activeQuestions.length)cycle.clear()
  assert(!cycle.has(t.id),t.id);cycle.add(t.id)
 }
 assert(!d.some(t=>previous.includes(t.prompt)))
 previous=d.map(t=>t.prompt)
 const players=1+run%10
 const totals=Array(players).fill(0)
 for(let t of d){
  // A band may be empty under the rarity law: use the nearest listed answers.
  const listed=t.rows.flatMap((row,b)=>row.map((w,j)=>({w,b,j})))
  const pick=i=>listed.find(x=>x.b===i%6&&x.j===Math.floor(i/6))||listed.filter(x=>!(x.b<6&&x.j<2))[i]||listed[i]
  const picks=totals.map((_,i)=>pick(i))
  assert.equal(new Set(picks.map(x=>x.w)).size,picks.length)
  const sets=picks.map(x=>[evaluateAnswer(t,x.w,ROUND_MS)])
  const result=tally(sets)
  result.forEach((r,i)=>{assert.equal(r.score,100*(1+(t.mode==='old'?5-picks[i].b:picks[i].b))+(t.type==='H'?25+5*t.meta[r.key].age:50));totals[i]+=r.score})
 }
 assert(totals.every(v=>v>=n*125&&v<=n*650))
}
const cafe={...catalog[0],mode:'rare'}
const v=s=>evaluateAnswer(cafe,s,ROUND_MS)
assert.equal(v('הבריסטה').rank,2)
assert.equal(v('ללללללללל'),null)
const duo=tally([[v('כוס'),v('בריסטה')],[v('כוסות'),v('מקינטה')]])
assert.equal(duo[0].score,0)
assert.equal(duo[1].score,0)
assert.equal(tally([[v("כוס"),v("מקינטה")]])[0].score,v("כוס").score)
assert.equal(tally([[]])[0].score,0)
assert.equal(duo[0].cancelled[0],'כוס')
assert.equal(ROUND_MS,25000)
const byId=(id,mode='rare')=>({...catalog.find(t=>t.id===id),mode})
const market=byId('market'),beach=byId('beach')
for(const [t,word,rank,variants] of [
 [market,'אננס',2,['אננס','האננס','אננסים','קניתי אננס','קניתי בשוק אננס','קילו אננס','אננס טרי','pineapple','אֲנָנָס']],
 [beach,'שמן גזר',4,['שמן גזר','שמן־גזר','שמן הגזר','לקחתי לים שמן גזר','שמן שיזוף גזר','שמן גזר לשיזוף','שמן גזר לים','שמן גזזר']],
 [cafe,'בריסטה',2,['בריסטה','barista','הבריסטה']],
 [beach,'בגד ים',0,['בגד ים','בגדי ים','בגד הים']],
 [byId('fruit'),'אננס',0,['אננס']]
]){
 for(const s of variants){
  const match=evaluateAnswer(t,s,ROUND_MS)
  assert.equal(match?.word,word,s)
  assert.equal(match.rank,rank,s)
  assert.equal(match.score,150+100*rank)
 }
}
for(const bad of ['שמן מנוע','שמן משאית','אננס משאית','לא שמן גזר','שמן גזר גרוע','בריסטה','ניירת','מטחנת קפה','כחעכחעכחע'])assert.equal(resolve(beach,bad),null,bad)
assert.equal(resolve(byId('station'),'אננס'),null)
assert.equal(resolve(byId('garage'),'שמן מנוע').word,'שמן מנוע')
assert.notEqual(resolve(beach,'בגדים').key,resolve(beach,'בגד ים').key)
assert.equal(resolve(beach,'סנדוויץ עם טונה').key,resolve(beach,'כריך טונה').key)
assert.equal(resolve(byId('jobs'),'מהנדסת תוכנה').word,'מהנדס תוכנה')
assert.equal(resolve(market,'עגבניות').key,resolve(market,'עגבניה').key)
assert.equal(evaluateAnswer(market,'אננס',ROUND_MS/2).score,325)
assert.equal(evaluateAnswer(market,'אננס',5000).speed,10)
assert.equal(evaluateAnswer(market,'אננס',1).speed,1)
assert.equal(evaluateAnswer(market,'אננס',0).score,300)
assert.equal(evaluateAnswer(market,'אננס',99999).score,350)
assert.equal(tally([[evaluateAnswer(beach,'שמן גזר',19000)],[evaluateAnswer(beach,'שמן שיזוף עם גזר',18000)]]).every(r=>!r.score),true)
for(const t of catalog)for(const e of t.entries)for(const f of e.forms)assert.equal(resolve(t,f),e)
for(const t of catalog.filter(t=>t.type==='T'))for(const e of t.entries)
 assert.equal(evaluateAnswer({...t,mode:'old'},e.word,10000).rank+evaluateAnswer({...t,mode:'new'},e.word,10000).rank,5)
console.log('Word families, duplicate keys, contextual exclusions, time bands and speed checks passed')
console.log('1,000 game simulations passed')
assert(activeQuestions.every(t=>t.domain&&t.main&&t.main.length<48&&(!t.rule||t.rule.length<35)))
assert.equal(byId('states').entries.length,50)
for(const [id,a,b] of [
 ['house','בית מרקחת','מרקחת'],['slogan','סוס ים','סוס'],['coffee','קפה הפוך עם סוכר','הפוך'],
 ['coffee','קפה הפוך על חלב שיבולת שועל','הפוך'],['coffeepeople','מלצרית','מלצר'],
 ['cities','פתח תקוה','פתח תקווה'],['soup','מרק עוף','עוף'],['states','California','קליפורניה'],
 ['doctor','עור','רופא עור'],['basket','לייקרס','לוס אנג׳לס לייקרס'],['pair','נעליים','נעל']
]){
 const x=evaluateAnswer(byId(id),a,ROUND_MS),y=evaluateAnswer(byId(id),b,ROUND_MS)
 assert(x&&y,id+' / '+a)
 assert.equal(x.key,y.key,id)
 assert.equal(x.score,y.score)
 assert(tally([[x],[y]]).every(r=>r.score===0))
}
for(const [id,s] of [['house','בית אבטיח'],['slogan','ים סוף'],['states','בוסטון'],['aleph','צרפת'],['cities','לונדון'],['flying','יונה'],['coffeepeople','אספרסו'],['coffee','מלצר'],['keyboard','8'],['seaBorder','גרמניה'],['coffee','קפה עם נעליים']])assert.equal(resolve(byId(id),s),null,id+' / '+s)
for(const t of historyQuestions.filter(t=>t.prefix))for(const e of t.entries){
 const whole=t.prefix[0]==='-'?e.word+' '+t.prefix.slice(1):t.prefix+' '+e.word
 assert.equal(resolve(t,whole).key,e.key)
}
for(let i=0;i<100;i++){
 const pool=activeQuestions.slice(),recent=[]
 while(pool.length){
  const next=choosePrompt(pool,recent,recent.length===0)
  assert(!next.lex&&next.id!=='aleph')
  if(recent.length<7)assert(!recent.slice(-4).some(id=>byId(id).domain===next.domain))
  if(!recent.length)assert(next.edited&&next.type==='R')
  recent.push(next.id);pool.splice(pool.indexOf(next),1)
 }
 assert.equal(new Set(recent).size,activeQuestions.length)
}
console.log('Prompt mix, scope, full phrases, alternate spellings and shared scoring passed')
const activeCount=activeQuestions.reduce((a,t)=>a+t.entries.length,0)
console.log('Playable categories',activeQuestions.length,'ranked topic entries',activeCount,'distinct',new Set(activeQuestions.flatMap(t=>t.entries.map(e=>e.key))).size)
assert(new Set(activeQuestions.map(t=>t.prompt)).size===activeQuestions.length)
assert(activeQuestions.every(t=>!t.prompt.includes('?')&&t.rows.length===6&&t.rows[0].length>=1&&t.rows.flat().length>=20))
assert.equal(resolve(byId('winds'),'גיטרה'),null)
assert.equal(resolve(byId('strings'),'גיטרה').word,'גיטרה')
assert.equal(evaluateAnswer(byId('marketfruit'),'קניתי אננס',ROUND_MS).rank,2)
assert.equal(evaluateAnswer(byId('skin'),'שמן גזר',ROUND_MS).rank,4)
assert.equal(evaluateAnswer(byId('skin'),'שמן מנוע',ROUND_MS),null)
const historic=byId('oldpen','history')
const first=evaluateAnswer(historic,'עט נובע',ROUND_MS),old=evaluateAnswer(historic,'חרט קנה',ROUND_MS)
assert.equal(first.score,125);assert.equal(old.score,650)
assert(old.ageBonus>first.ageBonus&&old.rarity>first.rarity)
assert.equal(evaluateAnswer(byId('coding'),'C++',10000).word,'סי פלוס פלוס')
assert.equal(evaluateAnswer(byId('coding'),'C#',10000).word,'סי שארפ')
const ice=byId('ice'),mix=evaluateAnswer(ice,'גלידת פיסטוק ומנגו',ROUND_MS)
assert(mix.derived&&mix.fresh)
assert.equal(evaluateAnswer(ice,'מנגו ופיסטוק',ROUND_MS).key,mix.key)
assert.equal(evaluateAnswer(ice,'פיסטוק ומנגו',ROUND_MS).fresh,false)
assert.equal(resolve(ice,'פיסטוק וגכגדגכדגכגד'),null)
assert.equal(resolve(ice,'פיסטוק ומקלדת'),null)
assert.equal(resolve(ice,'פיסטוק ופיסטוק').key,resolve(ice,'פיסטוק').key)
assert.equal(discovered.length,1)
const learned=evaluateAnswer(byId('music'),'חליל במבוק',19000)
assert(learned.derived&&learned.fresh&&learned.source==='winds')
assert.equal(resolve(byId('strings'),'חליל במבוק'),null)
assert.equal(resolve(byId('music'),'חליל מקלדת'),null)
assert.equal(tally([[mix],[evaluateAnswer(ice,'מנגו ופיסטוק',ROUND_MS)]]).every(r=>r.score===0),true)
console.log('Hybrid scoring, focused categories and validated combinations passed')
`,context)
vm.runInNewContext(fs.readFileSync('web/players.js','utf8')+'\n'+`
assert.equal(cleanName(' בֶּן   ק. '),'בֶּן ק.')
assert.equal(namesForRace(['Ben','  BEN ']).invalid,1)
assert.equal(namesForRace(['בּן','בן']).invalid,1)
assert.equal(namesForRace(['שחקן 2','']).invalid,1)
assert.equal(namesForRace(['','']).invalid,-1)
assert.equal(setBest('',7,2011,0),true)
assert.equal(setBest('BeN',7,2251,145),true)
assert.equal(setBest('Ben',7,1000,0),false)
assert.equal(bestFor('ben',7),2251)
assert.equal(bestFor('ben',10),0)
assert.equal(setBest('איתי',10,3510,0),true)
assert.equal(bestFor('איתי',7),0)
assert.equal(bestFor('',7),2011)
assert.equal(leadersFor(7).length,2)
assert.equal(leadersFor(10).length,1)
assert.equal(rankedPlayers(['a','b','c'],[90,100,100]).map(p=>p.place).join(','),'1,1,3')
const palette=tones.slice()
for(let i=0;i<500;i++){
  changeTone(palette,rand(10));assert.equal(new Set(palette).size,10)
}
assert(nicknames.every(n=>n.length<=14))
console.log('Profile, guest, input, ranking and palette checks passed')
`,context)
vm.runInNewContext(fs.readFileSync('web/viewport.js','utf8').split('const activeViewport=')[0]+'\n'+`
assert.equal(playArea(390,844,0,47,34).size,'normal')
assert.equal(playArea(390,387,60,47,34).size,'short')
assert.equal(playArea(390,387,60,47,34).top,60)
assert.equal(playArea(844,165,0,0,0).split,true)
assert.equal(playArea(360,289,0,0,0).split,false)
assert.equal(playArea(360,210,-3,0,0).top,0)
assert.equal(fieldShift({top:108,bottom:162},0,340),0)
assert(fieldShift({top:308,bottom:362},0,340)>0)
assert(fieldShift({top:80,bottom:137},90,340)<0)
console.log('Interactive viewport and input positioning checks passed')
`,context)
const webManifest=JSON.parse(fs.readFileSync('web/manifest.webmanifest','utf8'))
for(const icon of webManifest.icons){
 const png=fs.readFileSync('web/'+icon.src)
 assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
}
assert.equal(webManifest.display,'standalone')
assert(!/user-scalable=no|maximum-scale=1/.test(fs.readFileSync('web/index.html','utf8')))
vm.runInNewContext(fs.readFileSync('worker/bank.js','utf8')+'\n'+`
assert.equal(discovered.length,2)
assert(questionIndex.get('music').map.get(normalize('חליל במבוק')).derived)
assert(questionIndex.get('ice').entries.some(e=>e.derived))
console.log('Persistence verified after fresh initialization')
`,{assert,console,localStorage:context.localStorage})
vm.runInNewContext(fs.readFileSync('web/players.js','utf8')+'\n'+fs.readFileSync('web/stadium.js','utf8')+'\n'+`
assert.equal(new Set(rides.map(r=>r[0])).size,6)
assert.equal(new Set(rearArt.bodies).size,12)
const art=new Set()
const transforms={}
const mock=name=>({setAttribute(attr,txt){
 assert.equal(attr,'transform')
 assert(!/NaN|Infinity|undefined/.test(txt),txt)
 transforms[name]=txt
}})
const rider={querySelector:mock,querySelectorAll:sel=>[mock(sel+0),mock(sel+1)]}
for(let fruit=0;fruit<12;fruit++)for(let rank=-1;rank<6;rank++){
 const p={id:12,fruit,tone:267,result:{rank,score:100*(rank+1)}}
 const picture=rearArt.render(p)
 assert(picture.includes('class="rear ')&&picture.includes('>12</text>'))
 assert(!/NaN|Infinity|undefined/.test(picture))
 assert.equal(picture.split('class="stride"').length,3)
 assert.equal(picture.split('class="fist"').length,3)
 assert.equal(picture.includes('class="pinion"'),rank===4)
 assert.equal(picture.includes('class="burn"'),rank===5)
 art.add(picture)
 const run=trackPuppet(rider,p,true)
 for(const k of Object.keys(transforms))delete transforms[k]
 for(const t of [0,.05,.22,.67,.92,1]){
  run(t,Math.min(1,t*7,(1-t)*6),0,0)
  if(rank<0)assert.equal(Object.keys(transforms).length,0)
  else assert(transforms['.vehicle'].startsWith('translate(0 '))
 }
 const last=JSON.stringify(transforms)
 run(.3,1,0,0)
 run(1,0,0,0)
 assert.equal(JSON.stringify(transforms),last)
}
assert.equal(art.size,84)
assert.deepEqual(lanePlaces([1,3,3,2]),[4,1,1,3])
assert.deepEqual(lanePlaces([0,0]),[1,1])
const field=['blue','red','pink']
assert.deepEqual(liveStanding(field,[10,8,7],1),{place:2,first:'blue',current:8,margin:-2})
assert.deepEqual(liveStanding(field,[10,10,7],1),{place:1,first:'red',current:10,margin:0})
assert.deepEqual(liveStanding(field,[10,14,11],1),{place:1,first:'red',current:14,margin:3})
assert.deepEqual(liveStanding(field,[10,8,14],1),{place:3,first:'pink',current:8,margin:-6})
assert.equal(raceEase(0),0)
assert.equal(raceEase(.5),.5)
assert.equal(raceEase(1),1)
console.log('All 12 rear views, six forward rigs, stationary players and replay timing passed')
for(let count=2;count<=20;count++){
 const group=Array.from({length:count},(_,i)=>({id:i+1,total:i*1250,result:{score:(284*i)%650}}))
 for(const runner of group){
  const order=localLanes(group,runner)
  assert.equal(new Set(order).size,Math.min(3,count))
  if(count>2){
   assert.equal(order[1],runner)
   const at=Math.min(count-3,Math.max(0,group.indexOf(runner)-1))
   assert.deepEqual(new Set(order),new Set(group.slice(at,at+3)))
  }
  for(const [h,w] of [[180,58],[245,63],[377,95],[610,132]]){
   const {scale,low,high}=trackLens(order,runner,h,w,.9)
   assert(low<=high+.001&&tickStep(scale)*scale>=54)
   for(const t of [0,.25,.5,.75,1])for(const p of order){
    const gap=(travel(p.total,p.result.score,t)-travel(runner.total,runner.result.score,t))*scale
    assert(low-gap>=w*1.12+58&&high-gap<=h-w*.14-11)
   }
  }
 }
 assert.deepEqual(localLanes(group,null),group)
 const width=count*92+74
 const lanes=Array.from({length:count},(_,i)=>laneX(i,count,width))
 assert(lanes.every((x,i)=>x>48&&x<width-16&&(!i||x-lanes[i-1]>=92)))
 for(const score of [0,100,350,501,650]){
  const end=99000+score
  assert.equal(travel(end,score,-1),99000)
  assert.equal(travel(end,score,0),99000)
  assert.equal(travel(end,score,1),end)
  assert.equal(travel(end,score,2),end)
  for(let j=0;j<100;j++)assert(travel(end,score,j/100)<=travel(end,score,(j+1)/100))
 }
}
console.log('Six costumes and continuous distance verified in 2–20 lanes')
`,{assert,console})
