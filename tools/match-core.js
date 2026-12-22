// Shared by the browser bundle (web/prompts.js) and the server bank (worker/bank.js).
// Nothing here may read answer rows, spellings or the known-forms list.
const ranks=['COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ULTIMATE']
const rand=n=>Math.floor(Math.random()*n)
function shuffle(items){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem('salados-'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('salados-'+k,JSON.stringify(v))}catch{}}
const ROUND_SECONDS=25, ROUND_MS=ROUND_SECONDS*1000
// The rarity law's public numbers, for the result screen and the rules. The
// law itself, with its word lists, stays server-side in tools/match.js.
const rarityFloors=[20,8,3,1,.3] // percent floors of COMMON…LEGENDARY. Below the last: ULTIMATE
const qualifierReach=2
function plain(s){
 return s.replace(/^C\+\+$/i,'סי פלוס פלוס').replace(/^C#$/i,'סי שארפ').normalize('NFKD').toLowerCase().replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7'׳״"’]/g,'').replace(/[^א-תa-z0-9]+/g,' ').trim()
}
function normalize(s){
 const p=plain(s)
 if(p==='בגד ים'||p==='בגדי ים')return 'בגד-ים'
 // ים is a separate noun in ״של ים״, but a plural ending in ״שלים״.
 // Keep its boundary before collapsing spaces and repeated yods.
 return p.replace(/ ים$/,'-ים').replace(/ /g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).replace(/יי/g,'י').replace(/וו/g,'ו')
}
function satisfiesLetters(t,s){
 if(!t.lex)return true
 const [kind,x]=t.lex
 if(/[a-z0-9]/i.test(s))return false
 const w=plain(s).replace(/[^א-ת]/g,'')
 return kind==='length'?w.length===x:kind==='start'?w.startsWith(x):kind==='end'?w.endsWith(x):w.replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).includes(x)
}
// One insertion, deletion, substitution or adjacent swap.
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 if(a.length<b.length)return oneEdit(b,a)
 let k=0
 while(k<b.length&&a[k]===b[k])k++
 if(a.length>b.length)return a.slice(k+1)===b.slice(k)
 if(k===a.length)return false
 if(a.slice(k+1)===b.slice(k+1))return true
 return a[k]===b[k+1]&&a[k+1]===b[k]&&a.slice(k+2)===b.slice(k+2)
}
// Preserve the ID index for in-flight games and old daily snapshots only.
const indexedQuestion=t=>!!t&&!t.reference&&!t.lex&&t.id!=='aleph'
const historyQuestions=catalog.filter(indexedQuestion)
const playable=t=>t?.approved===true
const activeQuestions=historyQuestions.filter(playable)
// Six seen flags per character. Only question positions, never answers or
// identities, travel with a join request. A stale or malformed mask is ignored.
const historyChars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function packHistory(positions,size){
 const mask=new Uint8Array(Math.ceil(size/6))
 for(const i of positions)if(Number.isInteger(i)&&i>=0&&i<size)mask[Math.floor(i/6)]|=1<<(i%6)
 return Array.from(mask,n=>historyChars[n]).join('')
}
function readHistory(mask,size){
 if(typeof mask!=='string'||mask.length!==Math.ceil(size/6)||/[^A-Za-z0-9_-]/.test(mask))return []
 const ids=[]
 for(let j=0;j<mask.length;j++){
  let flags=historyChars.indexOf(mask[j])
  for(let k=0;flags;k++,flags>>=1)if((flags&1)&&j*6+k<size)ids.push(j*6+k)
 }
 return ids
}
const questionIndex=new Map(catalog.map(t=>[t.id,t]))
const familyOf=t=>t.group||t.family||t.id
