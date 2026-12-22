import {strict as assert} from 'node:assert'
import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import {createHash} from 'node:crypto'
const db=dbForPreview(),memory=new Map()
const localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
const testFiles=['worker/bank.js','web/players.js','web/progress.js','web/characters.js','worker/learning.js']
const ctx=runInNewContext(testFiles.map(f=>read(f,'utf8')).join('\n;\n')+';({ROUND_MS,replayDailyAnswer,dailyDuration,dailyDeck,localDay,recordXP,actor,cast,poses,portrait,questionIndex,activeQuestions,evaluateAnswer,resolve,calibrate,effectiveRank,exampleBands,countWrites,normalize,tally,choosePrompt,composable,rarityFromPlay})',{localStorage,console})
const {activeQuestions:topics,questionIndex:bank,resolve,evaluateAnswer,calibrate,exampleBands}=ctx
const hash=s=>createHash('sha256').update(s).digest('hex')
assert.equal(ctx.cast.length,12)
assert.equal(new Set(ctx.cast.map(c=>c[7])).size,12)
assert.equal(new Set(ctx.cast.map((c,i)=>ctx.portrait(i))).size,12)
const artwork=new Set()
for(let i=0;i<ctx.cast.length;i++)for(const pose of ctx.poses){
 const sprite=ctx.actor(i,pose)
 assert(!sprite.includes('undefined')&&!sprite.includes('NaN'))
 assert(sprite.includes('f'+i+' '+pose))
 assert.equal((sprite.match(/<g /g)||[]).length,(sprite.match(/<\/g>/g)||[]).length)
 artwork.add(hash(sprite))
}
assert.equal(artwork.size,72)
assert.equal(ctx.portrait(99),ctx.portrait(0))
assert.equal(ctx.localDay(Date.parse('2026-06-01T21:10:00Z')),ctx.localDay(Date.parse('2026-06-02T00:05:00Z')))
assert.notEqual(ctx.localDay(Date.parse('2026-12-01T21:10:00Z')),ctx.localDay(Date.parse('2026-12-02T00:05:00Z')))
const fruit=bank.get('marketfruit')
assert.equal(ctx.ROUND_MS,25000)
assert.equal(ctx.replayDailyAnswer(fruit,{word:'אננס',left:10000}).score,325)
assert.equal(ctx.replayDailyAnswer(fruit,{word:'אננס',left:10000,durationMs:25000}).score,320)
assert.equal(ctx.replayDailyAnswer(fruit,null),null)
assert.equal(ctx.dailyDuration({until:123}),20000)
assert.equal(ctx.dailyDuration({until:123,durationMs:25000}),25000)
let yesterday=''
for(let d=20000;d<20366;d++){
 const day=ctx.dailyDeck(d)
 const ids=q=>q.map(t=>t.id+'/'+t.mode).join(',')
 assert.equal(day.length,7)
 assert.equal(new Set(day.map(t=>t.domain)).size,7)
 assert.equal(ids(day),ids(ctx.dailyDeck(d)))
 assert.notEqual(yesterday,ids(day))
 yesterday=ids(day)
}
assert.equal(ctx.recordXP('בן','x',180,880,20000).streak,1)
assert.equal(ctx.recordXP('בן','x',180,880,20000).xp,180)
assert.equal(ctx.recordXP('בן','y',145,710,20001).streak,2)
assert.equal(ctx.recordXP('בן','z',50,320,20004).streak,1)
assert.equal(ctx.recordXP('דני','x',120,500,20004).xp,120)
console.log('72 sprite states, 12 silhouettes, local XP, streaks, Israel day boundary and 366 daily decks passed')
assert(topics.length>=500)
assert(topics.every(t=>!t.lex&&t.id!=='aleph'))
assert(topics.reduce((sum,t)=>sum+t.entries.length,0)>23000)
for(const t of [...topics,...Array.from(bank.values()).filter(t=>t.lex)]){
 for(const e of t.entries)for(const form of e.forms){
  assert.equal(resolve(t,form,false)?.key,e.key,t.id+' '+form)
  if(t.lex)assert(!resolve(t,'0'+form,false))
 }
 if(t.lex)assert.equal(resolve(t,'אני ממציא',false),null)
}
const forName=title=>topics.find(t=>t.main===title)
const eye=Array.from(bank.values()).find(t=>t.main==='מילה שבאה אחרי ״עין״')
// A plural already present elsewhere in the lexicon still shares the
// dessert's local score and its duplicate key in a room.
const layers=bank.get('q35888c443dd6')
for(const [one,many] of [['תות','תותים'],['תות','תותי שדה'],['בננה','בננות'],['דובדבן','דובדבנים'],['פיסטוק','פיסטוקים'],['אגוז','אגוזים'],['סוכריה','סוכריות'],['פרי','פירות'],['פרלינה','פרלינים']]){
 const a=evaluateAnswer(layers,one,11000,false,false),b=evaluateAnswer(layers,many,11000,false,false)
 assert(a&&b,one)
 assert.equal(a.key,b.key)
 assert.equal(a.score,b.score)
 assert(ctx.tally([[a],[b]]).every(r=>r.score===0))
}
assert.equal(resolve(layers,'תותים עם חצץ',false),null)
assert.equal(resolve(eye,'עין הרע',false).key,resolve(eye,'הרע',false).key)
assert.equal(resolve(eye,'עין קופסה',false),null)
assert.equal(resolve(bank.get('marketfruit'),'WATERMELON',false).word,'אבטיח')
assert.equal(resolve(bank.get('marketfruit'),'המחשב',false),null)
assert.equal(resolve(bank.get('animals'),'lion',false).word,'אריה')
assert.equal(resolve(bank.get('capitals'),'פריס',false).word,'פריז')
assert.equal(resolve(bank.get('countriesasia'),'פריז',false),null)
for(const [id,word] of [['coffee','מיץ אננס'],['meals','רביולי דלעת'],['meals','טוסט עם פטריות']]){
 const inferred=evaluateAnswer(bank.get(id),word,19000,false,false)
 assert(inferred.derived&&inferred.source&&inferred.rank<=4,word)
 assert.equal(resolve(bank.get(id),inferred.word,false).key,inferred.key)
}
assert.equal(resolve(bank.get('trades'),'מאמנת טניס',false).key,resolve(bank.get('trades'),'מאמן טניס',false).key)
assert.equal(resolve(bank.get('coffee'),'מיץ מקלדת',false),null)
assert.equal(resolve(bank.get('meals'),'בורקס טוסטר',false),null)
const mix=forName('מילוי לבורקס')
const one=evaluateAnswer(mix,'גבינה עם חציל',10000,false,false)
const two=evaluateAnswer(mix,'חציל וגבינה',10000,false,false)
assert(one.derived&&two.derived)
assert.equal(one.score,two.score)
assert(ctx.tally([[one],[two]]).every(r=>r.score===0))
assert.equal(evaluateAnswer(mix,'גבינה ומחשב',10000,false,false),null)
const t=bank.get('marketfruit'),popular=t.entries.find(e=>e.i===5),rare=t.entries.find(e=>e.i===2)
const stat=(key,count)=>db.prepare('INSERT OR REPLACE INTO question_counts VALUES(?,?,?)').bind(t.id,key,count).run()
stat('@rounds',100);stat('@total',99);stat(popular.key,60)
assert.equal(await calibrate(db,t),undefined)
stat('@rounds',23);stat('@total',400)
assert.equal(await calibrate(db,t),undefined)
stat('@rounds',65);stat(rare.key,2)
const adjust=await calibrate(db,t)
// Rarity law: 60 of 400 answers is at least 11.8% at 95% confidence, an
// UNCOMMON share, so the authored ULTIMATE drops straight to UNCOMMON. 2 of
// 400 is at most 1.8%, an EPIC share, so the authored RARE answer rises one
// band. Unchosen answers stay.
assert.equal(adjust[popular.key],1-5)
assert.equal(adjust[rare.key],1)
assert.equal(Object.keys(adjust).length,2)
// Counts are read at 95% confidence: 2 of 100 lowers ULTIMATE to LEGENDARY
// only, one use moves nothing, and a rise waits for 300 answers.
assert.deepEqual([[5,2,100],[0,1,1000],[0,2,200],[0,2,300],[3,40,100]].map(a=>ctx.rarityFromPlay(...a)),[4,0,0,1,0])
assert.equal(await calibrate(db,bank.get('oldpen')),undefined)
{ // A rare combination of a COMMON part stays COMMON, and a frequent one falls.
 const soup=[...bank.values()].find(q=>ctx.composable.has(q.id)&&q.entries.some(e=>e.i===0)&&q.entries.some(e=>e.i===4)&&q.entries.length)
 const pick=i=>soup.entries.filter(e=>e.i===i&&!e.word.includes(' '))
 const pairs=pick(0).flatMap(a=>pick(4).map(b=>resolve(soup,a.word+' ו'+b.word,false))).filter(e=>e?.derived)
 assert(pairs.length)
 const combo=pairs[0],counts=new Map([['@rounds',50],['@total',300],[combo.key,2]])
 assert.equal((await calibrate(db,soup,counts))?.[combo.key],undefined)
}
const current={...t,adjust}
assert.equal(exampleBands(current).length,6)
assert.equal(evaluateAnswer(current,rare.word,ctx.ROUND_MS,false,false).score,450)
assert.equal(evaluateAnswer(current,popular.word,ctx.ROUND_MS,false,false).score,250)
assert.equal(evaluateAnswer(t,popular.word,ctx.ROUND_MS,false,false).score,650)
db.prepare('INSERT INTO rooms VALUES(?,?,?,?)').bind('123456',1,'{}',9).run()
const sa={q:{id:t.id},code:'123456',samples:[rare.key,rare.key]}
const routine=()=>db.batch([...ctx.countWrites(db,sa,1),db.prepare('UPDATE rooms SET rev=rev+1 WHERE code=? AND rev=1').bind(sa.code)])
await Promise.all([routine(),routine(),routine()])
const latest=k=>db.prepare('SELECT uses FROM question_counts WHERE topic=? AND answer_key=?').bind(t.id,k).first().uses
assert.equal(latest('@total'),402);assert.equal(latest('@rounds'),66);assert.equal(latest(rare.key),4)
assert(![...memory.values()].join('').includes('גבינה ומחשב'))
console.log('Strict forms, letter constraints, multilingual matches, verified compounds, sample floors, bounded ranks and CAS retries passed')
let compoundCount=0
for(const t of topics.filter(t=>ctx.composable.has(t.id))){
 const keys=new Set()
 for(let i=0;i<t.entries.length;i++)for(const b of t.entries.slice(i+1)){
  const a=t.entries[i]
  const x=resolve(t,a.word+' ו'+b.word,false)
  const y=resolve(t,b.word+' ו'+a.word,false)
  assert.equal(x?.key,y?.key,t.id+' '+a.word+' / '+b.word)
  if(x?.derived){assert.equal(x.key,resolve(t,x.word,false)?.key,x.word);keys.add(x.key)}
 }
 compoundCount+=keys.size
}
assert(compoundCount>30000)
console.log('Verified two-part matches across prompts:',compoundCount)
console.log('Playable',topics.length,'of which lexical',topics.filter(t=>t.lex).length,'direct answers',topics.reduce((n,t)=>n+t.entries.length,0),'distinct',new Set(topics.flatMap(t=>t.entries.map(x=>x.key))).size)

