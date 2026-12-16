// Stable file order is part of the compact room history. Append new volumes.
// Each line contains question metadata and concepts in order of salience.
// A tilde joins synonyms/inflexions. They are never separate scoring slots.
module.exports=({read,catalog,normalize})=>{
 const ids=new Set(catalog.map(x=>x.id))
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
  }
 }
}
