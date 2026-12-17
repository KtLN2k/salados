import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {draftRace} from './race-editor.mjs'
import rotation from '../tools/rotation.cjs'

const game=readFileSync('web/game.js','utf8')
const dictionary=game.split('actions.dictionary=')[1]
assert(dictionary.includes('activeQuestions.filter')&&!dictionary.includes('בשאלות זמן'))
const src=readFileSync('web/bank.js','utf8')
const {activeQuestions:all,historyQuestions,index,normalize,resolve,choosePrompt,familyOf,evaluateAnswer}=runInNewContext(
 src+';({activeQuestions,historyQuestions,index:questionIndex,normalize,resolve,choosePrompt,familyOf,evaluateAnswer})')
assert(all.length>=500&&all.filter(t=>t.opener).length>=100)
assert(new Set(all.map(t=>t.domain)).size>=20)
assert.equal(new Set(all.map(t=>normalize(t.main))).size,all.length)
for(const t of all){
 assert(t.approved&&t.edited&&t.type==='R'&&!t.lex&&!t.reference&&!t.prefix&&!t.rule)
 assert(t.prompt===t.main&&rotation.validTitle(t.main),t.id)
 assert(t.rows.length===6&&t.rows.every(row=>row.length>=2)&&t.entries.length>=20,t.id)
}
const archived=historyQuestions.filter(q=>!q.approved)
assert(archived.length>0)
assert.equal(choosePrompt(archived,[],true),undefined)
assert(!all.some(q=>/איזה מאכל כתום מכינים|לצאת בשקט|רגע לפני שמשלמים|חפץ מכדור הארץ/.test(q.prompt)))
const grade=(id,w)=>resolve(index.get(id),w,false)?.i
for(const [id,label,obvious,unexpected,rare,bad] of [
 ['q-ancient','כלי נשק עתיק (לא חם)','חרב','גלדיוס','פלקטה','אקדח'],
 ['class','מקצוע בבית ספר','מתמטיקה','רובוטיקה','ביוטכנולוגיה','קלמר'],
 ['q-orange','משהו בצבע כתום','גזר','גלגל הצלה','קופסה שחורה של מטוס','מלפפון']
]){
 const q=index.get(id)
 assert(all.includes(q)&&q.opener)
 assert.equal(q.prompt,label)
 assert.equal(grade(id,obvious),0)
 assert.equal(grade(id,rare),5)
 assert(grade(id,unexpected)>0&&grade(id,unexpected)<5)
 assert.equal(grade(id,bad),undefined)
 assert(evaluateAnswer(q,obvious,25000,false,false).score<evaluateAnswer(q,unexpected,1,false,false).score)
}
assert.equal(grade('q-ancient','רובה'),undefined)
assert.equal(grade('class','ספרה'),undefined)
for(const [id,a,b] of [['class','אמנות','אומנות'],['class','מתמטיקה','חשבון'],['class','חינוך גופני','ספורט'],['q-ancient','חצים וקשת','חץ וקשת'],['q-ancient','חרב','חרבות'],['q-orange','דלעת','דלעות'],['q-orange','קונוס','קונוס תנועה'],['q-orange','תפוז','תפוזים']]){
 const q=index.get(id)
 assert(resolve(q,a,false),a)
 assert.equal(resolve(q,a,false),resolve(q,b,false),b)
}
// A fresh duel has enough unrelated categories for seven different subjects.
for(let n=0;n<200;n++){
 const deck=[]
 while(deck.length<7){
  const t=choosePrompt(all,deck.map(x=>x.id),!deck.length)
  if(!deck.length)assert(t.opener)
  assert(!deck.some(q=>q.domain===t.domain||familyOf(q)===familyOf(t)||q.near?.includes(t.id)))
  deck.push(t)
 }
}
const title='משהו שאפשר לקשור'
const sample={title,domain:'things',family:'ties',
 common:['שרוכים','חבל','נעליים','עניבה','סרט'],uncommon:['שיער','בלון','צעיף','שקית','חוט'],
 rare:['חגורה','סירה','מתנה','כלב'],epic:['ערסל','סינר','צמיד','אוהל'],
 legendary:['מטפחת','גבעול','שרשרת'],ultimate:['רשת דיג','קצה של ערימת חציר']}
const yes={clear:true,allFit:true,original:true,varied:true,gradesFair:true}
const fake=(data,review=yes)=>async(_,input)=>input.candidate?review:data
const test=call=>draftRace(['חפצים'],call)
const [d]=await test(fake(sample))
assert(d.requiresReview&&rotation.parseQuick(d.line,normalize).main===title)
assert.equal((await draftRace(['חפצים','בית'],fake(sample))).length,1)
for(const changed of [{title:'משהו בצבע כתום'},{title:'איזה פריט אתם קונים רגע לפני שמשלמים'},{common:['חבל','חבל']},{epic:[]},{rare:['x|y','חפץ']}]){
 assert.deepEqual(await test(fake({...sample,...changed})),[])
}
assert.deepEqual(await test(fake(sample,{...yes,gradesFair:false})),[])
console.log('Approved categories, distinct subjects, difficulty anchors, old exclusions and offline AI draft review passed')
