// Only reviewed titles enter new races. Keep the old row order, IDs, answer
// maps and original grammar for previous clients, learned terms and replays.
const validTitle=s=>typeof s==='string'&&s===s.trim()&&/[א-ת]/.test(s)&&s.length<=30&&s.split(' ').length<=7&&
 !/[?…<>|&:;_\n\r]|  |(?:^| )(?:לפני ש|אחרי ש|רגע לפני|דווקא|השלימו|אילו|הכי עתיק|הכי חדש)/.test(s)

function parseQuick(line,normalize){
 const [id,domain,family,main,...bands]=line.split('|')
 if(!/^q-[a-z0-9-]+$/.test(id)||![domain,family].every(x=>/^[a-z][a-z0-9-]*$/.test(x))||!validTitle(main)||bands.length!==6)
  throw Error('Invalid category '+id)
 const spellings=Object.create(null),seen=new Set()
 const rows=bands.map(row=>row.split(' ').map(item=>{
  const forms=item.replaceAll('_',' ').split('~')
  for(const term of forms){
   const key=normalize(term)
   if(!key||term.length>40||term.trim()!==term||/[<>&|\r\n]/.test(term)||seen.has(key))throw Error('Repeated or invalid form '+id+' '+term)
   seen.add(key)
  }
  if(forms.length>1)spellings[forms[0]]=forms.slice(1)
  return forms[0]
 }))
 return {id,domain,family,main,prompt:main,type:'R',rows,spellings,edited:true,opener:true}
}

function review({read,catalog,normalize}){
 // Borrow only listed inflections of a word from the shared Hebrew lexicon.
 // When a form could represent two concepts, leave it for the judge.
 const forms=new Map()
 for(const line of read('inflections.txt').trim().split('\n')){
  const [word,...variants]=line.split(',')
  forms.set(word,variants)
 }
 function addPlurals(t){
  const seen=new Set(Object.values(t.spellings).flat().concat(t.rows.flat()).map(normalize)),pending=new Map()
  for(const word of t.rows.flat())for(const form of forms.get(word)||[]){
   if(!/(ים|ות)$/.test(form)||form.includes(' '))continue
   const key=normalize(form)
   if(!seen.has(key))pending.set(key,pending.has(key)?null:[word,form])
  }
  for(const hit of pending.values())if(hit)(t.spellings[hit[0]]??=[]).push(hit[1])
 }
 const byId=new Map(catalog.map(t=>[t.id,t])),titles=new Set()
 const lines=file=>read(file).split('\n').filter(s=>s&&!s.startsWith('#'))
 function approve(t,title){
  if(!validTitle(title)||titles.has(normalize(title))||t.approved||t.reference||t.type!=='R'||t.prefix||t.lex||t.id==='aleph'||
    t.rows.length!==6||t.rows.some(r=>r.length<2)||t.rows.flat().length<20)throw Error('Check race category '+t.id+' '+title)
  titles.add(normalize(title))
  if(t.main!==title||t.rule){
   t.sourceMain=t.main
   if(t.rule)t.sourceRule=t.rule
   t.main=t.prompt=title
   delete t.rule
  }
  t.approved=t.edited=true
 }
 // Collapse reviewed descriptions after grading. A change of label must
 // not redistribute the rest of the question across the six bands.
 for(const line of lines('answer-groups.txt')){
  const [scope,terms]=line.split('|'),[base,...variants]=terms.split(',')
  for(const id of scope.split(' ')){
   const t=byId.get(id)
   if(!t?.rows.flat().includes(base)||variants.includes(base)||!variants.length||variants.some(v=>!normalize(v)||v.length>50||/[<>]/.test(v)))throw Error('Missing base '+id+' '+base)
   const aliases=new Set([...(t.spellings[base]||[]),...variants])
   t.rows=t.rows.map(row=>row.filter(word=>{
    if(!variants.includes(word))return true
    for(const form of t.spellings[word]||[])aliases.add(form)
    delete t.spellings[word]
    return false
   }))
   t.spellings[base]=[...aliases]
  }
 }
 for(const line of lines('rotation.txt')){
  const [id,title,group,opening,...extra]=line.split('|'),t=byId.get(id)
  if(!t||extra.length||!['','start'].includes(opening)||!/^[a-z-]*$/.test(group))throw Error('Invalid approval '+id)
  approve(t,title)
  if(group)t.group=group
  if(opening)t.opener=true
 }
 for(const line of lines('quick.txt')){
  const t=parseQuick(line,normalize)
  if(byId.has(t.id))throw Error('Duplicate topic '+t.id)
  approve(t,t.main)
  addPlurals(t)
  byId.set(t.id,t)
  catalog.push(t)
 }
}
module.exports={review,validTitle,parseQuick}
