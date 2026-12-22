// Compile contextual answers and accepted spellings after the legacy bank.
// Every edit is scoped to a stable topic ID, never to a player or a device.
module.exports=({catalog,read,normalize,forms})=>{
 const active=catalog.filter(t=>!t.reference&&!t.lex&&t.id!=='aleph')
 const rows=file=>read(file).split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'))
 const topics=new Map(active.map(t=>[t.id,t]))
 const edits=new Map(rows('edition.txt'))
 if(edits.size!==rows('edition.txt').length)throw Error('Repeated topic in edition')
 for(const id of edits.keys())if(!topics.has(id))throw Error('Inactive topic '+id)
 const pinned=new Map(),landed=new Set()
 for(const [id,level,tokens] of rows('tiers.txt')){
  for(const s of tokens.split(' '))pinned.set(id+'|'+normalize(s.replaceAll('_',' ')),Number(level)-1)
 }
 // Keep explicit anchor grades even on very large lists.
 for(const [id,w,i] of [['marketfruit','אננס',2],['skin','שמן גזר',4],['meals','לחם',0]])pinned.set(id+'|'+normalize(w),i)
 const inflections=rows('inflections.txt').map(([s])=>s.split(','))
 const diction=new Map()
 for(const group of inflections)for(const word of group){
  if(!diction.has(word))diction.set(word,new Set())
  for(const w of group)diction.get(word).add(w)
 }
 // A translation or inflection for the wrong sense must not be inherited.
 const exclusions=new Map()
 for(const [ids,words] of rows('senses.txt'))for(const id of ids.split(' ')){
  if(!topics.has(id))throw Error('Unknown sense scope '+id)
  const keys=exclusions.get(id)||new Set()
  for(const w of words.split(','))keys.add(normalize(w))
  exclusions.set(id,keys)
 }
 const models=new Map(),salience=new Map()
 for(const topic of active){
  const {id,type}=topic,entries=new Set(),index=new Map()
  function attach(e,words){
   for(const word of words){
    const k=normalize(word)
    if(!k||word.length>50||/[<>&|]/.test(word))throw Error('Invalid term '+id+' '+word)
    if(index.has(k))continue
    e.words.push(word);index.set(k,e)
   }
  }
  function insert(words,i,base){
   const e={word:words[0],words:[],i,base,order:entries.size}
   entries.add(e);attach(e,words)
   return e
  }
  topic.rows.forEach((row,i)=>row.forEach(word=>{
   const variants=topic.spellings?topic.spellings[word]||[]:(forms[word]||'').split(',').filter(Boolean)
   insert([word,...variants],i,true)
  }))
  function merge(chosen,other){
   entries.delete(other)
   for(const w of other.words)index.delete(normalize(w))
   attach(chosen,other.words)
  }
  const oldSize=entries.size
  for(const token of (edits.get(id)||'').split(' ').filter(Boolean)){
   const grade=token[0],words=token.slice(1).replaceAll('_',' ').split('~')
   if(!/^[1-6~]$/.test(grade))throw Error('Missing grade '+id)
   const hits=Array.from(new Set(words.map(w=>index.get(normalize(w))).filter(Boolean)))
   if(!hits.length){
    if(grade==='~'||type==='H')throw Error('Missing anchor '+id+' '+token)
    insert(words,Number(grade)-1,false)
   }else{
    const chosen=hits.sort((a,b)=>a.i-b.i)[0]
    // A chronological entry has its own age metadata. Do not collapse its key.
    if(type==='R')for(const other of hits.slice(1))merge(chosen,other)
    attach(chosen,words)
    if(type==='R'&&grade!=='~')chosen.i=Math.min(chosen.i,Number(grade)-1)
   }
  }
  models.set(id,{topic,entries,index,attach,insert,merge,oldSize})
  if(type==='R'&&!topic.prefix&&!topic.broad)for(const e of entries){
   const k=normalize(e.word)
   if(e.i<2)salience.set(k,(salience.get(k)||0)+(e.i?1:2))
  }
 }
 // Narrow-to-broad only. Local answers and tier decisions take precedence.
 for(const [id,children] of rows('include.txt')){
  const target=models.get(id)
  for(const child of children.split(' ')){
   if(!target||!models.has(child)||id===child)throw Error('Bad inclusion '+id+' '+child)
   const narrower=models.get(child)
   if(!target.topic.broad&&!target.topic.prefix){
    target.topic.family??=narrower.topic.family||id
    narrower.topic.family??=target.topic.family
   }
   for(const e of narrower.entries){
    if(e.words.some(w=>target.index.has(normalize(w)))){
     if(target.topic.family&&target.topic.family===narrower.topic.family){
      const hit=e.words.map(w=>target.index.get(normalize(w))).find(Boolean)
      target.attach(hit,e.words)
     }
     continue
    }
    target.insert(e.words,Math.min(4,e.i+(target.topic.broad&&target.topic.family!==narrower.topic.family?1:0)),false)
   }
  }
 }
 for(const {topic:t,entries,index,attach,merge,oldSize} of models.values()){
  // Project approved local inflections only onto an unambiguous stem.
  if(!t.prefix&&t.family!=='names'&&!['world','names'].includes(t.domain)&&
     !['states','cities','basket','seaBorder'].includes(t.id)&&
     !/^(?:שם של )?(?:עיר|מדינה|הר|נהר|נחל) /.test(t.main)){
   // Merge only independently listed noun forms, never a word found merely
   // through someone else's alias, e.g. an ambiguous adjective or surname.
   if(t.type==='R')for(const e of entries){
    for(const w of diction.get(e.word)||[]){
     const other=index.get(normalize(w))
     if(!other||other===e||other.word!==w)continue
     if(pinned.has(t.id+'|'+normalize(other.word)))continue
     if(other.i<e.i)e.i=other.i
     merge(e,other)
    }
   }
   const pending=new Map()
   for(const e of entries)for(const w of e.words){
    for(const variant of diction.get(w)||[]){
     const key=normalize(variant)
     if(index.has(key))continue
     if(pending.has(key)&&pending.get(key)?.e!==e)pending.set(key,null)
     else pending.set(key,{e,variant})
    }
   }
   for(const hit of pending.values())if(hit)attach(hit.e,[hit.variant])
  }
  if(t.type==='R'){
   // Rarity law, opening estimate: each answer keeps the editor's band for
   // THIS question. No band is filled or emptied to meet a quota. A word that
   // is a top answer in many questions is a default thought and drops a band.
   for(const e of entries){
    const k=normalize(e.word),lock=pinned.get(t.id+'|'+k)
    if(lock!==undefined){e.i=lock;landed.add(t.id+'|'+k);continue}
    const defaultWord=!t.prefix&&t.domain!=='names'&&(salience.get(k)||0)>=11
    if(defaultWord&&e.i>0)e.i--
   }
  }
  const bands=Array.from({length:6},()=>[]),spellings={}
  for(const e of entries){
   bands[e.i].push(e.word)
   const blocked=exclusions.get(t.id)
   if(blocked?.has(normalize(e.word)))throw Error('Cannot exclude canonical answer '+t.id+' '+e.word)
   const aliases=e.words.slice(1).filter(w=>!blocked?.has(normalize(w)))
   if(aliases.length)spellings[e.word]=aliases
  }
  if(!bands[0].length||entries.size<6)throw Error('Insufficient answers '+t.id+' '+oldSize+' '+bands.map(b=>b.length))
  t.rows=bands;t.spellings=spellings
 }
 // Shelf questions take their ranks in shelves.cjs.
 const missed=[...pinned.keys()].filter(key=>!/^s[0-9a-f]{12}\|/.test(key)&&!landed.has(key))
 if(missed.length)throw Error('Missing rank adjustment '+missed.join(', '))
 // The two "before ים" tasks had different help text but the same question.
 // Keep both IDs resolvable for outstanding rounds. Draw the merged task once.
 const duplicate=topics.get('link974ae90ff47c')
 if(duplicate.main!==topics.get('slogan').main)throw Error('Expected legacy duplicate')
 duplicate.reference=true
 duplicate.redirect='slogan'
}
