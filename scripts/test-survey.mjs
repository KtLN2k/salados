// No remote calls or credentials. Rarity evidence from a simulated panel
// replaces editorial grades with the same thresholds on every question.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {surveyQuestion,writeSurvey,check} from './race-survey.mjs'
const require=createRequire(import.meta.url)
const {parseSurvey}=require('../tools/survey.cjs')
const ctx=()=>({localStorage:{getItem(){return null},setItem(){}}})
const bank=runInNewContext(readFileSync('web/bank.js','utf8')+';({activeQuestions,resolve,normalize,questionIndex,rarityBand,rarityFromSurvey})',ctx())
const {normalize,rarityBand,rarityFromSurvey}=bank
assert.deepEqual([25,20,19.99,8,3,1,.3,.29,0].map(rarityBand),[0,0,1,1,2,3,4,5,5])
// Named: the band of the share. Unnamed: never COMMON or UNCOMMON, and never
// more common than 3 of the panel would be (2% of 150 is EPIC).
assert.deepEqual([[5,30,150],[0,1,150],[0,0,150],[5,0,150],[0,0,25],[4,0,25]].map(a=>rarityFromSurvey(...a)),[0,4,3,5,2,4])

// Every approved question accepts a survey of its own listed answers, and
// each answer lands in the band of its own share: no band is rebalanced.
for(const t of bank.activeQuestions){
 const words=t.rows.flat(),n=words.length,share=i=>Number((40*(n-i)/n).toFixed(2))
 const lines=[`${t.id}|@players|150`,...words.map((w,i)=>`${t.id}|${w.replaceAll(' ','_')}|${share(i)}`)]
 const rows=check(bank,t,lines,normalize)
 assert.equal(rows.flat().length,n,t.id)
 words.forEach((w,i)=>assert(rows[rarityBand(Math.max(1,Math.round(share(i)*1.5))/1.5)].includes(w),t.id+' '+w))
}
const sea=bank.questionIndex.get('q-sea'),panel='q-sea|@players|150'
assert.throws(()=>parseSurvey('q-sea|מגבת|high',normalize),/evidence/)
assert.throws(()=>parseSurvey('q-sea|מגבת|30',normalize),/@players/)
assert.throws(()=>parseSurvey('q-sea|@players|10\nq-sea|מגבת|30',normalize),/panel/)
assert.throws(()=>check(bank,sea,[panel,'q-sea|מגבת|30'],normalize),/Incomplete/)
const ten=sea.rows.flat().slice(0,10).map((w,i)=>`q-sea|${w.replaceAll(' ','_')}|${30-i}`)
assert.throws(()=>check(bank,sea,[panel,...ten,'q-sea|לא_קיים_בכלל|x'],normalize),/unknown/)
assert.throws(()=>check(bank,sea,[panel,...ten,'q-sea|מגבות|4'],normalize),/Repeated/)
// A survey that leaves the question without a COMMON answer breaks the law.
assert.throws(()=>check(bank,sea,[panel,...ten.map(l=>l.replace(/\|\d+$/,'|2'))],normalize),/rarity law/)

// A simulated panel on a real question. 150 players in six panels.
const t=sea,calls=[]
const typed=['מגבת','בגד ים','קרם הגנה','מגבות','מים','סנדוויצים','כריכים','מטקה','קרם שיזוף','פריסבי','שמשייה','כובע','צידנית','מחצלת']
const call=async(rule,data,schema)=>{
 calls.push(rule.slice(0,20))
 assert(!JSON.stringify(data).includes('token'))
 if(schema.properties.players)return {players:data.personas.map((p,i)=>({answers:[typed[i%3],typed[3+i%11],i%2?'אבטיח':'ספר']}))}
 if(rule.startsWith('List'))return {answers:['מצוף','סירה מתנפחת','מגבת','מחזיק לטלפון אטום']}
 return {items:data.candidates.map(text=>({text,
  fits:text!=='מחזיק לטלפון אטום',sameAs:{'קרם שיזוף':'קרם הגנה','מטקה':'מטקות'}[text]||'',
  canonical:{'סנדוויצים':'כריך','כריכים':'כריך'}[text]||(['קרם שיזוף','מטקה'].includes(text)?'':text),tier:text==='מצוף'?6:4})),
  misfits:['משאבה','לא ברשימה']}
}
const lines=await surveyQuestion(bank,t,{panels:6,call})
assert.equal(calls.length,8)
assert.equal(lines[0],panel)
const {rows:parsed,panels}=parseSurvey(lines.join('\n'),normalize)
assert.equal(panels.get('q-sea'),150)
const line=w=>parsed.find(r=>r.forms[0]===w)
assert.equal(line('משאבה').drop,true)
// 9 of 25 typed מגבת and 3 typed מגבות, one of them both: one concept, 11 players.
assert.equal(line('מגבת').share,44)
assert(line('כריך').forms.includes('סנדוויצים')&&line('כריך').forms.includes('כריכים'))
assert(line('קרם הגנה').forms.includes('קרם שיזוף'))
assert.equal(line('מצוף').tail,5)
assert(!parsed.some(r=>r.forms.includes('מחזיק לטלפון אטום')))
assert(!parsed.some(r=>r.forms.includes('מגבות')),'a listed spelling is not a new form')
const rows=check(bank,t,lines,normalize)
assert(rows[0].includes('מגבת')&&rows[0].includes('ספר'))
assert(rows[5].includes('מצוף'))
assert(!rows.flat().includes('משאבה'))
// Nobody named it, so a listed answer is at least EPIC with 150 players.
const named=new Set(parsed.filter(r=>r.share).map(r=>r.forms[0]))
for(const w of t.rows.flat())if(!named.has(w)&&rows.flat().includes(w))assert(rows.findIndex(r=>r.includes(w))>=3,w)
assert(rows.slice(3).flat().includes('כפכפים'))

// The written file replaces one question's block and keeps the rest.
const header='# header\n'
let file=writeSurvey(header+'other|x|1\n',t.id,lines)
file=writeSurvey(file,t.id,lines.slice(0,12))
assert.equal(file.split('\n').filter(l=>l.startsWith(t.id+'|')).length,12)
assert(file.includes(panel+'\n'))
assert(file.startsWith(header)&&file.includes('other|x|1'))

// End to end: the build applies the survey, and recognition follows it.
const dir=mkdtempSync(join(tmpdir(),'survey-'))
try{
 writeFileSync(join(dir,'survey.txt'),header+lines.join('\n')+'\n')
 execFileSync(process.execPath,['tools/build.cjs'],{env:{...process.env,SURVEY_FILE:join(dir,'survey.txt'),BANK_OUT:join(dir,'bank.js')},stdio:'pipe'})
 const built=runInNewContext(readFileSync(join(dir,'bank.js'),'utf8')+';({resolve,questionIndex,evaluateAnswer})',ctx())
 const q=built.questionIndex.get('q-sea')
 assert(q.surveyed)
 assert.equal(built.resolve(q,'סנדוויצים',false).word,'כריך')
 assert.equal(built.resolve(q,'קרם שיזוף',false).word,'קרם הגנה')
 assert.equal(built.resolve(q,'משאבה',false),null)
 assert.equal(built.evaluateAnswer({...q,mode:'rare'},'מצוף',0,false,false).rank,5)
 assert.equal(built.evaluateAnswer({...q,mode:'rare'},'מגבות',0,false,false).rank,0)
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('Rarity survey: panel size, panel mapping, merged spellings, reviewed tail, removed misfits, unbalanced bands by share for all',bank.activeQuestions.length,'questions and build integration passed')
