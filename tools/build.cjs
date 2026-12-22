// node tools/build.cjs [categorized.jsonl] builds a deterministic static search index.
// worker/bank.js holds every answer for the server and the tests. The browser
// gets web/prompts.js: prompts and history positions, never answers.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const core=read('match-core.js'),engine=read('match.js')
const {plain,normalize,satisfiesLetters,indexedQuestion,playable}=vm.runInNewContext('const catalog=[];'+core+';({plain,normalize,satisfiesLetters,indexedQuestion,playable})')
const base=require('./core.json'), forms=require('./aliases.json')
delete forms['עוגה']
const canonical=new Map()
for(const line of read('forms.txt').trim().split('\n')){
 const [head,...list]=line.split(',')
 forms[head]=[...new Set([...(forms[head]||'').split(','),...list].filter(Boolean))].join(',')
}
for(const head of Object.keys(forms))canonical.set(normalize(head),head)
for(const [head,list] of Object.entries(forms)){
 for(const word of list.split(',')){
  const k=normalize(word)
  if(canonical.has(k)&&canonical.get(k)!==head)throw Error('conflicting aliases: '+word+' / '+canonical.get(k)+' / '+head)
  canonical.set(k,head)
 }
}
const topics=new Map(Object.keys(base).map(k=>[k,new Map()]))
function put(id,band,raw){
 const bucket=topics.get(id),clean=raw.trim()
 if(!bucket||!clean||clean.length>50||!Number.isInteger(band)||band<0||band>5||/[<>&]/.test(clean))throw Error('Invalid record '+[id,band,clean])
 const word=canonical.get(normalize(clean))||clean,key=normalize(word)
 if(!bucket.has(key))bucket.set(key,{word,band})
}
function ingest(id,lines){
 if(lines.length!==6)throw Error(id)
 lines.forEach((l,i)=>l.split(',').forEach(w=>put(id,i,w)))
}
for(const [id,t] of Object.entries(base))ingest(id,t.levels)
for(const part of read('extra.txt').trim().split(/^\[/m).slice(1)){
 const [id,...lines]=part.trim().split('\n')
 ingest(id.slice(0,-1),lines)
}
const add=(routes,words)=>{
 for(const [id,i] of Object.entries(routes))for(const word of words)put(id,i,word)
}
require('./families.cjs')(add)
// Only edible fruits plausibly sold at Israeli stalls are inherited.
for(const {word,band} of topics.get('fruit').values()){
 if(band<=3||['קומקוואט','פיטנגו','דוריאן','אגוז לוז','שיזף','שקד ירוק','גויאבה תות','תמר הינדי','לונגן','חושחש','פיזליס'].includes(word))
  put('market',Math.min(5,band+1),word)
}
const routes=require('./routes.json')
function importRecord({word,tags,variants=[]}){
 if(!Array.isArray(tags)||!tags.length||tags.some(tag=>!Object.hasOwn(routes,tag)))throw Error('Unknown tags '+tags)
 const parent=canonical.get(normalize(word))||word
 for(const tag of tags)add(routes[tag],[parent])
 if(variants.length){
  if(variants.some(v=>typeof v!=='string'||!normalize(v)||/[<>&,]/.test(v)))throw Error('Invalid variants')
  forms[parent]=[...new Set([...(forms[parent]||'').split(','),...variants].filter(Boolean))].join(',')
 }
}
for(const file of [path.join(__dirname,'imports.jsonl'),...process.argv.slice(2)])
 for(const line of fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean))importRecord(JSON.parse(line))
