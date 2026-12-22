// What players think of first. tools/recall.txt holds, for every race question,
// the answers in the order Israeli players are expected to recall them, written
// before looking at the listed answers. It turns that order into opening bands:
//   id|COMMON|UNCOMMON|RARE|EPIC|LEGENDARY|ULTIMATE|removed
// Words are separated by spaces, an underscore is a space inside an answer and
// ~ joins spellings of one idea. A listed answer that nobody recalled is never
// COMMON or UNCOMMON: it opens one step rarer (RARE or EPIC), and an answer that
// was already EPIC or rarer keeps its band. Reviewed survey evidence
// (tools/survey.cjs) and real play still override these estimates.
const playable=t=>t.approved&&t.type==='R'
const formsOf=(t,w,aliases)=>t.spellings?t.spellings[w]||[]:(aliases[w]||'').split(',').filter(Boolean)
function open(t,law,aliases){
 const concepts=[],index=new Map()
 t.rows.forEach((row,i)=>row.forEach(word=>{
  const c={word,i,forms:[...formsOf(t,word,aliases)]}
  concepts.push(c)
  for(const f of [word,...c.forms])if(!index.has(law.normalize(f)))index.set(law.normalize(f),c)
 }))
 // A headword always finds its own concept, even when another lists it.
 for(const c of concepts)index.set(law.normalize(c.word),c)
 return {concepts,index}
}
function close(t,concepts){
 t.rows=Array.from({length:6},()=>[]);t.spellings={}
 for(const c of concepts)if(!c.gone){
  t.rows[c.i].push(c.word)
  if(c.forms.length)t.spellings[c.word]=c.forms
 }
}
function teach(c,f,law,index){
 const k=law.normalize(f)
 if(!k||k===law.normalize(c.word)||c.forms.some(x=>law.normalize(x)===k))return
 c.forms.push(f);index.set(k,c)
}
// The listed label and its band stay; the other idea becomes a spelling of it.
function absorb(keep,drop,law,index){
 drop.gone=true;keep.i=Math.min(keep.i,drop.i)
 for(const f of [drop.word,...drop.forms]){teach(keep,f,law,index);index.set(law.normalize(f),keep)}
}
function parseVerbs(text){
 return text.split('\n').filter(l=>l.trim()&&!l.startsWith('#')).map(l=>{
  const f=l.trim().split(/\s+/)
  if(f.length<4||f.length>5||!f[0].startsWith('ל'))throw Error('Invalid verb '+l)
  return {forms:f.slice(0,4),noun:f[4],key:f[1]}
 })
}
// In "something people do", every form of a verb is one answer, and so is its
// object alone.
function actions({catalog,read,law,forms:aliases}){
 const byForm=new Map(),byNoun=new Map(),byKey=new Map()
 for(const v of parseVerbs(read('verbs.txt'))){
  for(const f of v.forms)if(!byForm.has(law.plain(f)))byForm.set(law.plain(f),v)
  if(v.noun&&!byNoun.has(law.plain(v.noun)))byNoun.set(law.plain(v.noun),v)
  if(byKey.has(v.key))byKey.get(v.key).forms.push(v.forms[0])
  else byKey.set(v.key,{...v,forms:[...v.forms]})
 }
 const action=s=>{
  const [head,...rest]=law.plain(s).split(' ')
  const v=byForm.get(head)||!rest.length&&byNoun.get(head)
  return v&&{verb:byKey.get(v.key),rest:s.trim().split(/\s+/).slice(1).join(' '),key:v.key+' '+law.normalize(rest.join(' ')||'')}
 }
 for(const t of catalog){
  if(!playable(t)||!/עושים/.test(t.main||t.prompt))continue
  const {concepts,index}=open(t,law,aliases),seen=new Map()
  for(const c of concepts)for(const f of [c.word,...c.forms]){
   const a=action(f)
   if(!a||c.gone)continue
   const other=seen.get(a.key)
   if(other&&other!==c&&!other.gone){
    // An answer's own word decides; a borrowed spelling never merges two ideas.
    if(f!==c.word||action(other.word)?.key!==a.key)continue
    absorb(other,c,law,index);continue
   }
   seen.set(a.key,c)
  }
  for(const [key,c] of seen){
   if(c.gone)continue
   const a=[c.word,...c.forms].map(action).find(x=>x?.key===key)
   if(!a)continue
   for(const f of [...a.verb.forms.map(v=>a.rest?v+' '+a.rest:v),...(!a.rest&&a.verb.noun?[a.verb.noun]:[])]){
    const owner=index.get(law.normalize(f))
    if(!owner||owner===c||owner.gone)teach(c,f,law,index)
   }
  }
  // Naming only the object names the action: watermelon is eating watermelon.
  const own=new Map(concepts.filter(c=>!c.gone).map(c=>[law.normalize(c.word),c]))
  for(const c of concepts){
   const object=!c.gone&&action(c.word)?.rest
   if(!object)continue
   const bare=[object,object.replace(/^[בה]/,'')].map(s=>own.get(law.normalize(s))).find(x=>x&&x!==c&&!x.gone&&!action(x.word))
   if(bare)absorb(c,bare,law,index)
  }
  close(t,concepts)
 }
}
// Every problem is listed at once, so an edit of many questions is one pass.
function parseRecall(text,normalize){
 const lines=[],ids=new Set(),problems=[]
 for(const [n,line] of text.split('\n').entries()){
  if(!line.trim()||line.startsWith('#'))continue
  const parts=line.split('|'),fail=why=>problems.push('line '+(n+1)+': '+why)
  if(parts.length!==8){fail('expected id, six bands and removed answers');continue}
  const [id,...cells]=parts
  if(!/^[A-Za-z0-9-]+$/.test(id)||ids.has(id))fail('invalid or repeated id '+id)
  ids.add(id)
  const lists=cells.map(cell=>cell.split(' ').filter(Boolean).map(w=>{
   const forms=w.split('~').map(s=>s.replaceAll('_',' '))
   if(forms.some(f=>!normalize(f)||f.length>50||/[<>,@]/.test(f)))fail('invalid answer '+w)
   return forms
  }))
  if(lists[0].length<2||lists[0].length>6)fail('two to six first thoughts are COMMON in '+id)
  lines.push({id,bands:lists.slice(0,6),removed:lists[6]})
 }
 if(problems.length)throw Error('Recall list:\n'+problems.join('\n'))
 return lines
}
function applyRecall({catalog,read,law,forms:aliases}){
 const byId=new Map(catalog.map(t=>[t.id,t])),lines=parseRecall(read('recall.txt'),law.normalize),problems=[]
 for(const {id,bands,removed} of lines){
  const t=byId.get(id)
  if(!playable(t||{})){problems.push(id+': not a race question');continue}
  const {concepts,index}=open(t,law,aliases)
  const find=f=>{const c=index.get(law.normalize(f));return c&&!c.gone?c:undefined}
  for(const [f] of removed){
   const c=find(f)
   if(!c){problems.push(id+': removes an unknown answer '+f);continue}
   if(law.normalize(c.word)!==law.normalize(f)){c.forms=c.forms.filter(x=>law.normalize(x)!==law.normalize(f));index.delete(law.normalize(f));continue}
   c.gone=true
   // Letter challenges of old games follow their source question.
   const lost=new Set([c.word,...c.forms].map(law.normalize))
   for(const child of catalog)if(child.sourceId===id)child.rows=child.rows.map(r=>r.filter(w=>!lost.has(law.normalize(w))))
  }
  bands.forEach((list,i)=>{for(const words of list){
   let c=find(words[0])
   if(!c){c={word:words[0],i,forms:[]};concepts.push(c);index.set(law.normalize(c.word),c)}
   for(const f of words.slice(1)){
    const other=find(f)
    if(other&&other!==c){
     if(other.named){problems.push(id+': joins two placed answers '+words[0]+' / '+f);continue}
     absorb(c,other,law,index)
    }else teach(c,f,law,index)
   }
   if(c.named){problems.push(id+': repeated answer '+words[0]+' / '+c.word);continue}
   c.named=true;c.i=i
  }})
  for(const c of concepts)if(!c.named)c.i=c.i<2?2:c.i===2?3:c.i
  close(t,concepts)
  t.recalled=true
 }
 if(problems.length)throw Error('Recall list:\n'+problems.join('\n'))
 return lines.length
}
module.exports={actions,applyRecall,parseRecall,parseVerbs}
