// Survey evidence for the rarity law. A reviewed simulated panel says how many
// players name each idea among their first three thoughts. Each concept takes
// the band of its share (rarityFromSurvey in tools/match.js). Unlike real play
// there is no one-band ceiling: a simulated panel does not avoid obvious
// answers. Answers nobody named are never COMMON or UNCOMMON.
//
// tools/survey.txt: stable id | answer~alternative spellings | evidence
//   @players|150 once per question: size of the simulated panel
//   12.5  percent of the panel that named it
//   t3–t6 a reviewed valid answer that nobody named, with its band
//   x     a listed answer that does not fit the question and is removed
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
function engineLaw(){
 const source=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
 return vm.runInNewContext('const catalog=[];'+source('match-core.js')+source('match.js').split('// Keep all known forms')[0]+';({plain,normalize,rarityBand,rarityFromSurvey,rarityFloors})')
}
function parseSurvey(text,normalize){
 const rows=[],panels=new Map()
 for(const [n,line] of text.split('\n').entries()){
  if(!line.trim()||line.startsWith('#'))continue
  const parts=line.split('|')
  if(parts.length!==3)throw Error('Survey line '+(n+1)+': expected id|answer|evidence')
  const [id,raw,evidence]=parts.map(s=>s.trim())
  if(!/^[A-Za-z0-9-]+$/.test(id))throw Error('Survey line '+(n+1)+': invalid id')
  if(raw==='@players'){
   if(!/^\d{2,5}$/.test(evidence)||Number(evidence)<25||panels.has(id))throw Error('Survey line '+(n+1)+': panel size')
   panels.set(id,Number(evidence));continue
  }
  const forms=raw.split('~').map(s=>s.replaceAll('_',' ').trim())
  if(forms.some(f=>!f||f.length>50||/[<>&|,@]/.test(f)||!normalize(f)))throw Error('Survey line '+(n+1)+': invalid answer')
  let value
  if(evidence==='x')value={drop:true}
  else if(/^t[3-6]$/.test(evidence))value={tail:Number(evidence[1])-1}
  else if(/^\d{1,3}(?:\.\d{1,2})?$/.test(evidence)&&Number(evidence)<=100)value={share:Number(evidence)}
  else throw Error('Survey line '+(n+1)+': evidence must be a percent, t3–t6 or x')
  rows.push({id,forms,...value})
 }
 for(const {id} of rows)if(!panels.has(id))throw Error('Survey without @players for '+id)
 return {rows,panels}
}
function applySurvey({catalog,read,law=engineLaw(),forms:aliases={},text}){
 const {normalize}=law
 const source=text??(()=>{try{return read('survey.txt')}catch{return ''}})()
 const {rows:lines,panels}=parseSurvey(source,normalize)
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
  const players=panels.get(t.id)
  t.spellings??=Object.fromEntries(t.rows.flat().map(w=>[w,(aliases[w]||'').split(',').filter(Boolean)]))
  // Concepts keep their canonical label, and therefore their counts key.
  const concepts=new Map(),index=new Map()
  t.rows.forEach((row,i)=>row.forEach(word=>{
   const c={word,forms:[...(t.spellings[word]||[])],i}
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
   // The reviewed survey says these spellings are one idea: the more common
   // listed band is its editorial estimate.
   let c=hits.sort((a,b)=>a.i-b.i)[0]
   if(!c){
    c={word:line.forms[0],forms:[]}
    concepts.set(c.word,c)
    index.set(normalize(c.word),c)
   }
   for(const other of hits.slice(1)){
    if(other.evidence)throw Error('Survey merges two scored answers '+t.id+' '+other.word)
    concepts.delete(other.word)
    for(const f of [other.word,...other.forms]){index.set(normalize(f),c);if(f!==c.word&&!c.forms.includes(f))c.forms.push(f)}
   }
   for(const f of line.forms)if(normalize(f)!==normalize(c.word)&&!c.forms.some(x=>normalize(x)===normalize(f))){c.forms.push(f);index.set(normalize(f),c)}
   if(c.evidence)throw Error('Repeated survey answer '+t.id+' '+c.word)
   c.evidence=line
  }
  t.rows=Array.from({length:6},()=>[])
  t.spellings={}
  for(const c of concepts.values()){
   const e=c.evidence,hits=e?.share?Math.max(1,Math.round(e.share*players/100)):0
   const band=law.rarityFromSurvey(e?.tail??c.i??5,hits,players)
   t.rows[band].push(c.word)
   if(c.forms.length)t.spellings[c.word]=c.forms
  }
  t.surveyed=true
 }
 return grouped.size
}
module.exports={applySurvey,parseSurvey,engineLaw}
