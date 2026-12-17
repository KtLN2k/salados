// Only the server selects the card and closes the day. Keep the first valid
// vote, including when multiple tabs submit different answers at once.
const sparkReady=new WeakSet()
async function ensureSpark(db){
 if(sparkReady.has(db))return
 for(const sql of sparkDDL)await db.prepare(sql).bind().run()
 sparkReady.add(db)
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
async function sparkRequest(db,b,who,now){
 if(!who)return problem('יש לרענן את העמוד')
 const day=scoreDay(now)
 const card=sparkFor(day)
 const {prompt,art,kind,answers,correct,why}=card
 const view={day,prompt,art,kind}
 const labels=answers.map(a=>a.split('|')[0])
 if(kind==='choice')view.options=labels
 const submitting=b.action==='sparkVote'
 if(submitting&&b.day!==day)return problem('החידה התחלפה. פתחו את החידה החדשה',409)
 const bucket=submitting?await sparkBucket(card,b.answer,day):null
 if(submitting&&bucket===null)return problem(kind==='number'?'כתבו עד חמש ספרות':'יש להזין תשובה קצרה בעברית')
 await ensureSpark(db)
 if(submitting){
  await db.prepare('INSERT INTO spark_votes(day,player,bucket) VALUES(?,?,?) ON CONFLICT(day,player) DO NOTHING').bind(day,who,bucket).run()
 }
 const mine=await db.prepare('SELECT bucket FROM spark_votes WHERE day=? AND player=?').bind(day,who).first()
 if(b.action==='sparkStatus')return reply({day,played:!!mine})
 if(!mine)return reply(view)
 // One snapshot for all totals. Never return other profiles or raw Hebrew.
 const rows=(await db.prepare('SELECT bucket,count(*) AS n FROM spark_votes WHERE day=? GROUP BY bucket ORDER BY n DESC,bucket').bind(day).all()).results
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
 const rest=total-distribution.reduce((s,r)=>s+r.n,0)
 if(kind!=='choice')distribution.sort((a,b)=>b.n-a.n)
 if(rest)distribution.push({label:'תשובות אחרות',n:rest})
 return reply({...view,result:{total,passed,failed:total-passed,matched,distribution,solution:labels[correct],won:mine.bucket===String(correct),why}})
}
