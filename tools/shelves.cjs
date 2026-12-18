// Stable file order is part of the compact room history. Append new volumes.
// Each line contains question metadata and concepts in order of salience.
// A tilde joins synonyms/inflexions. They are never separate scoring slots.
module.exports=({read,catalog,normalize})=>{
 const ids=new Set(catalog.map(x=>x.id))
 const shelf=new Map()
 const titles=new Set(catalog.filter(t=>!t.reference&&!t.lex).map(t=>normalize(t.main||t.prompt)))
 for(const name of read('shelves/index.txt').trim().split(/\s+/).filter(Boolean)){
  const lines=read('shelves/'+name+'.txt').trim().split('\n')
  for(const line of lines){
   const [id,domain,family,main,hint,items]=line.split('|')
   if(!items||!main||main.length>=48||!family||!domain||ids.has(id)||titles.has(normalize(main)))throw Error('Invalid or repeated question '+id+' '+main)
   ids.add(id);titles.add(normalize(main))
   const t={id,domain,family,main,prompt:main,edited:true,type:'R',rows:Array.from({length:6},()=>[]),spellings:{}}
   if(hint){t.rule=hint;t.prompt+=' ('+hint+')'}
   const groups=items.split(' '),seen=new Set()
   if(groups.length<12||hint.length>=35)throw Error('Short list or long hint '+id)
   let start=0
   for(const [i,frac] of [.245,.49,.70,.85,.95,1].entries()){
    const end=Math.min(groups.length-2*(5-i),Math.max(start+2,Math.round(frac*groups.length)))
    for(const token of groups.slice(start,end)){
     const terms=token.replaceAll('_',' ').split('~')
     for(const term of terms){
      const k=normalize(term)
      if(!k||seen.has(k)||term.length>50||/[<>&|]/.test(term))throw Error('Invalid answer '+id+' '+term)
      seen.add(k)
     }
     t.rows[i].push(terms[0])
     if(terms.length>1)t.spellings[terms[0]]=terms.slice(1)
    }
    start=end
   }
   catalog.push(t)
   shelf.set(id,{t,owner:new Map([...t.rows.flat()].flatMap(w=>[w,...t.spellings[w]||[]].map(f=>[normalize(f),w])))})
  }
 }
 // An explicit tier from additions.txt never moves an answer that the ordered
 // shelf already ranks. A new spelling joins its concept, a new concept its band.
 for(const line of read('additions.txt').split('\n')){
  const [id,band,tokens]=line.split('|')
  if(!/^s[0-9a-f]{12}$/.test(id))continue
  if(!shelf.has(id)||!/^[1-6]$/.test(band))throw Error('Unknown shelf question '+id)
  const {t,owner}=shelf.get(id)
  for(const token of tokens.split(' ')){
   const terms=token.replaceAll('_',' ').split('~')
   const found=[...new Set(terms.map(w=>owner.get(normalize(w))).filter(Boolean))]
   if(found.length>1)throw Error('Conflicting additions in '+id+' '+terms.join('/'))
   const word=found[0]||terms[0]
   if(!found.length)t.rows[band-1].push(word)
   for(const term of terms){
    const k=normalize(term)
    if(!k||term.length>50||/[<>&|]/.test(term))throw Error('Invalid answer '+id+' '+term)
    if(owner.has(k))continue
    owner.set(k,word)
    if(term!==word)(t.spellings[word]||=[]).push(term)
   }
  }
 }
}
