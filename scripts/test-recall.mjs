// First thoughts: the opening order of every race question (tools/recall.txt)
// and the rule that every form of a verb is one answer (tools/verbs.txt).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
const require=createRequire(import.meta.url)
const {parseRecall,parseVerbs,applyRecall}=require('../tools/recall.cjs'),{parseSynonyms,named}=require('../tools/laws.cjs')
const {activeQuestions:all,questionIndex,resolve,evaluateAnswer,normalize}=runInNewContext(readFileSync('worker/bank.js','utf8')+
 ';({activeQuestions,questionIndex,resolve,evaluateAnswer,normalize})',{localStorage:{getItem(){return null},setItem(){}}})
const text=readFileSync('tools/recall.txt','utf8'),lines=parseRecall(text,normalize),byId=new Map(lines.map(l=>[l.id,l]))
// Every race question is ordered. A surveyed question follows its survey instead.
assert.deepEqual([...byId.keys()].sort(),Array.from(all,t=>t.id).sort())
for(const t of all){
 if(t.surveyed)continue
 const n=t.rows.map(r=>r.length)
 assert(n[0]>=2&&n[0]<=6,t.id+' COMMON '+n[0])
 // The Mediterranean list is closed: 21 countries.
 assert(t.id==='seaBorder'||n.every(Boolean),t.id+' has an empty band '+n)
 const {bands,removed}=byId.get(t.id)
 bands.forEach((list,i)=>{for(const forms of list){
  const hit=resolve(t,forms[0],false)
  // A merge or the reach of a description may only make an answer more common.
  assert(hit&&hit.i<=i,t.id+' '+forms[0]+' '+hit?.i+' > '+i)
  for(const f of forms)assert.equal(resolve(t,f,false)?.key,hit.key,t.id+' '+f)
 }})
 for(const [f] of removed)assert(!t.rows.flat().includes(f),t.id+' still lists '+f)
}
// What most players say first can never pay more than a surprising answer.
for(const [id,first,later] of [['q-sea','מגבת','כפכפים'],['q-green','דשא','קקטוס'],['s1bfb95333254','סירה','גונדולה'],['q63294777ba0c','אריה','גורילה']]){
 const score=w=>evaluateAnswer(questionIndex.get(id),w,0,false,false).score
 assert(score(first)<score(later),id+' '+first+' '+later)
}
// One action, one key: infinitive, present forms, noun, and the object alone.
const same=(id,...words)=>{
 const t=questionIndex.get(id),keys=words.map(w=>resolve(t,w,false)?.key)
 assert(keys[0]&&keys.every(k=>k===keys[0]),id+' '+words+' '+keys)
}
same('qf74b3b6c2739','לובשים פיג׳מה','ללבוש פיג׳מה','לובש פיג׳מה','לובשת פיג׳מה')
same('q-beach-day','לאכול אבטיח','אוכלים אבטיח','אבטיח')
same('q-beach-day','שוחים','לשחות','שוחה','שחייה')
// Words of one line in tools/synonyms.txt are one answer wherever one is listed.
same('q63294777ba0c','צ׳יטה','ברדלס')
const groups=parseSynonyms(readFileSync('tools/synonyms.txt','utf8'),normalize)
for(const t of all)if(!named(t))for(const words of groups){
 const own=new Set(t.rows.flat().map(normalize)),keys=new Set(words.filter(w=>own.has(normalize(w))).map(w=>resolve(t,w,false)?.key))
 assert(keys.size<=1,t.id+' '+words)
}
assert.throws(()=>parseSynonyms('א ב\nב ג',normalize),/Repeated/)
assert.notEqual(resolve(questionIndex.get('q-beach-day'),'לשתות בירה',false).key,resolve(questionIndex.get('q-beach-day'),'לשתות',false).key)
assert(parseVerbs(readFileSync('tools/verbs.txt','utf8')).length>200)
assert.throws(()=>parseVerbs('ישן ישנים ישן ישנה'),/Invalid verb/)
// An edit reports every broken line at once.
assert.throws(()=>parseRecall('a|x\nb|x|||||\nc|x y|||<b>|||',normalize),e=>/line 1/.test(e.message)&&/line 2/.test(e.message)&&/line 3/.test(e.message))
// Unnamed answers open one step rarer, removed ones leave, rare ones stay.
const law={normalize:s=>s,plain:s=>s},t={id:'t',approved:true,type:'R',rows:[['a','b'],['c'],['d'],['e'],['f'],['g']],spellings:{a:['aa']}}
applyRecall({catalog:[t],read:()=>'t|c~cc new|a||||h|b',law,forms:{}})
assert.deepEqual(t.rows,[['c','new'],['a'],[],['d','e'],['f'],['g','h']])
assert.deepEqual(t.spellings,{a:['aa'],c:['cc']})
for(const [bad,why] of [['t|c new|c||||','repeated'],['t|c new||||||zz','unknown'],['u|c new|||||','not a race'],['t|c a~d d|||||','joins|repeated']])
 assert.throws(()=>applyRecall({catalog:[t],read:()=>bad.split('|').concat(Array(8).fill('')).slice(0,8).join('|'),law,forms:{}}),new RegExp(why))
console.log('First thoughts for',all.length,'questions, band order, verb forms, synonyms, merged spellings and removed answers passed')
