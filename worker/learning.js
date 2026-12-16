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
async function calibrate(db,topic){
 // Chronology and historical composite scores cannot be voted away.
 if(topic.type!=='R')return
 const {results}=await db.prepare('SELECT answer_key,uses FROM question_counts WHERE topic=?').bind(topic.id).all()
 const counts=new Map(results.map(r=>[r.answer_key,r.uses]))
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
 // Inferred combinations also contribute counts, but have no static row.
 // Common ones can lose one tier. Never promote an unlisted combination or
 // treat a stored key as proof of validity. resolve() still checks every part.
 for(const [key,uses] of counts){
  if(!key.startsWith('@')&&uses/total>=.12&&!topic.map.has(key))adjust[key]=-1
 }
 return Object.keys(adjust).length?adjust:undefined
}