// Repeated verified mixtures may become common, but counts alone must never
// make an invalid answer playable or award points to an unseen phrase.
const smoothie=bank.get('coffee')
const blended=resolve(smoothie,'שייק תותים ובננה',false)
assert(blended?.derived)
for(const [key,n] of [['@total',100],['@rounds',24],[blended.key,12],['badword',13]]){
 db.prepare('INSERT OR REPLACE INTO question_counts VALUES(?,?,?)').bind(smoothie.id,key,n).run()
}
const adapted={...smoothie,adjust:await calibrate(db,smoothie)}
// 12 of 100 answers is at least 7% at 95% confidence, a RARE share: the
// inferred mixture can be at most RARE, whatever band its parts gave it.
assert.deepEqual({...adapted.adjust[blended.key]},{ceiling:2})
assert.equal(ctx.effectiveRank(adapted,blended),Math.min(blended.i,2))
assert.equal(ctx.effectiveRank(adapted,{...blended,i:4}),2)
assert.equal(resolve(adapted,'badword',false),null)

// Read aliases counted by previous releases under the current concept.
{
 const topic=bank.get('flying'),key=ctx.normalize('יתוש')
 for(const [label,n] of [['יתוש',3],['יתושה',2],['יתוש זכר',5],['@total',10],['@rounds',5]])
  db.prepare('INSERT OR REPLACE INTO question_counts VALUES(?,?,?)').bind(topic.id,label.startsWith('@')?label:ctx.normalize(label),n).run()
 const {questionCounts}=runInNewContext(read('worker/learning.js','utf8')+';({questionCounts})')
 const counts=await questionCounts(db,topic)
 assert.equal(counts.get(key),10)
 assert.equal(counts.get('@total'),10)
 assert.equal(counts.get('@rounds'),5)
 assert(!counts.has(ctx.normalize('יתוש זכר')))
}
