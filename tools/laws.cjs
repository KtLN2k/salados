// The rarity law at build time. Every approved race question passes the same
// rules, in this order, whatever file its answers came from:
//  1. Identity: one idea has one key and one band. A compound listed both in
//     the singular and the plural, or with and without the question's own
//     category word (הר מירון, מירון), is merged into its more common band,
//     and so are the words of one line in tools/synonyms.txt.
//  2. Reach: a listed answer plus a description (colour, size, material,
//     purpose…) is at most qualifierReach bands above that answer, unless a
//     reviewed survey graded the question. A name of a kind keeps its band.
//  3. Check: no band is filled to meet a quota. A band with fewer than two
//     answers is reported as a content gap for the survey or the editor.
// Proper names (people, places, countries) are names, not qualified answers.
const named=t=>t.family==='map-il'||['names','world'].includes(t.domain)
const playable=t=>t.approved&&t.type==='R'&&!t.lex&&!t.prefix
function model(t,law){
 const entries=t.rows.flatMap((row,i)=>row.map(word=>({word,i,forms:t.spellings?.[word]||[]})))
 const index=new Map()
 for(const e of entries)for(const f of [e.word,...e.forms])index.set(law.normalize(f),e)
 return {entries,index}
}
function commit(t,entries){
 t.rows=Array.from({length:6},()=>[])
 const spellings={}
 for(const e of entries){
  t.rows[e.i].push(e.word)
  if(e.forms.length)spellings[e.word]=e.forms
 }
 t.spellings=spellings
}
function isPlural(s,p,law,first){
 const S=law.normalize(s),P=law.normalize(p)
 if(S.length<2||S===P)return false
 if([S+'ימ',S+'ות'].includes(P)||first&&P===S+'י')return true
 const stem=/[הת]$/.test(S)&&S.length>=3?S.slice(0,-1):''
 return !!stem&&(P===stem+'ות'||first&&P===stem+'י')
}
function parseSynonyms(text,normalize){
 const seen=new Set()
 return text.split('\n').filter(l=>l.trim()&&!l.startsWith('#')).map(l=>{
  const words=l.trim().split(/\s+/).map(w=>w.replaceAll('_',' '))
  if(words.length<2)throw Error('Synonyms need two words: '+l)
  for(const k of new Set(words.map(normalize))){if(!k||seen.has(k))throw Error('Repeated synonym '+l);seen.add(k)}
  return words
 })
}
function identity({catalog,law,synonyms=[]}){
 let merged=0
 for(const t of catalog){
  if(!playable(t)||named(t))continue
  const {entries}=model(t,law),title=law.categoryWords(t)
  const tokens=e=>law.plain(e.word).split(' ')
  const same=(x,y)=>{
   const a=tokens(x),b=tokens(y)
   if(a.length>=2&&a.length===b.length){
    const diff=a.map((k,j)=>k===b[j]?-1:j).filter(j=>j>=0)
    if(diff.length===1&&(isPlural(a[diff[0]],b[diff[0]],law,diff[0]===0)||isPlural(b[diff[0]],a[diff[0]],law,diff[0]===0)))return true
   }
   // y repeats the category word in front of x.
   return b.length===a.length+1&&title.some(w=>law.sameWord(w,b[0]))&&law.normalize(b.slice(1).join(' '))===law.normalize(x.word)
  }
  for(const x of entries)for(const y of entries){
   if(x===y||x.gone||y.gone||!same(x,y))continue
   const [keep,drop]=y.i<x.i?[y,x]:[x,y]
   keep.forms=[...new Set([...keep.forms,drop.word,...drop.forms])]
   drop.gone=true
   merged++
  }
  const live=model({rows:Array.from({length:6},(_,i)=>entries.filter(e=>!e.gone&&e.i===i).map(e=>e.word)),spellings:Object.fromEntries(entries.filter(e=>!e.gone).map(e=>[e.word,e.forms]))},law)
  const byWord=new Map(entries.filter(e=>!e.gone).map(e=>[law.normalize(e.word),e]))
  for(const words of synonyms){
   const own=words.map(w=>byWord.get(law.normalize(w))).filter((e,i,a)=>e&&!e.gone&&a.indexOf(e)===i).sort((a,b)=>a.i-b.i)
   if(!own.length)continue
   const [keep,...rest]=own
   for(const drop of rest){keep.forms.push(drop.word,...drop.forms);drop.gone=true;merged++}
   // Recognition learns the missing words, never one that another answer owns.
   const mine=new Set([keep.word,...keep.forms].map(law.normalize))
   for(const w of words){const k=law.normalize(w);if(!mine.has(k)&&!live.index.has(k)){keep.forms.push(w);mine.add(k)}}
   keep.forms=[...new Set(keep.forms)]
  }
  commit(t,entries.filter(e=>!e.gone))
 }
 return merged
}
function reach({catalog,law}){
 let capped=0
 const vocabulary=new Set()
 for(const t of catalog)for(const w of t.rows.flat())vocabulary.add(law.normalize(w))
 const known=k=>vocabulary.has(k)
 for(const t of catalog){
  if(!playable(t)||named(t)||t.surveyed)continue
  const {entries,index}=model(t,law)
  // Shorter answers first, so a parent's band is final before its children.
  for(const e of entries.slice().sort((a,b)=>law.plain(a.word).split(' ').length-law.plain(b.word).split(' ').length)){
   const words=law.plain(e.word).split(' ')
   for(let k=words.length-1;k>0;k--){
    const head=index.get(law.normalize(words.slice(0,k).join(' ')))
    if(!head||head===e)continue
    if(law.describes(words.slice(k),known)&&e.i>head.i+law.qualifierReach){e.i=head.i+law.qualifierReach;capped++}
    break
   }
  }
  commit(t,entries)
 }
 return capped
}
function check({catalog}){
 const gaps=[]
 for(const t of catalog){
  if(!playable(t))continue
  if(t.rows.length!==6||t.rows[0].length<1||t.rows.flat().length<20)throw Error('Race question breaks the rarity law '+t.id)
  t.rows.forEach((row,i)=>{if(row.length<2)gaps.push([t.id,i])})
 }
 return gaps
}
module.exports={identity,parseSynonyms,reach,check,isPlural,named}
