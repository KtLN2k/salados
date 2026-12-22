// Apply editorial changes after generating the stable IDs, including letter games.
// All decisions are compiled once, so the server and the browser use one index.
const twins=[['q5d7a3c309068','qb71fea71589c'],['q9485daf1d557','qb34aded1dec5']]
module.exports=({catalog,read,normalize,forms,satisfiesLetters})=>{
 const byId=new Map(catalog.map(t=>[t.id,t]))
 function get(id){
  if(!byId.has(id))throw Error('Unknown topic '+id)
  return byId.get(id)
 }
 const lines=file=>read(file).split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>s.split('|'))
 for(const [id,title,rule] of lines('focus.txt')){
  const t=get(id)
  if(!title||title.length>=48||rule?.length>=35||/[<>&?]/.test(title+(rule||'')))throw Error(id+' invalid title')
  t.main=title
  if(rule!==undefined)t.rule=rule
  t.prompt=title+(t.rule?' ('+t.rule+')':'')
 }
 for(const id of 'animals meals trades sports given produce plants kitchenware globe capitals'.split(' '))get(id).broad=true
 for(const id of 'q42a809337f20 q4fad9038d6a4 qd57b62f674c7 q1f0b7a437042 q17e24e41a503 qb6af6baf13d2 q5d7a3c309068 q1222380e7378 q9485daf1d557 qa7f6765c930a q0f805903b8a4 q4a7f98d6c931 q35888c443dd6 falafelBar pancakeDough birthdayCake soupTopping q353b8f47c5a7'.split(' '))get(id).mix=true
 get('treeFruit').family=get('marketfruit').family||'marketfruit'
 get('fridgeDoor').family=get('magnet').family||'magnet'
 const models=new Map()
 function model(t){
  if(models.has(t))return models.get(t)
  const entries=new Set(),index=new Map()
  function add(i,words){
   const matches=[...new Set(words.map(w=>index.get(normalize(w))).filter(Boolean))]
   if(matches.length>1)throw Error('Conflicting additions in '+t.id+' '+words.join('/'))
   const e=matches[0]||{i,word:words[0],list:[]}
   entries.add(e)
   for(const w of words){
    const k=normalize(w)
    if(!k||w.length>50||/[<>&]/.test(w))throw Error('Invalid form '+t.id+' '+w)
    if(index.has(k)&&(!t.lex||e.list.includes(w)))continue
    e.list.push(w);index.set(k,e)
   }
   return e
  }
  function remove(e){
   if(!e)throw Error('Missing entry '+t.id)
   entries.delete(e)
   for(const w of e.list)index.delete(normalize(w))
  }
  function merge(words){
   // An English spelling is never sufficient evidence to add a Hebrew concept.
   const found=[...new Set(words.filter(w=>/[א-ת]/.test(w)).map(w=>index.get(normalize(w))).filter(Boolean))]
   if(!found.length)return
   found.sort((a,b)=>a.i-b.i)
   const [keep,...others]=found
   const sizes=Array(6).fill(0)
   for(const e of entries)sizes[e.i]++
   if(others.some(e=>--sizes[e.i]<2))return
   for(const e of others)remove(e)
   add(keep.i,[keep.word,...others.flatMap(e=>e.list),...words.filter(w=>!index.has(normalize(w)))])
  }
  function commit(){
   const rows=Array.from({length:6},()=>[]),spellings={}
   for(const {word,i,list} of entries){
    rows[i].push(word)
    if(list.length>1)spellings[word]=list.slice(1)
   }
   if(rows.some(row=>row.length<2))throw Error('Sparse band '+t.id)
   Object.assign(t,{rows,spellings})
  }
  t.rows.forEach((row,i)=>row.forEach(w=>add(i,[w,...(t.spellings?t.spellings[w]||[]:(forms[w]||'').split(',').filter(Boolean))])))
  const m={entries,index,add,remove,merge,commit}
  models.set(t,m)
  return m
 }
 // These are complete answers to a shape-of-pasta or soup question only.
 const meals=model(get('meals'))
 for(const word of ['ברגים','פפיונים','פרפרים','צדפים','קונכיות','כתום','תימני'])
  meals.remove(meals.index.get(normalize(word)))
 // Shelf questions are built later and take their additions in shelves.cjs.
 for(const [id,band,tokens] of lines('additions.txt')){
  if(/^s[0-9a-f]{12}$/.test(id)&&!byId.has(id))continue
  const t=get(id)
  if(t.type!=='R'||t.lex||t.prefix||!/^[1-6]$/.test(band))throw Error('Invalid topic/band '+id)
  for(const token of tokens.split(' '))model(t).add(Number(band)-1,token.replaceAll('_',' ').split('~'))
 }
 // Only transfer action forms into questions where the exact action belongs.
 // A method can take an object, but that object cannot score on its own.
 const methods=lines('culinary.txt')
 for(const id of ['chef','cookHeat']){
  const t=get(id),m=model(t)
  t.objects={}
  for(const [word,aliases,objects] of methods){
   const e=m.index.get(normalize(word))
   if(!e){
    if(id==='chef')throw Error('Unknown method '+word)
    continue
   }
   m.merge([word,...aliases.split(',')])
   if(objects)t.objects[e.word]=objects.split(',').map(normalize)
  }
 }
 // Inherit only self-contained foods. A parent's existing rank always wins.
 for(const id of ['israeliSnack','produce','legume','nuts','dairy','q193201ec06e6','q378ae47c90a3','tin','fryFood','qae09bd317658','q5918b8319e7f']){
  for(const {word,i,list} of model(get(id)).entries){
   if(['לבן','איירן','רוויון','שוקו','פרי הדר','פירות קקטוס','גי'].includes(word))continue
   if(list.some(w=>meals.index.has(normalize(w))))continue
   meals.add(Math.min(4,i+1),list)
  }
 }
 const tiers=lines('tiers.txt')
 // Shelf questions are compiled later; shelves.cjs applies their ranks.
 for(const [id,level] of tiers)if(!/^s[0-9a-f]{12}$/.test(id)&&(get(id).type!=='R'||!/^[1-6]$/.test(level)))throw Error('Invalid rank '+id)
 const groups=lines('variants.txt')
 const rules=groups.map(([scope,source])=>{
  if(!scope.startsWith('@'))get(scope)
  const words=source.split(',')
  const keys=words.filter(w=>/[א-ת]/.test(w)).map(normalize)
  return {scope,words,keys}
 })
 for(const t of catalog.filter(t=>(!t.reference||t.id==='jobs')&&!t.lex&&!t.prefix&&t.type==='R')){
  const m=model(t)
  const domain=t.id==='jobs'?'people':t.domain
  for(const {scope,words,keys} of rules){
   if(t.objects&&scope.startsWith('@'))continue
   if(t.id==='recipe'&&scope.startsWith('@')&&words[0]==='שקית')continue
   if(scope!==t.id&&scope!=='@'+domain&&!(scope==='@general'&&!['names','world','words'].includes(domain)))continue
   if(scope==='@general'&&['people','tech'].includes(domain)&&['מפתח','ספר','מלח','תמונה','עץ','שולחן'].includes(words[0])&&t.id!=='storePhone')continue
   if(scope==='@general'&&words[0]==='מטען'&&t.domain==='travel')continue
   if(scope==='@general'&&t.id==='coffee')continue
   if(keys.some(k=>m.index.has(k)))m.merge(words)
  }
  for(const [id,level,items] of tiers)if(t.id===id)for(const token of items.split(' ')){
   // An answer from edition.txt arrives later; edition.cjs checks every pin.
   const e=m.index.get(normalize(token.replaceAll('_',' ')))
   if(!e)continue
   if(e.revised)throw Error('Repeated rank adjustment '+id+' '+token)
   // The edition pin is final. Move early only while the old band stays full.
   if([...m.entries].filter(x=>x.i===e.i).length>2)e.i=Number(level)-1
   e.revised=true
  }
  m.commit()
 }
 // Identical tasks imported under separate IDs should not disagree on validity.
 // Keep the existing ID and local tier for every previously graded answer.
 for(const [a,b] of twins){
  get(b).family=get(a).family||a
  get(b).mix=true
  for(const [target,source] of [[a,b],[b,a]]){
   const dest=model(get(target))
   for(const {list,i} of model(get(source)).entries){
    if(list.some(w=>dest.index.has(normalize(w))))dest.merge(list)
    else dest.add(Math.min(4,i),list)
   }
   dest.commit()
  }
 }
 // The live bank already covers these imported subjects. Keep its IDs,
 // progress and established tiers, and draw each subject only once.
 for(const [live,imported] of [
  ['q84118e452566','qbba064390bbd'],['q1f0b7a437042','q3dc1a896d7b0'],
  ['qdfcfbeb9d3d2','q32330f7015fa'],['q63b8a2680908','q45871d9c4bda'],
  ['q9017621817ea','qcbfc4c093aba'],['qd7fbac204100','qdd4c2614d6cc'],
  ['q400fc1f2502c','q484572242250'],['q298200f37975','qb602bc0037f1'],
  ['qa662854fa6f2','q010c3b957455'],['q6073ace14574','q919f591de3d7']
 ]){
  const dest=model(get(live)),source=get(imported)
  for(const {list,i} of model(source).entries){
   if(list.some(w=>dest.index.has(normalize(w))))dest.merge(list)
   else dest.add(i,list)
  }
  dest.commit()
  source.reference=true
 }
 // Each letter challenge keeps its ID and original tiers for surviving words.
 // A plural can qualify independently of its singular. No English aliases here.
 for(const t of catalog.filter(t=>t.lex)){
  const parent=model(get(t.sourceId)),prev=model(t),next=new Map()
  for(const entry of prev.entries){
   const src=parent.index.get(normalize(entry.word))
   if(src&&(!next.has(src)||next.get(src).i>entry.i))next.set(src,entry)
  }
  for(const src of parent.entries)if(!next.has(src))next.set(src,null)
  prev.entries.clear();prev.index.clear()
  for(const [src,old] of next){
   const valid=src.list.filter(w=>/^[א-ת ׳״'־-]+$/.test(w)&&satisfiesLetters(t,w))
   if(valid.length)prev.add(src.revised?src.i:old?.i??src.i,old&&valid.includes(old.word)?[old.word,...valid]:valid)
  }
  prev.commit()
 }
}
module.exports.twins=twins
