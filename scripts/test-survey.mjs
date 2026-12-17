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
const {applySurvey,parseSurvey,bandFor}=require('../tools/survey.cjs')
const ctx=()=>({localStorage:{getItem(){return null},setItem(){}}})
const bank=runInNewContext(readFileSync('web/bank.js','utf8')+';({activeQuestions,resolve,normalize,questionIndex})',ctx())
const {normalize}=bank
assert.deepEqual([25,20,19.99,8,3,1,.3,.29,0].map(bandFor),[0,0,1,1,2,3,4,5,5])

// Every approved question would accept a survey of its own listed answers.
for(const t of bank.activeQuestions){
 const words=t.rows.flat(),n=words.length
 const lines=words.map((w,i)=>`${t.id}|${w.replaceAll(' ','_')}|${(40*(n-i)/n).toFixed(2)}`)
 const rows=check(bank,t,lines,normalize)
 assert(rows.every(r=>r.length>=2),t.id)
 assert.equal(rows.flat().length,n,t.id)
}
assert.throws(()=>parseSurvey('q-sea|מגבת|high',normalize),/evidence/)
assert.throws(()=>check(bank,bank.questionIndex.get('q-sea'),['q-sea|מגבת|30'],normalize),/Incomplete/)
const ten=bank.questionIndex.get('q-sea').rows.flat().slice(0,10).map((w,i)=>`q-sea|${w.replaceAll(' ','_')}|${30-i}`)
assert.throws(()=>check(bank,bank.questionIndex.get('q-sea'),[...ten,'q-sea|לא_קיים_בכלל|x'],normalize),/unknown/)
assert.throws(()=>check(bank,bank.questionIndex.get('q-sea'),[...ten,'q-sea|מגבות|4'],normalize),/Repeated/)

// A simulated panel on a real question. 150 players in six panels.
const t=bank.questionIndex.get('q-sea'),calls=[]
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
const parsed=parseSurvey(lines.join('\n'),normalize)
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
assert(rows.every(r=>r.length>=2))
// Nobody named it, so a listed answer can no longer be COMMON or UNCOMMON.
assert(rows.slice(2).flat().includes('כפכפים'))

// The written file replaces one question's block and keeps the rest.
const header='# header\n'
let file=writeSurvey(header+'other|x|1\n',t.id,lines)
file=writeSurvey(file,t.id,lines.slice(0,12))
assert.equal(file.split('\n').filter(l=>l.startsWith(t.id+'|')).length,12)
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
console.log('Rarity survey: panel mapping, merged spellings, reviewed tail, removed misfits, balanced bands for all',bank.activeQuestions.length,'questions and build integration passed')
