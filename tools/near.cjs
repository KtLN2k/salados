// Build a small proximity index once, without scanning answer sets during
// room transitions. Count each matching concept just once in each direction.
// This catches overlap across domains, including long and short names.
module.exports=({catalog,forms,normalize})=>{
 const index=new Map(),sizes=new Map()
 for(const t of catalog){
  if(t.reference||t.lex||t.id==='aleph')continue
  const words=t.rows.flat()
  const hits=new Map()
  for(const [n,w] of words.entries()){
   const spellings=t.spellings?t.spellings[w]||[]:(forms[w]||'').split(',')
   for(const key of new Set([w,...spellings].map(normalize).filter(Boolean))){
    const matches=index.get(key)||[]
    for(const [other,i] of matches){
     if(t===other||t.family&&t.family===other.family)continue
     if(!hits.has(other))hits.set(other,[new Set(),new Set()])
     const [a,b]=hits.get(other)
     a.add(n);b.add(i)
    }
    matches.push([t,n]);index.set(key,matches)
   }
  }
  sizes.set(t,words.length)
  for(const [other,[a,b]] of hits){
   if(Math.min(a.size,b.size)<6)continue
   const x=a.size/words.length,y=b.size/sizes.get(other)
   if(Math.min(x,y)<.32&&Math.max(x,y)<.72)continue
   ;(t.near??=[]).push(other.id)
   ;(other.near??=[]).push(t.id)
  }
 }
}
