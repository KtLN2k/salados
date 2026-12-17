// Rarity from evidence. A reviewed survey line states how many players name an
// answer among their first three thoughts. Questions without survey lines keep
// their editorial grades. Every approved question uses the same thresholds.
//
// tools/survey.txt: stable id | answer~alternative spellings | evidence
//   12.5  percent of simulated players who named it (mention rate)
//   t4–t6 a reviewed valid answer that no simulated player named, with its band
//   x     a listed answer that does not fit the question and is removed
const thresholds=[20,8,3,1,.3] // COMMON, UNCOMMON, RARE, EPIC, LEGENDARY, below: ULTIMATE
function bandFor(share){
 const i=thresholds.findIndex(min=>share>=min)
 return i<0?5:i
}
function parseSurvey(text,normalize){
 const rows=[]
 for(const [n,line] of text.split('\n').entries()){
  if(!line.trim()||line.startsWith('#'))continue
  const parts=line.split('|')
  if(parts.length!==3)throw Error('Survey line '+(n+1)+': expected id|answer|evidence')
  const [id,raw,evidence]=parts.map(s=>s.trim())
  const forms=raw.split('~').map(s=>s.replaceAll('_',' ').trim())
  if(!/^[A-Za-z0-9-]+$/.test(id)||forms.some(f=>!f||f.length>50||/[<>&|,]/.test(f)||!normalize(f)))throw Error('Survey line '+(n+1)+': invalid answer')
  let value
  if(evidence==='x')value={drop:true}
  else if(/^t[3-6]$/.test(evidence))value={tail:Number(evidence[1])-1}
  else if(/^\d{1,3}(?:\.\d{1,2})?$/.test(evidence)&&Number(evidence)<=100)value={share:Number(evidence)}
  else throw Error('Survey line '+(n+1)+': evidence must be a percent, t3–t6 or x')
  rows.push({id,forms,...value})
 }
 return rows
}
// Keep at least two answers per band by moving the boundaries between
// neighbouring bands, never by reordering the evidence.
function balance(sorted,band){
 if(sorted.length<12)throw Error('Survey needs at least 12 answers')
 const sizes=Array.from({length:6},(_,i)=>sorted.filter(e=>band(e)===i).length)
 for(let i=0;i<6;i++)while(sizes[i]<2){
  // Take one place from the nearest band that can spare it. Intermediate
  // bands keep their size, so only boundaries move along the evidence order.
  let j=-1
  for(let d=1;d<6&&j<0;d++)for(const k of [i-d,i+d])if(j<0&&k>=0&&k<6&&sizes[k]>2)j=k
  if(j<0)throw Error('Cannot balance survey bands')
  sizes[j]--;sizes[i]++
 }
 const out=new Map()
 let at=0
 for(let i=0;i<6;i++)for(let n=0;n<sizes[i];n++)out.set(sorted[at++],i)
 return out
}
function applySurvey({catalog,read,normalize,forms:aliases={},text}){
 const source=text??(()=>{try{return read('survey.txt')}catch{return ''}})()
 const lines=parseSurvey(source,normalize)
 if(!lines.length)return 0
 const byId=new Map(catalog.map(t=>[t.id,t])),grouped=new Map()
 for(const line of lines){
  const t=byId.get(line.id)
  if(!t?.approved||t.type!=='R'||t.lex||t.prefix)throw Error('Survey for an unplayable question '+line.id)
  if(!grouped.has(t))grouped.set(t,[])
  grouped.get(t).push(line)
 }
 for(const [t,rows] of grouped){
  // A partial survey would push every unnamed answer out of the low bands.
  if(rows.filter(r=>r.share!==undefined).length<10)throw Error('Incomplete survey for '+t.id)
  t.spellings??=Object.fromEntries(t.rows.flat().map(w=>[w,(aliases[w]||'').split(',').filter(Boolean)]))
  // Concepts keep their canonical label, and therefore their counts key.
  const concepts=new Map(),index=new Map()
  t.rows.forEach((row,i)=>row.forEach(word=>{
   const c={word,forms:[...(t.spellings[word]||[])],i,listed:true,order:concepts.size}
   concepts.set(word,c)
   for(const f of [word,...c.forms])index.set(normalize(f),c)
  }))
  for(const line of rows){
   const hits=[...new Set(line.forms.map(f=>index.get(normalize(f))).filter(Boolean))]
   if(line.drop){
    if(hits.length!==1)throw Error('Cannot drop unknown answer '+t.id+' '+line.forms[0])
    concepts.delete(hits[0].word)
    for(const f of [hits[0].word,...hits[0].forms])index.delete(normalize(f))
    continue
   }
   let c=hits.sort((a,b)=>a.order-b.order)[0]
   if(!c){
    c={word:line.forms[0],forms:[],i:5,order:concepts.size}
    concepts.set(c.word,c)
    index.set(normalize(c.word),c)
   }
   // The survey says these spellings are one idea. Merge listed duplicates.
   for(const other of hits.slice(1)){
    if(other.evidence)throw Error('Survey merges two scored answers '+t.id+' '+other.word)
    concepts.delete(other.word)
    for(const f of [other.word,...other.forms]){index.set(normalize(f),c);if(f!==c.word&&!c.forms.includes(f))c.forms.push(f)}
   }
   for(const f of line.forms)if(normalize(f)!==normalize(c.word)&&!c.forms.some(x=>normalize(x)===normalize(f))){c.forms.push(f);index.set(normalize(f),c)}
   if(c.evidence)throw Error('Repeated survey answer '+t.id+' '+c.word)
   c.evidence=line
  }
  // Order by evidence. Named answers by share, then reviewed tail answers,
  // then listed answers nobody named, which can no longer be COMMON or UNCOMMON.
  const rank=c=>c.evidence?.share!==undefined?bandFor(c.evidence.share):c.evidence?c.evidence.tail:Math.max(2,c.i)
  const sorted=[...concepts.values()].sort((a,b)=>rank(a)-rank(b)||
   (b.evidence?.share??-1)-(a.evidence?.share??-1)||a.i-b.i||a.order-b.order)
  const bands=balance(sorted,rank)
  t.rows=Array.from({length:6},()=>[])
  t.spellings={}
  for(const c of sorted){
   t.rows[bands.get(c)].push(c.word)
   if(c.forms.length)t.spellings[c.word]=c.forms
  }
  t.surveyed=true
 }
 return grouped.size
}
module.exports={applySurvey,parseSurvey,bandFor,thresholds}
