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
 // Chronology and historical composite scores cannot be voted away.
 if(topic.type!=='R')return
 counts??=await questionCounts(db,topic)
 const total=counts.get('@total')||0
 if(total<100||(counts.get('@rounds')||0)<24)return
 const adjust=Object.create(null),remaining=topic.rows.map(row=>row.length)
 // Each key can move by one band from the authored baseline, never per request.
 // Retain examples at every tier. No unplayed term gets a novelty bonus.
 for(const e of topic.entries){
  const uses=counts.get(e.key)||0
  if(remaining[e.i]<=1||uses===0)continue
  const rate=uses/total
  const delta=rate>=.12&&e.i>0?-1:total>=300&&uses>=2&&rate<=.006&&e.i<5?1:0
  if(delta){adjust[e.key]=delta;remaining[e.i]--}
 }
 // A judged concept can move in either direction on the same evidence.
 // Arbitrary combinations can only lose a tier. Counts never establish fit.
 for(const [key,uses] of counts){
  if(key.startsWith('@')||topic.map.has(key))continue
  if(uses/total>=.12)adjust[key]=-1
  else if(/^ai-[a-f0-9]{64}$/.test(key)&&total>=300&&uses>=2&&uses/total<=.006)adjust[key]=1
 }
 return Object.keys(adjust).length?adjust:undefined
}
