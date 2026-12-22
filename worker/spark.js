// Only the server selects the card and closes the day. Keep the first valid
// vote, including when multiple tabs submit different answers at once.
const dailyTablesReady=new WeakSet()
async function ensureDailyTables(db){
 if(dailyTablesReady.has(db))return
 for(const sql of dailyDDL)await db.prepare(sql).bind().run()
 dailyTablesReady.add(db)
}
function sparkKey(s){
 return s.normalize('NFKC').replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c7]/g,'')
  .replace(/['"״׳]/g,'').trim().replace(/[\s־-]+/g,' ').replace(/^0+(?=\d)/,'')
}
async function sparkBucket(card,value,day){
 if(card.kind==='choice')return Number.isInteger(value)&&value>=0&&value<4?String(value):null
 if(typeof value!=='string'||value.length>48)return null
 const key=sparkKey(value)
 if(!(card.kind==='number'?/^\d{1,5}$/:/^[א-ת]{1,14}( [א-ת]{1,14})?$/).test(key))return null
 const i=card.answers.findIndex(group=>group.split('|').some(s=>sparkKey(s)===key))
 if(i>=0)return String(i)
 // Never publish arbitrary strings. Preserve agreement on unexpected guesses.
 return card.kind==='number'?'n'+key:'w'+await judgeHash('spark/'+day+'/'+key)
}
const SPARK_MS=30000
async function sparkRequest(db,b,who,now){
 if(!who)return problem('יש לרענן את העמוד')
 const day=scoreDay(now),starting=b.action==='sparkStart',voting=b.action==='sparkVote',leaving=b.action==='sparkLeave'
 if((starting||voting||leaving)&&b.day!==day)return problem('החידה התחלפה. פתחו את החידה החדשה',409)
 await ensureDailyTables(db)
 // Only the request that creates the row sees the card and its one-use ticket.
 // Never send either on a preview, a second tab or a reload.
 const ticket=starting?crypto.randomUUID():null
 if(starting){
  if(scoreDay(now+SPARK_MS)!==day)return problem('עוד רגע חצות. אפשר להתחיל בחידה החדשה בעוד כמה שניות',409)
  await db.prepare(`INSERT OR IGNORE INTO spark_attempts(day,player,started,ticket)
   SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM spark_votes WHERE day=? AND player=?)`).bind(day,who,now,ticket,day,who).run()
 }
 const getMine=()=>db.prepare('SELECT bucket FROM spark_votes WHERE day=? AND player=?').bind(day,who).first()
 let mine=await getMine()
 const attempt=mine?null:await db.prepare('SELECT started,ticket FROM spark_attempts WHERE day=? AND player=?').bind(day,who).first()
 const end=attempt?attempt.started+SPARK_MS:0
 if(b.action==='sparkStatus')return reply({day,played:!!mine||!!attempt&&now>=end})
 if(!mine&&!attempt){
  if(voting||leaving)return problem('יש להתחיל את החידה תחילה',409)
  return reply({day,seconds:SPARK_MS/1000})
 }
 const card=sparkFor(day)
 const {prompt,art,kind,answers,correct,why}=card
 const view={day,prompt,art,kind}
 const labels=answers.map(a=>a.split('|')[0])
 if(kind==='choice')view.options=labels
 if(!mine){
  if(now<end&&!leaving&&!voting){
   if(ticket===attempt.ticket)return reply({...view,ticket,end,now:Date.now()})
   return reply({day,locked:true,end,now:Date.now()})
  }
  let bucket='timeout'
  if(now<end){
   if(b.ticket!==attempt.ticket)return problem('אפשר לענות רק בחלון שבו התחלתם',409)
   bucket=leaving?'left':await sparkBucket(card,b.answer,day)
   if(bucket===null)return problem(kind==='number'?'כתבו עד חמש ספרות':'יש להזין תשובה קצרה בעברית')
  }
  await db.prepare('INSERT OR IGNORE INTO spark_votes(day,player,bucket) VALUES(?,?,?)').bind(day,who,bucket).run()
  mine=await getMine()
 }
 // Count an abandoned tab even if its browser never delivered a close event.
 const rows=(await db.prepare(`SELECT bucket,count(*) AS n FROM (
  SELECT bucket FROM spark_votes WHERE day=?
  UNION ALL SELECT 'timeout' FROM spark_attempts a WHERE a.day=? AND a.started<=?
   AND NOT EXISTS(SELECT 1 FROM spark_votes v WHERE v.day=a.day AND v.player=a.player)
 ) GROUP BY bucket ORDER BY n DESC,bucket`).bind(day,day,now-SPARK_MS).all()).results
 const counts=new Map(rows.map(r=>[r.bucket,r.n]))
 const total=rows.reduce((s,r)=>s+r.n,0)
 const matched=counts.get(mine.bucket)
 const passed=counts.get(String(correct))||0
 const distribution=[]
 function add(key,label){
  const n=counts.get(key)||0
  if(kind==='choice'||n||key===String(correct))distribution.push({label,n,mine:key===mine.bucket,correct:key===String(correct)})
 }
 labels.forEach((label,i)=>add(String(i),label))
 if(kind==='number'){
  for(const {bucket:k} of rows)if(k.startsWith('n')&&(distribution.length<6||k===mine.bucket))add(k,k.slice(1))
 }
 if(mine.bucket.startsWith('w'))add(mine.bucket,'התשובה שלך')
 for(const [key,label] of [['timeout','נגמר הזמן'],['left','יצאו בלי לענות']])if(counts.has(key))add(key,label)
 const rest=total-distribution.reduce((s,r)=>s+r.n,0)
 if(kind!=='choice')distribution.sort((a,b)=>b.n-a.n)
 if(rest)distribution.push({label:'תשובות אחרות',n:rest})
 return reply({...view,result:{forfeit:mine.bucket==='timeout'||mine.bucket==='left'?mine.bucket:undefined,total,passed,failed:total-passed,matched,distribution,solution:labels[correct],won:mine.bucket===String(correct),why}})
}