const catalog=[...topics].map(([id,words])=>{
 const {type,prompt}=base[id],rows=Array.from({length:6},()=>[])
 for(const {word,band} of words.values())rows[band].push(word)
 if(rows.some(r=>!r.length))throw Error('Empty band '+id)
 return {id,type,prompt,rows}
})
require("./categories.cjs")({catalog,read,normalize,canonical})
require("./editor.cjs")({catalog,read,normalize})
require("./expand.cjs")({catalog,read,normalize,forms})
require("./refine.cjs")({catalog,read,normalize,forms,satisfiesLetters})
require("./edition.cjs")({catalog,read,normalize,forms})
require('./shelves.cjs')({catalog,read,normalize})
require('./rotation.cjs').review({catalog,read,normalize})
// The rarity law (tools/match.js) grades every approved question the same way.
const law=vm.runInNewContext('const catalog=[];'+core+engine.split('// Keep all known forms')[0]+';({plain,normalize,rarityBand,rarityFromSurvey,rarityFloors,qualifierReach,describes,categoryWords,sameWord})')
const laws=require('./laws.cjs')
// Verb forms are one answer, then the recall order sets the opening bands.
const recall=require('./recall.cjs'),actions=()=>recall.actions({catalog,read,law,forms})
actions();const recalled=recall.applyRecall({catalog,read,law,forms})
actions()
// The same task under an older ID keeps the same answers and bands.
for(const [a,b] of require('./refine.cjs').twins){
 const [from,to]=[a,b].map(id=>catalog.find(t=>t.id===id))
 to.rows=from.rows.map(r=>[...r]);to.spellings={...from.spellings}
}
const merged=laws.identity({catalog,law,synonyms:laws.parseSynonyms(read('synonyms.txt'),law.normalize)})
// Reviewed frequency evidence replaces editorial grades on surveyed questions.
const surveyed=require('./survey.cjs').applySurvey({catalog,read,law,forms,text:process.env.SURVEY_FILE?fs.readFileSync(process.env.SURVEY_FILE,'utf8'):undefined})
const capped=laws.reach({catalog,law})
const gaps=laws.check({catalog})
console.log('Recall:',recalled,'questions ordered by first thoughts')
console.log('Rarity law:',merged,'merged,',capped,'qualifiers capped,',surveyed,'surveyed,',new Set(gaps.map(g=>g[0])).size,'questions with thin bands')
require('./near.cjs')({catalog,forms,normalize})
// Keep this set independent of which prompts have been opened in a session.
const vocabulary=new Set(),answers=new Set()
// A geresh may disappear on a phone. Retain only unambiguous *spellings*,
// never another question's concept, grade or approval.
const gereshForms=new Map()
function noteSpelling(s){
 if(!/[א-ת][׳'’]/u.test(s))return
 const k=plain(s),form=s.replace(/['’]/g,'׳')
 if(!gereshForms.has(k))gereshForms.set(k,form)
 else if(gereshForms.get(k)!==form)gereshForms.set(k,null)
}
for(const t of catalog)for(const word of t.rows.flat()){
 const key=normalize(word)
 vocabulary.add(key)
 if(t.approved){answers.add(key);noteSpelling(word)}
 for(const v of t.spellings?t.spellings[word]||[]:(forms[word]||'').split(',')){
  if(v)vocabulary.add(normalize(v))
  if(v&&t.approved)noteSpelling(v)
 }
}
// Hebrew forms that some answer lists together as one concept: a plural or a
// dual next to its singular, or a full spelling next to a defective one. A
// known word joins another listed word only through such explicit evidence.
// Keys keep doubled yods and spaces: מספריים (scissors) never borrows מספרים
// (numbers), and פילים (elephants) never borrows פיל ים (elephant seal).
const looseKey=s=>plain(s).replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)])
const skeletonOf=k=>k[0]+k.slice(1).replace(/[וי]/g,'').replace(/א$/,'ה')
function pluralOf(p,s){
 if(p.length<4)return false
 if(/יימ$/.test(p))return [p.slice(0,-3),p.slice(0,-3)+'ה',p.slice(0,-2)].includes(s)
 if(/ימ$/.test(p))return ['','ה','י'].some(e=>p.slice(0,-2)+e===s)
 if(/ות$/.test(p))return ['','ה','ת','ית','א'].some(e=>p.slice(0,-2)+e===s)
 return false
}
const equivalents=new Map()
for(const t of catalog)for(const word of t.rows.flat()){
 const group=[...new Set([word,...(t.spellings?t.spellings[word]||[]:(forms[word]||'').split(','))].filter(Boolean))]
 for(const x of group)for(const y of group){
  const a=looseKey(x),b=looseKey(y)
  if(a===b||normalize(x)===normalize(y)||/[^א-ת ]/.test(a+b))continue
  if(!pluralOf(a,b)&&!pluralOf(b,a)&&!(a.length>=3&&skeletonOf(a).length>=3&&skeletonOf(a)===skeletonOf(b)))continue
  if(!equivalents.has(a))equivalents.set(a,new Set())
  equivalents.get(a).add(normalize(y))
 }
}
const asData=x=>'JSON.parse('+JSON.stringify(JSON.stringify(x))+')'
const out=['// Generated by tools/build.cjs. Edit source dictionaries instead. Server only.',
 'const catalog='+asData(catalog),'const aliases='+asData(forms),
 'const knownForms='+JSON.stringify([...vocabulary].sort().join(' ')),
 'const judgeSpellings=new Map('+asData([...gereshForms].filter(([,form])=>form))+')',
 'const formEquivalents=new Map('+asData([...equivalents].sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,[...v].sort().join(' ')]))+')',
 'const answerCount='+answers.size,core,engine].join('\n')
vm.runInNewContext(out+`
const validated=new Set()
let count=0
for(const t of catalog){
 count+=t.entries.length
 for(const k of t.map.keys())validated.add(k)
}
if(validated.size!==lexicon.size||Array.from(validated).some(k=>!lexicon.has(k)))throw Error('Inconsistent lexicon')
console.log(catalog.length,'topics,',count,'entries,',lexicon.size,'forms')
`,{console})
fs.writeFileSync(process.env.BANK_OUT||path.join(__dirname,'../worker/bank.js'),out)
// The browser needs the playable prompts and each one's position in the
// history mask. An archived question keeps its slot as {} so the masks of
// earlier versions still line up. Rows, spellings and tiers stay server-side.
const prompts=catalog.filter(t=>indexedQuestion(t)||t.redirect).map(t=>{
 const entry={}
 if(!indexedQuestion(t))Object.assign(entry,{id:t.id,reference:true})
 if(t.redirect)Object.assign(entry,{id:t.id,redirect:t.redirect})
 if(playable(t)){
  Object.assign(entry,{id:t.id,approved:true,type:t.type,prompt:t.prompt})
  if(t.main&&t.main!==t.prompt)entry.main=t.main
  if(t.rule)entry.rule=t.rule
 }
 return entry
})
const client=['// Generated by tools/build.cjs. Prompts and history positions only.',
 '// Answers, spellings and tiers stay in the server bank until a reveal.',
 'const catalog='+asData(prompts),core].join('\n')
const leaked=catalog.filter(playable).flatMap(t=>t.rows.slice(4).flat()).filter(w=>w.length>3&&!prompts.some(p=>p.prompt?.includes(w))&&client.includes(JSON.stringify(w).slice(1,-1)))
if(leaked.length)throw Error('Rare answers in the browser bundle: '+leaked.slice(0,5))
if(!process.env.BANK_OUT)fs.writeFileSync(path.join(__dirname,'../web/prompts.js'),client)
