// One idea, one key. Within a reviewed question, a compound answer listed both
// in the singular and in the plural (סרטן נזיר and סרטני נזיר) is one concept.
// The more common grade wins and the other spelling stays recognized. Single
// words and place names are left alone: פירה and פירות, גרש and גרשיים differ.
function isPlural(s,p,normalize,first){
 const S=normalize(s),P=normalize(p)
 if(S.length<2||S===P)return false
 if([S+'ימ',S+'ות'].includes(P)||first&&P===S+'י')return true
 const stem=/[הת]$/.test(S)&&S.length>=3?S.slice(0,-1):''
 return !!stem&&(P===stem+'ות'||first&&P===stem+'י')
}
function mergePlurals({catalog,normalize,plain}){
 let merged=0
 const skipped=[]
 for(const t of catalog){
  if(!t.approved||t.type!=='R'||t.lex||t.prefix||t.family==='map-il'||['names','world'].includes(t.domain))continue
  const ent=t.rows.flatMap((row,i)=>row.map((w,order)=>({w,i,order,toks:plain(w).split(' ')})))
  for(const x of ent)for(const y of ent){
   if(x===y||x.gone||y.gone||x.toks.length<2||x.toks.length!==y.toks.length)continue
   const diff=x.toks.map((k,j)=>k===y.toks[j]?-1:j).filter(j=>j>=0)
   if(diff.length!==1||!isPlural(x.toks[diff[0]],y.toks[diff[0]],normalize,diff[0]===0))continue
   const [keep,drop]=y.i<x.i||y.i===x.i&&y.order<x.order?[y,x]:[x,y]
   // Every band keeps two answers, as the editorial rules require.
   if(drop.i!==keep.i&&t.rows[drop.i].length<=2){skipped.push(t.id+' '+drop.w);continue}
   t.rows[drop.i]=t.rows[drop.i].filter(w=>w!==drop.w)
   t.spellings??={}
   t.spellings[keep.w]=[...new Set([...(t.spellings[keep.w]||[]),drop.w,...(t.spellings[drop.w]||[])])]
   delete t.spellings[drop.w]
   drop.gone=true
   merged++
  }
 }
 return {merged,skipped}
}
module.exports={mergePlurals,isPlural}
