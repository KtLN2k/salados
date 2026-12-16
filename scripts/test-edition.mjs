import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import cards from '../tools/ball.js'

const source=f=>readFileSync(f,'utf8')
const api=source('worker/index.js').split('function addPlayer')[0]
const ctx=runInNewContext([source('web/bank.js'),source('web/players.js'),source('worker/ball.js'),api,
 '({activeQuestions,questionIndex,priorQuestions,legacyIDs,readRaceHistory,packHistory,noteRaceHistory,drawBallCard,resolve,evaluateAnswer,racePoints,tally})'
].join('\n;\n'),{ballCards:cards})
const {activeQuestions:all,questionIndex:byId}=ctx
const hash=s=>createHash('sha256').update(s).digest('hex')
assert.equal(hash(ctx.priorQuestions.map(t=>t.id).join(',')),'4c68491f5aaed3a815c800981a21dcea8658eed64df2db62f1161a3718e89567')
assert.equal(hash(JSON.stringify(cards.slice(0,3000))),'301ccf768d7496927e03777f941d339262a407247d0bb5b21618d290b8bb2753')
assert.equal(all.length,1200)
assert.equal(new Set(all.map(t=>t.main)).size,all.length)
assert.equal(ctx.legacyIDs.size,1094)
const oldMask=ctx.packHistory([0,1020,1094],1095)
assert.deepEqual(Array.from(ctx.readRaceHistory(oldMask),i=>all[i].id),['sea','slogan','kitchenware'])
const legacy={}
ctx.noteRaceHistory(legacy,{raceSeen:oldMask})
assert.equal(legacy.legacyRace,true)
assert.deepEqual(Array.from(ctx.readRaceHistory(legacy.raceSeen),i=>all[i].id),['sea','slogan','kitchenware'])
const lines=source('tools/edition.txt').trim().split('\n').filter(s=>s&&!s.startsWith('#'))
const ids=new Set()
for(const line of lines){
 const [id,words]=line.split('|')
 assert(!ids.has(id)&&words)
 ids.add(id)
 const t=byId.get(id)
 for(const item of words.split(' ')){
  const forms=item.slice(1).replaceAll('_',' ').split('~')
  const hit=ctx.resolve(t,forms[0],false)
  assert(hit,id+' '+forms[0])
  for(const w of forms)assert.equal(ctx.resolve(t,w,false)?.key,hit.key,id+' '+w)
 }
}
assert(ctx.priorQuestions.every(q=>ids.has(q.id)))
const direct=all.flatMap(t=>t.entries)
const tiers=Array.from({length:6},(_,i)=>direct.filter(e=>e.i===i).length)
assert(direct.length>=45000&&new Set(direct.map(e=>e.key)).size>=19000)
assert(tiers[5]<direct.length*.07&&tiers[4]+tiers[5]<direct.length*.17)
for(const t of all){
 assert(t.rows.every(row=>row.length>=2))
 if(!t.prefix)continue
 for(const e of t.entries)for(const word of e.forms){
  const full=t.prefix.startsWith('-')?word+' '+t.prefix.slice(1):t.prefix+' '+word
  assert.equal(ctx.resolve(t,full,false)?.key,e.key,full)
 }
}
const score=(id,w)=>ctx.evaluateAnswer(byId.get(id),w,16500,false,false)
for(const [id,base,...alternates] of [
 ['meals','כריך שוקולד','לחמנייה עם שוקולד','פרוסת לחם עם שוקולד','לחם עם ממרח שוקולד'],
 ['meals','כריך טונה','סנדוויץ׳ טונה','סנדוויץ׳ עם טונה','בגט עם טונה'],
 ['meals','פסטה ברוטב עגבניות','מקרוני ברוטב עגבניות','פסטה עם רוטב עגבניות'],
 ['meals','פלאפל בפיתה','פיתה עם פלאפל'],['meals','חציל בטחינה','חצילים בטחינה'],
 ['animals','סנאי','סנאים'],['trades','פקח טיסה','פקחית טיסה'],
 ['q4fad9038d6a4','חמאה וריבה','ריבה וחמאה','חמאה עם ריבה'],
 ['mix396bd69531d1','עגבנייה וגבינה','גבינה עם עגבנייה','גבינה ועגבניה'],
 ['mix396bd69531d1','חביתה עם גבינה','גבינה וחביתה','חביתת גבינה'],
 ['line','קופת חולים','בקופת חולים'],['qdd3760485925','מקרר','על המקרר'],
 ['q9261df21cab3','חבר','לחבר שלי'],['q8e5c95908687','פקיד קבלה','לפקידת הקבלה'],
 ['q14de5da3a243','חשבון','תביא לי חשבון בבקשה'],['q74be287d8b54','PDF','פי די אף'],
 ['q1bd7b6222852','שומעים','עכשיו שומעים','שומעים אותי?'],
 ['medicalstaff','רופא נשים','גינקולוגית','רופאת נשים'],
 ['tech','מפתח פול סטאק','מפתחת פול סטאק','fullstack'],
 ['q9403dcbb512c','מלון','בית מלון','hotel'],['marketfruit','מלון','melon'],
 ['birds','נשר','vulture'],['cities','נשר','nesher'],['q3dafe907acd1','ספר','barber'],
 ['animals','כלב','כלבים','dog'],['animals','כלב ים','כלבי ים','seal'],
 ['sea','סוסון ים','סוסי ים','סוסון הים','seahorse'],
 ['sea','קיפוד ים','קיפודי ים'],['sea','מדוזה','מדוזות'],
 ['trades','מנהל חשבונות','מנהלת חשבונות'],['trades','שיפוצניק','שיפוצניקית'],
 ['qf15b93d248d1','קוראים ספר','לקרוא ספר','אני קוראת ספר'],
 ['q04fd00b196f9','מזוודה','יש שם מזוודות'],
 ['q4e2152b9d017','משקפת','אני מביאה משקפת'],
 ['q9af01113b367','אינטרנט','בגלל האינטרנט'],
 ['qe6657ccf9b76','דן','נחל דן'],['qcf4105fa98fd','חרמון','הר החרמון'],
 ['globe','צרפת','france'],['capitals','ברלין','Berlin'],
 ['q96037420f2bf','ג׳י ג׳י','GG']
]){
 const a=score(id,base)
 assert(a,id+' '+base)
 for(const alt of alternates){
  const b=score(id,alt)
  assert.equal(b?.key,a.key,id+' '+alt)
  assert.equal(b.score,a.score)
  assert(ctx.tally([[a],[b]]).every(x=>!x.score))
 }
}
assert.notEqual(score('cities','נוף הגליל').key,score('cities','יקנעם').key)
assert(score('meals','חציל בטחינה').rank<5)
assert(score('meals','חציל במיסו').rank<5)
assert.equal(score('q74be287d8b54','PDF').rank,0)
assert.notEqual(score('animals','כלבים').key,score('animals','כלבי ים').key)
assert(score('marketfruit','תפוח').rank<score('marketfruit','יוזו').rank)
assert(score('coffee','קפה').rank<score('coffee','תה אולונג').rank)
for(const [id,...invalid] of [
 ['meals','לחמנייה עם שוקולד או סלט','לחם עם ברגים','כריך טונה וארון','לחם עם שוקולד וברגים'],
 ['trades','תלמיד'],['cities','vulture'],['q9403dcbb512c','melon','מלונים'],['q3dafe907acd1','book'],
 ['q1e5420fa4ae6','onion'],['q14de5da3a243','תביא לי חשבון או קינוח בבקשה'],
 ['sea','כלבים','חתול','סוסים','מלפפון','כוכבים','הכלב שלי','כלב ים או כריש'],
 ['animals','מלפפונים','cucumber'],['farm','כלב ים'],['cities','בתים'],
 ['q4e2152b9d017','לא משקפת','אני מביאה משקפת ומחשב'],
 ['qf15b93d248d1','אני קוראת ספר או ישנה','אני לא קוראת ספר'],
 ['globe','לונדון'],['marketfruit','סלט פירות עם ברגים']
])for(const word of invalid)assert.equal(score(id,word),null,id+' '+word)
for(const [n,want] of [[0,'0'],[1,'100'],[100,'10K'],[254,'25.4K'],[650,'65K'],[9999,'999.9K'],[10000,'1M'],[10001,'1.0001M']])
 assert.equal(ctx.racePoints(n),'\u2066'+want+'\u2069')
console.log('Editorial IDs',ids.size,'active',all.length,'tiers',tiers.join('/'),'direct forms',all.reduce((n,t)=>n+t.map.size,0))

// Play a full no-repeat rotation and prove that each level empties exactly once.
const room={ball:{round:1},recent:[]},seen=new Set()
for(let i=0;i<cards.length;i++){
 room.ball.round=1+i%5
 const q=ctx.drawBallCard(room)
 assert.equal(q.level,room.ball.round)
 assert.equal(q.choices[q.correct],cards[q.card].answers[0])
 assert(!seen.has(q.card))
 if(i>0&&i<200)assert.notEqual(cards[q.card].family,cards[room.q.card].family)
 seen.add(q.card);room.q=q
}
ctx.drawBallCard(room)
assert.equal(room.ballUsed,1)
console.log('Full deck cycle, legacy history, local spellings and K/M boundaries passed')
