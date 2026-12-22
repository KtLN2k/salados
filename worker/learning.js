// Only canonical keys produced by the server reach this table. A successful
// compare-and-swap and its increments are committed in the same D1 transaction.
function countWrites(db,room,rev){
 const counts=new Map()
 for(const key of room.samples||[])counts.set(key,1+(counts.get(key)||0))
 if(!counts.size)return []
 counts.set('@rounds',1)
 counts.set('@total',room.samples.length)
 return [...counts].map(([key,n])=>db.prepare(
  'INSERT INTO question_counts(topic,answer_key,uses) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND rev=?) ON CONFLICT(topic,answer_key) DO UPDATE SET uses=uses+excluded.uses'
 ).bind(room.q.id,key,n,room.code,rev))
}
async function questionCounts(db,topic){
 const {results}=await db.prepare('SELECT answer_key,uses FROM question_counts WHERE topic=?').bind(topic.id).all()
 // Old rounds may have counted a now-merged label as its own answer.
 // Fold it into this question's current key without rewriting stored data.
 const counts=new Map()
 for(const {answer_key,uses} of results){
  const key=topic.map.get(answer_key)?.key??answer_key
  counts.set(key,(counts.get(key)||0)+uses)
 }
 return counts
}
// After the reveal a player sees how often earlier players chose the same
// canonical answer. The room keeps only totals and shares of at least 1%,
// outside the question object, so nothing reaches a browser during play.
function answerShare(topic,counts){
 const total=counts.get('@total')||0
 if(topic.type!=='R'||total<100)return
 const keys=Object.create(null)
 for(const [key,uses] of counts)if(!key.startsWith('@')&&uses*100>=total)keys[key]=Math.round(uses*100/total)
 return {total,keys}
}
async function calibrate(db,topic,counts){
 // The rarity law with real answers (rarityFromPlay in tools/match.js).
 // Chronology and historical composite scores cannot be voted away.
 if(topic.type!=='R')return
 counts??=await questionCounts(db,topic)
 const total=counts.get('@total')||0
 if(total<rarityGate.answers||(counts.get('@rounds')||0)<rarityGate.rounds)return
 // Each key starts from its opening band, never from an earlier shift.
 const base=new Map()
 for(const e of topic.entries)if(!e.derived)base.set(e.key,e.i)
 for(const key of counts.keys()){
  if(key.startsWith('@')||base.has(key)||!key.includes('+'))continue
  // A verified combination opens at the band of its more common part.
  const parts=key.split('+').map(k=>topic.map.get(k))
  if(parts.length>1&&parts.every(Boolean))base.set(key,Math.min(4,...parts.map(p=>p.i)))
 }
 const judged=[...counts.keys()].filter(k=>/^ai-[a-f0-9]{64}$/.test(k))
 if(judged.length){
  // A concept the referee approved opens at the band it approved.
  try{
   for(let i=0;i<judged.length;i+=50){
    const part=judged.slice(i,i+50)
    const {results}=await db.prepare('SELECT answer_key,tier FROM judge_terms WHERE topic=? AND answer_key IN ('+part.map(()=>'?').join(',')+')').bind(topic.id,...part).all()
    for(const r of results)if(Number.isInteger(r.tier)&&r.tier>=0&&r.tier<=5)base.set(r.answer_key,r.tier)
   }
  }catch{} // Before the first referee call the table may not exist yet.
 }
 const adjust=Object.create(null)
 for(const [key,i] of base){
  // A combination never outranks its more common part, so it can only fall.
  const shift=Math.min(key.includes('+')?0:5,rarityFromPlay(i,counts.get(key)||0,total)-i)
  if(shift)adjust[key]=shift
 }
 // Any other repeated concept is at most as rare as its observed share.
 for(const [key,uses] of counts){
  if(key.startsWith('@')||base.has(key)||uses<rarityGate.uses)continue
  const ceiling=rarityBand(rarityBounds(uses,total)[0])
  if(ceiling<5)adjust[key]={ceiling}
 }
 return Object.keys(adjust).length?adjust:undefined
}
