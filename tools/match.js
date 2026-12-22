// Server-only answer engine. It needs catalog rows, aliases and knownForms,
// so it ships in worker/bank.js and never in the browser bundle.
// ===== The rarity law =====
// One definition for every question and every answer, listed or not:
// a concept's band is the share of players in THIS question who give it.
// The build, the referee, live learning and the result screen all use it.
function rarityBand(share){
 const i=rarityFloors.findIndex(min=>share>=min)
 return i<0?5:i
}
// A simulated survey panel (tools/survey.cjs): a concept that players named
// takes the band of its share. One nobody named keeps its estimate i, but is
// never COMMON or UNCOMMON and never more common than 3 of the panel would be:
// with no hits, the true share is below 3/players at 95% confidence.
function rarityFromSurvey(i,hits,players){
 if(hits>0)return rarityBand(100*hits/players)
 return Math.max(i,2,rarityBand(300/players))
}
// Real play: the share of answers in this question that named the concept.
// It counts after 24 answered rounds and 100 answers, for concepts chosen at
// least twice, and is read at 95% confidence (Wilson interval), so a few
// lucky rounds move nothing. When even the lowest likely share belongs to a
// more common band, the concept moves there at once. When even the highest
// likely share belongs to a rarer band, it rises one band at most, and only
// with 300 answers, because players avoid obvious answers on purpose.
// Never-chosen answers do not rise: not choosing an answer is not evidence
// that it is rare.
const rarityGate={answers:100,rounds:24,rise:300,uses:2}
function rarityBounds(uses,total){
 const z=1.96,p=uses/total,d=1+z*z/total,c=p+z*z/(2*total)
 const m=z*Math.sqrt(p*(1-p)/total+z*z/(4*total*total))
 return [100*Math.max(0,c-m)/d,100*Math.min(1,c+m)/d]
}
function rarityFromPlay(i,uses,total){
 if(uses<rarityGate.uses)return i
 const [low,high]=rarityBounds(uses,total),common=rarityBand(low)
 if(common<i)return common
 if(rarityBand(high)>i&&total>=rarityGate.rise)return i+1
 return i
}
// A listed answer plus a description reaches at most qualifierReach bands above
// it, unless reviewed survey evidence says otherwise. A description is a
// colour, size, age, material, taste or temperature word, a relation word, or
// a purpose (ל + a known word): בצל לבן, נרתיק למצפן, מברשת ישנה. A name of a
// kind is not a description and keeps its own band: כריש גובלין, קמח שקדים.
const descriptors=new Set(('לבן לבנה שחור שחורה אדום אדומה ירוק ירוקה כחול כחולה צהוב צהובה כתום כתומה סגול סגולה ורוד ורודה '+
 'חום חומה אפור אפורה זהוב זהובה כסוף כסופה צבעוני צבעונית שקוף שקופה בהיר בהירה כהה '+
 'קטן קטנה גדול גדולה ענק ענקי ענקית מיני ננסי ננסית ארוך ארוכה קצר קצרה עבה דק דקה גבוה גבוהה נמוך נמוכה '+
 'ישן ישנה חדש חדשה משומש משומשת קרוע קרועה שבור שבורה טרי טריה '+
 'עץ פלסטיק מתכת עור בד זכוכית נייר גומי כותנה צמר ברזל '+
 'חם חמה קר קרה מתוק מתוקה חריף חריפה מלוח מלוחה חמוץ חמוצה '+
 'רגיל רגילה ביתי ביתית מקצועי מקצועית פשוט פשוטה מיוחד מיוחדת יפה '+
 'תרמי תרמית חשמלי חשמלית אלחוטי אלחוטית ידני ידנית נייד ניידת מתקפל מתקפלת רך רכה קשה כבד כבדה קל קלה '+
 'עגול עגולה מרובע מרובעת רטוב רטובה יבש יבשה נקי נקייה מלוכלך מלוכלכת ריק ריקה מלא מלאה יקר יקרה זול זולה '+
 'עמיד עמידה אטום אטומה מבריק מבריקה קפוא קפואה עתיק עתיקה מודרני מודרנית קלאסי קלאסית '+
 'אורגני אורגנית טבעוני טבעונית צמחוני צמחונית דיאט זעיר זעירה '+
 'של עם בלי ללא בשביל עבור מסוג').split(' ').map(w=>normalize(w)))
function describes(extra,known){
 return extra.some(w=>{
  const k=normalize(w),base=k.replace(/(?:ימ|ות)$/,'')
  if(descriptors.has(k)||descriptors.has(base)||descriptors.has(base+'ה'))return true
  return /^ל[א-ת]{3,}$/.test(w)&&known(normalize(w.slice(1)))
 })
}
// The question's own category word adds no information (הר מירון for מירון).
const categoryStop=new Set(['של','או','את','עם','משהו','דבר','סוג','שם','לא','חוץ','מה','מי','איפה','בלי','על','אל','גם','רק','יש','אין','שאפשר','שעושים','שיש'])
function stemOf(key){
 return key.length>=4?key.replace(/(?:ימ|ות|יות|ה|ת|י)$/,''):key
}
function categoryWords(t){
 return plain(t.sourceMain||t.main||'').split(' ').filter(w=>w.length>=2&&!categoryStop.has(w))
}
function sameWord(a,b){
 const x=normalize(a),y=normalize(b)
 return x===y||x.length>=3&&y.length>=3&&stemOf(x)===stemOf(y)
}
// Keep all known forms available for cross-topic typo rejection from the
// first answer. Expand the lookup maps only for topics actually played.
// Enumerable getters preserve the room's per-round {...topic,adjust} copy.
const lexicon=new Set(knownForms.split(' '))
// Hebrew spelling help for every question. Built from forms that an answer
// lists together, so a known word only joins its own concept. See build.cjs.
const looseKey=s=>plain(s).replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)])
const skeletonOf=k=>k[0]+k.slice(1).replace(/[וי]/g,'').replace(/א$/,'ה')
const skeletons=new WeakMap()
// Names of people and places do not inflect: אלון is not אלונים and גשר is not הגושרים.
const properIds=new Set(['states','cities','basket','seaBorder','aleph','q9998f4ef7429','qe72e00318a7f','q3c2e2a8e0343','qe6657ccf9b76','qcf4105fa98fd'])
function properNames(t){
 return properIds.has(t.id)||['names','map-il','israel'].includes(t.family)||['world','names'].includes(t.domain)||
  /^(?:שם של )?(?:עיר|מדינה|הר|נהר|נחל|אתר|יישוב|קיבוץ|מושב|אי|אגם) /.test(t.main||t.prompt||t.sourceMain||'')
}
// Full and defective spelling (מלא/חסר) of a word that no list knows yet:
// the shorter spelling only drops ו or י, and a final א may stand for ה.
// The letter order stays. A listed defective form (טגון) never licenses a
// new full one (טגיון): letters are added only to the answer's main word.
function dropsVowelLetters(long,short){
 long=long.replace(/א$/,'ה');short=short.replace(/א$/,'ה')
 if(long===short)return true
 // Permit one inferred spelling difference. Longer variants need explicit
 // evidence, otherwise arbitrary strings of vavs/yods match a real answer.
 if(long.length!==short.length+1||long[0]!==short[0])return false
 let j=0
 for(const c of long){
  if(j<short.length&&c===short[j])j++
  else if(c!=='ו'&&c!=='י')return false
 }
 return j===short.length
}
// A plural or spelling that another answer lists with its singular. A word
// can have two senses: מלונים are melons, and a hotel's plural is מלונות. So
// an answer that lists its own plural does not take a different one, and a
// singular never reaches a plural answer: ספרה (digit) is not ספרות (literature).
function listedPartner(topic,s){
 if(topic.prefix||topic.type!=='R'||properNames(topic))return null
 const p=plain(s),found=new Set()
 for(const text of new Set([p,p.replace(/^ה(?=[א-ת]{3})/,'')])){
  const plural=/(?:ים|ות)$/.test(text)
  for(const key of formEquivalents.get(looseKey(text))?.split(' ')||[]){
   const e=topic.map.get(key)
   if(!e||e.derived||!plural&&/(?:ימ|ות)$/.test(key))continue
   if(plural&&e.forms.some(f=>/(?:ים|ות)$/.test(plain(f))&&normalize(f)!==normalize(text)&&!/ /.test(plain(f))))continue
   found.add(e)
  }
 }
 return found.size===1?[...found][0]:null
}
function spellingVariant(topic,keys){
 let index=skeletons.get(topic.map)
 if(!index){
  index=new Map()
  for(const [k,e] of topic.map){
   if(e.derived||k.length<3||/[^א-ת]/.test(k))continue
   const s=skeletonOf(k)
   if(s.length<3)continue
   if(!index.has(s))index.set(s,[])
   index.get(s).push([k,e])
  }
  skeletons.set(topic.map,index)
 }
 for(const k of keys){
  if(k.length<3||lexicon.has(k)||/[^א-ת]/.test(k))continue
  const found=new Set((index.get(skeletonOf(k))||[])
   .filter(([form,e])=>dropsVowelLetters(form,k)||form===e.key&&dropsVowelLetters(k,form)).map(([,e])=>e))
  if(found.size===1)return [...found][0]
 }
 return null
}
function answerIndex(topic){
 if(topic.indexed)return topic.indexed
 const map=new Map(),entries=[]
 topic.rows.forEach((row,i)=>row.forEach(word=>{
  const key=normalize(word),forms=topic.spellings?[word,...(topic.spellings[word]||[])]:[word,...(aliases[word]||'').split(',').filter(Boolean)]
  const entry={word,i,key,forms}
  entries.push(entry)
  for(const form of forms){
   const n=form===word?key:normalize(form)
   if(map.has(n)&&map.get(n)!==entry)throw Error('Ambiguous: '+topic.id+' '+form)
   map.set(n,entry)
  }
 }))
 const indexed={map,entries}
 Object.defineProperty(topic,'indexed',{value:indexed})
 return indexed
}
const answerProperties={
 map:{enumerable:true,get(){return answerIndex(this).map}},
 entries:{enumerable:true,get(){return answerIndex(this).entries}}
}
for(const topic of catalog)Object.defineProperties(topic,answerProperties)
const starters={
 market:/^(?:(?:אני |אנחנו )?(?:קניתי בשוק|קניתי|קנינו|נקנה|אקנה|קונים|לקנות|אפשר לקנות|מוכרים בשוק|מוכרים|יש בשוק) )?(?:את )?(?:(?:חצי |שני )?(?:קילו|קילוגרם|קילוגרמים|שקית|סלסלה|ארגז|חבילה|צרור|בקבוק) (?:של )?)?/,
 beach:/^(?:אני |אנחנו )?(?:לוקח|לוקחת|לוקחים|אקח|לקחתי|לקחנו|לקחת|מביא|מביאה|מביאים|הבאתי|הבאנו|אביא|אורז|ארזתי|שמים בתיק) (?:איתי |איתנו )?(?:לים |לחוף |לקמפינג |לטיול )?(?:את )?/
}
starters.seaBag=starters.camp=starters.skin=starters.dive=starters.beach
starters.marketfruit=starters.produce=starters.market
starters.coffee=/^(?:(?:אני )?(?:שותה|אשתה|מזמין|מזמינה|הזמנתי|אפשר לקבל|תביא לי|תביאי לי) )?(?:כוס של |כוס )?/
starters.cafeTable=/^(?:המלצר |המלצרית )?(?:מביא|מביאה|מגיש|מגישה|הביא|הביאה) (?:לנו |לי )?(?:את )?/
starters.storePhone=/^(?:אני )?(?:מוחק|מוחקת|מחקתי|למחוק|מוחקים|מסיר|מסירה|מסירים) (?:את |לי )?/
starters.meals=/^(?:אני )?(?:אוכל|אוכלת|אכלתי|הכנתי|בישלתי|מנה של|צלחת של) /
function formsFor(s,topic){
 const grammar=topic.sourceMain||topic.main
 const p=plain(s),variants=new Set([p])
 // Strip an action only in questions about putting in a specific topping.
 if(topic.mix||topic.family==='fillings'){
  variants.add(p.replace(/^(?:(?:אני|אנחנו) )?(?:מוסיפים|מוסיפה|מוסיף|מוסיפות|הוספתי|להוסיף|שמים|שמה|שם|שמתי|לשים|מפזרים|מפזרת|מפזר|לפזר|שמנו) (?:קצת |מעט |את )?/,''))
 }
 if(starters[topic.id])variants.add(p.replace(starters[topic.id],''))
 // A short sentence must still describe one complete answer to the prompt.
 // Neither dropping arbitrary first words nor matching just a substring is safe.
 if(!topic.prefix&&topic.type==='R'&&grammar){
  if(/^(?:מה |משהו ש)(?:רואים|יש |מוצאים|אפשר (?:למצוא|לראות)|נמצא|שומעים)/.test(grammar))
   variants.add(p.replace(/^(?:(?:אני|אנחנו) )?(?:יש|מצאתי|מצאו|ראיתי|רואה|ראינו|רואים|אפשר למצוא|אפשר לראות|שמעתי|שומעים|שומע|שומעת) (?:שם |פה )?(?:את )?/,''))
  if(/(?:אורזים|מכניסים|מביאים|שמים|לוקחים|מניחים|קונים|מוסיפים|להביא|לקחת)/.test(grammar))
   variants.add(p.replace(/^(?:(?:אני|אנחנו|אפשר|כדאי|צריך) )?(?:לוקחים|לוקחת|לוקח|לקחתי|לקחת|אקח|מביאים|מביא|מביאה|הבאתי|להביא|אורזים|אורזת|ארזתי|מכניסים|מכניסה|מכניס|להכניס|לשים|שמים|שם|שמה|שמתי|מניחים|מניח|מניחה|קניתי|קונים|לקנות|מוסיפים|להוסיף|הוספתי) (?:איתי |איתנו )?(?:את )?/,''))
  if(/(?:מה עושים|שעושים|פעולה ש|מה אפשר לעשות|מה מנסים להספיק)/.test(grammar))
   variants.add(p.replace(/^(?:אני|אנחנו|אפשר|אוהב|אוהבת|כדאי|אני אוהב|אני אוהבת) /,''))
  // Only allow the preposition requested by this question. The rest of
  // the phrase still has to match a complete answer in this topic.
  if(/^(?:לאן |ליד מי |למי )/.test(grammar)||topic.family==='finish-line'&&grammar.endsWith(' ל…״'))
   variants.add(p.replace(/^ל(?=[א-ת]{2})/,''))
  if(topic.family==='finish-line'){
   const before=plain(grammar.split('…')[0])
   if(before&&p.startsWith(before+' '))variants.add(p.slice(before.length+1))
   if(before.endsWith(' ב'))variants.add(p.replace(/^ב(?=[א-ת]{2})/,''))
  }
  // Only remove filler words if the remaining complete phrase is listed.
  if(topic.id.startsWith('s')&&/^s[0-9a-f]{12}$/.test(topic.id)){
   const v=p.replace(/^(?:(?:אני|אנחנו|צריך|אפשר|כדאי|רוצה|עדיף) )?(?:(?:את|קצת|עוד) )?/,'')
   variants.add(v)
   variants.add(v.replace(/^(\S+) את /,'$1 '))
  }
  if(/^(?:איפה |באיזה |באיזו |במה |מקום ש|מקום ל)/.test(grammar))
   variants.add(p.replace(/^ב(?=[א-ת]{2})/,''))
  if(/^(?:על מה |איפה מניחים |איפה אפשר לראות |באיזה מקום )/.test(grammar))
   variants.add(p.replace(/^על /,''))
  if(/^למי /.test(grammar))
   variants.add(p.replace(/^ל(?=[א-ת]{2})/,''))
  if(/^(?:למי |מי מתקשר )/.test(grammar))
   variants.add((grammar.startsWith('למי ')?p.replace(/^ל(?=[א-ת]{2})/,''):p).replace(/ (?:שלי|שלנו)$/,''))
  if(/^(?:מה מבקשים |מה אורח מבקש |משהו שאורח מבקש )/.test(grammar))
   variants.add(p.replace(/^(?:(?:אפשר|תביאו|תביא|תביאי|תן|תני|רוצה|אני רוצה|מבקש|מבקשת|מבקשים) )?(?:(?:לי|לנו|לקבל) )?(?:בבקשה )?(?:את )?/,'').replace(/ בבקשה$/,''))
  if(/^(?:למה |סיבה |מה גורם |מה יכול לגרום )/.test(grammar))
   variants.add(p.replace(/^(?:יש|כי יש|כי|בגלל|בגלל ה|בגלל שיש|היה|הייתה) /,''))
 }
 if(['seaBag','skin','beach','camp','dive'].includes(topic.id)){
  const suffix=topic.id==='camp'?/ (?:לקמפינג|לטיול)$/:/ (?:לים|לחוף|לחוף הים)$/
  for(const v of variants)variants.add(v.replace(suffix,''))
 }
 if(['school','cafe','station','garage','kitchen','wedding','zoo'].includes(topic.id))
  variants.add(p.replace(/^(?:יש|מצאתי|ראיתי|אפשר למצוא|רואים) (?:שם )?(?:את )?/,''))
 const keys=new Set()
 for(const v of variants){
  if(!v)continue
  const stripped=v.replace(/(^| )ה(?=[א-ת]{2})/g,'$1')
  for(const text of new Set([v,stripped])){
   const k=normalize(text)
   keys.add(k)
   if(properNames(topic))continue
   // A singular may name a concept listed only in the plural here
   // (כפכף for כפכפים). Only this question's own map can accept it.
   // Single words only: compound order and combinations stay symmetric.
   if(!text.includes(' ')&&text.length>=3&&!/(ים|ות|ה|ת)$/.test(text)){
    for(const end of ['ים','ות'])if(ownPlural(topic,text,end))keys.add(normalize(text+end))
   }
   if(lexicon.has(k))continue
   // Inflect the head of the compound only. Never discard an unknown qualifier.
   const [head,...tail]=text.split(' '),suffix=tail.length?' '+tail.join(' '):''
   if(head.length>=4&&/(ים|ות)$/.test(head)){
    const stem=head.slice(0,-2)
    for(const ending of ['','ה','ת','י','ית'])keys.add(normalize(stem+ending+suffix))
   }
   if(head.length>3&&head.endsWith('י')&&tail.length)keys.add(normalize(head.slice(0,-1)+suffix))
   // An unknown singular ending in ה or ת may name a concept listed only in
   // the plural (מטקה for מטקות). Known words keep their own meaning (פירה).
   if(!tail.length&&head.length>=3&&/[הת]$/.test(head)&&!/(ות|ית)$/.test(head))keys.add(normalize(head.slice(0,-1)+'ות'))
   if(['trades','jobs','school','oldjob','weddingstaff','medicalstaff','coffeepeople','engineering','tech','auto','stationstaff','doctor','film'].includes(topic.id)){
    for(const end of ['ית','ת','ה'])if(head.endsWith(end)&&head.length-end.length>=3)keys.add(normalize(head.slice(0,-end.length)+suffix))
   }
   if(/^סנדוויץ |^סנדויץ |^כריך עם /.test(text))keys.add(normalize(text.replace(/^(סנדוויץ|סנדויץ|כריך) (עם )?/,'כריך ')))
  }
 }
 return [...keys].filter(Boolean)
}
// סירות is the plural of סירה, not of סיר, and ספר has its own plural ספרים.
// A known word reaches a plural only when neither that concept nor the
// dictionary gives the plural to another singular.
function ownPlural(topic,text,end){
 if(!lexicon.has(normalize(text)))return true
 if(end==='ות'&&lexicon.has(normalize(text+'ים')))return false
 const hit=topic.map?.get(normalize(text+end))
 return !['ה','ת'].some(e=>topic.map?.has(normalize(text+e))&&topic.map.get(normalize(text+e))===hit)&&!(end==='ות'&&lexicon.has(normalize(text+'ה')))
}
// Recognize the whole action phrase, with an optional object from that action's
// whitelist. No free text, generic suffix stripping or partial credit for lists.
function cookingPhrase(t,s){
 const text=plain(s).replace(/^(?:אני|אנחנו|צריך|אפשר|כדאי|יש|פעולת) /,'')
 const exact=t.map.get(normalize(text))
 if(exact)return exact
 const words=text.split(' ')
 for(let i=words.length-1;i>0;i--){
  const action=words.slice(0,i).join(' ')
  const method=t.map.get(normalize(action))||
   (action.endsWith('ת')&&t.map.get(normalize(action.slice(0,-1)+'ה')))
  const allowed=method&&t.objects[method.word]
  if(!allowed)continue
  const part=words.slice(i).join(' ').replace(/^(?:את|של) /,'')
  if(allowed.includes(normalize(part))||allowed.includes(normalize(part.replace(/^ה(?=[א-ת]{2})/,''))))return method
 }
 return null
}
// Suggestions are separate from scoring. The room still verifies the complete
// word with typos disabled, and the original clock never pauses.
function correctionFor(t,s){
 if(!s||s.length>50||t.lex||t.prefix||['states','aleph','seaBorder','cities','basket'].includes(t.id))return null
 const text=plain(s),key=normalize(text)
 if(key.length<4||lexicon.has(key)||/[0-9,+/;|]/.test(s)||/(^| )(?:לא|בלי|אין|או|עם|וגם)( |$)/.test(text))return null
 if(formsFor(s,t).some(k=>lexicon.has(k)))return null
 // English keyboard left on while typing Hebrew. Only a complete listed
 // spelling is safe to offer. Never run typo matching on this conversion.
 const keyboard='שנבגקכעיןחלךצמםפ/רדאוה׳סטז'
 const translit=/^[a-z ]{4,}$/i.test(s)?normalize(s.toLowerCase().replace(/[a-z]/g,c=>keyboard[c.charCodeAt(0)-97])):''
 let candidate=null
 for(const [term,v] of t.map){
  if(v.derived||term.length<4)continue
  if(term!==translit){
   if(Math.abs(term.length-key.length)>1||!oneEdit(key,term))continue
   // Short keys need the same first letter or an adjacent transposition.
   if(Math.min(term.length,key.length)===4&&key[0]!==term[0]&&
    !(key[0]===term[1]&&key[1]===term[0]&&key.slice(2)===term.slice(2)))continue
  }
  if(candidate&&candidate.key!==v.key)return null
  candidate=v
 }
 return candidate&&resolve(t,candidate.word,false)?.key===candidate.key?candidate:null
}
// A short answer can be a perfectly good concept in its own right.
// Clarify only a specific, related expansion. Inflections are not corrections.
function expandedMeaning(t,word,entry){
 if(!entry||t.prefix||t.lex||t.type!=='R')return
 const input=plain(word),terms=plain(entry.word).split(' ')
 if(input.includes(' ')||input.length<3||terms.length<2)return
 if(!terms.includes(input)&&!terms.includes(input.replace(/^ה/,'')))return
 return entry.word
}
function relatedSuggestion(t,word,entry,guess){
 if(!entry||entry.derived||!entry.word||normalize(entry.word)===normalize(word))return
 const original=plain(word).split(' ')
 if(guess?.key===entry.key||plain(entry.word).split(' ').some(k=>k.length>=3&&original.includes(k)))return entry.word
}
function clarificationFor(t,word,entry){
 if(!entry)return
 if(t.id==='s363add6b491c'&&/^(?:ב?ה?דלעת|pumpkin)$/.test(plain(word)))return 'כרכרת דלעת'
 return expandedMeaning(t,word,entry)
}
function retryText(t,s,guess=correctionFor(t,s)){
 if(guess)return 'התכוונת ל״'+guess.word+'״? נסו שוב'
 if(t.id==='cooking'&&resolve(questionIndex.get('kitchenware'),s,false))return 'נסו לציין גם את סוג הכלי או המכשיר'
 if(t.id==='cooking'&&resolve(questionIndex.get('chef'),s,false))return 'זו פעולה. נסו כלי או מקור חום'
 if((t.objects||t.id==='fryFood')&&resolve(questionIndex.get('kitchenware'),s,false))
  return t.id==='fryFood'?'זה כלי. נסו שם של מאכל':'זה כלי. נסו מה עושים איתו'
 if(t.id==='cookHeat'&&resolve(questionIndex.get('chef'),s,false))return 'חפשו פעולה שדורשת חום'
 if(['bakeTools','fryFood','pancakeDough','qbbceb40c36c8','q3a2af2ee5cda'].includes(t.id)&&resolve(questionIndex.get('chef'),s,false))
  return t.id==='bakeTools'?'זו פעולה. נסו כלי אפייה':t.id==='pancakeDough'?'זו פעולה. מה נכנס לבלילה?':'זו פעולה. נסו שם של מאכל'
 return 'אין התאמה לשאלה · נסו מילה אחרת'
}
function resolve(topic,s,typos=true){
 if(!satisfiesLetters(topic,s))return null
 // Normalization usually folds doubled yods. A shake (שייק) is not a cheque (שיק).
 if(topic.id==='qbf42cf9c8fd2'&&/שיי+ק/.test(plain(s)))return null
 if(topic.lex){const entry=topic.map.get(normalize(s));return entry?.forms.some(f=>plain(s)===plain(f))?entry:null}
 if(!topic.prefix){
  const direct=topic.map.get(normalize(s))
  if(direct)return direct
  s=s.replace(/^\s*(?:התשובה שלי היא|התשובה שלי|אני בוחר ב|אני בוחרת ב|אני בוחר|אני בוחרת|אני אומר|אני אומרת|אני הולך על|אני הולכת על|התשובה היא|למשל|לדוגמה|לדוגמא)\s+/,'')
 }
 if(topic.type==='R'&&!topic.prefix){
  const subject=topic.sourceMain||topic.main||''
  if(subject==='שם של נחל בישראל')s=plain(s).replace(/^נחל /,'')
  if(subject==='שם של הר בישראל')s=plain(s).replace(/^הר /,'')
  if(subject==='שם של אגם בעולם')s=plain(s).replace(/^(?:ימת|אגם) /,'')
 }
 if(topic.id==='q36cb54ceb5fb')s=plain(s).replace(/^(גבינה|גבינת) /,'')
 if(topic.id==='q3ce6755fbd0a')s=plain(s).replace(/^(?:נהר|נחל) /,'').replace(/^ה(?=[א-ת]{3})/,'')
 if(topic.id==='q8d49c3b15fa0'&&!topic.map.has(normalize(s)))s=plain(s).replace(/^הר /,'')
 if(topic.id==='qea829663165e'){
  const v=plain(s)
  for(const p of [v,'ים '+v,'הים '+v,'הים ה'+v,'האוקיינוס '+v,'האוקיינוס ה'+v])if(topic.map.has(normalize(p)))return topic.map.get(normalize(p))
 }

 if(topic.prefix){
  const p=plain(s),tail=topic.prefix.startsWith('-'),part=tail?topic.prefix.slice(1):topic.prefix
  if(tail&&p.endsWith(' '+part))s=p.slice(0,-part.length-1)
  if(!tail&&p.startsWith(part+' '))s=p.slice(part.length+1)
 }
 if(topic.id==='coffee'){
  let base=plain(s).replace(starters.coffee,'').replace(/ בבקשה$/,'')
  // Peel only complete ordering modifiers. Keep the most specific drink.
  for(let i=0;i<5;i++){
   const drink=topic.map.get(normalize(base))
   if(drink)return drink
   const shorter=base.replace(/ (?:קטן|קטנה|בינוני|בינונית|גדול|גדולה|חזק|חלש|טייק אווי|לקחת|סחוט טרי|סחוט|סחוטה|(?:עם|בלי|ללא) (?:סוכר|קצף|קרח|חלב)|(?:על |עם )?(?:בסיס )?(?:חלב )?(?:שיבולת שועל|סויה|שקדים|אורז|חלב))$/,'')
   if(!shorter||shorter===base)break
   base=shorter
  }
  s=base
 }
 if(topic.id==='q21c41d5aed02')s=plain(s).replace(/^בבקשה /,'').replace(/ בבקשה$/,'')
 if(composable.has(topic.id)||topic.id==='meals'||topic.id==='coffee')s=s.replace(/([א-ת])\s*\+\s*(?=[א-ת])/g,'$1 עם ')
 const direct=topic.map.get(normalize(s))
 if(direct)return direct
 if(topic.objects){
  const method=cookingPhrase(topic,s)
  if(method)return method
 }
 const keys=formsFor(s,topic)
 for(const k of keys)if(topic.map.has(k))return topic.map.get(k)
 const partner=listedPartner(topic,s)
 if(partner)return partner
 const inferred=infer(topic,s)
 if(inferred)return inferred
 const category=categoryForm(topic,s)
 if(category)return category
 if(composable.has(topic.id)&&/ ו[א-ת]{2}| עם /.test(plain(s)))return null
 if(!topic.prefix&&topic.type==='R'&&!properNames(topic)){
  const plainKey=normalize(s),bare=normalize(plain(s).replace(/^ה(?=[א-ת]{3})/,''))
  const variant=spellingVariant(topic,[plainKey,bare])
  if(variant)return variant
 }
 if(topic.prefix||['states','aleph','seaBorder','cities','basket'].includes(topic.id)||!typos||keys.some(k=>lexicon.has(k)))return null
 const n=keys[0]
 if(!n||n.length<5||/\d|^(לא |בלי |אין )/.test(plain(s)))return null
 let match=null
 for(const [term,v] of topic.map){
  if(v.derived)continue
  if(term.length<5||term[0]!==n[0])continue
  if(oneEdit(n,term)){
   if(match&&match!==v)return null
   match=v
  }
 }
 return match
}
// Rarity law, identity: the question's category word adds no information.
// הר מירון in a question about mountains is מירון, and צהובה in a question
// about cheese reaches a listed גבינה צהובה. Only this question's map decides.
function categoryForm(t,s){
 if(t.type!=='R'||t.prefix||t.lex)return null
 const words=plain(s).split(' ').filter(Boolean),title=categoryWords(t)
 if(!words.length||words.join(' ').length<2)return null
 if(words.length>=2&&title.some(w=>sameWord(w,words[0]))){
  const hit=t.map.get(normalize(words.slice(1).join(' ')))
  if(hit&&!hit.derived)return hit
 }
 for(const w of title)for(const head of new Set([w,w.replace(/ה$/,'ת'),w.replace(/ים$|ות$/,'י')])){
  const hit=t.map.get(normalize(head+' '+words.join(' ')))
  if(hit&&!hit.derived)return hit
 }
 return null
}
const leaders={
 ice:/^(?:גלידת|גלידה בטעם|גלידה|טעם) /,
 soup:/^מרק /,salads:/^סלט /,cakes:/^עוגת /,pizza:/^(?:פיצה עם|פיצה|תוספת) /,
 shake:/^(?:שייק פירות עם|שייק עם|שייק פירות|שייק) /,juice:/^מיץ /,jams:/^(?:ריבת|קונפיטורת) /,pita:/^(?:פיתה עם|פיתה|בפיתה) /,
 engineering:/^(?:הנדסת|הנדסה|מהנדס|מהנדסת) /,doctor:/^(?:רופא|רופאת|רופאה|רפואת) /,class:/^(?:שיעור ב|שיעור|לימודי) /
}
const composable=new Set(['pizza','shake','ice','saladveg','soup','salads','cakes','jams','pita','juice'])
for(const t of catalog)if(t.mix)composable.add(t.id)
const prefixFor={salads:'סלט ',cakes:'עוגת ',soup:'מרק '}
function fragment(t,s){
 const value=plain(s).replace(leaders[t.id]||/(?!)/,'')
 const prefix=prefixFor[t.id]||''
 for(const option of [value,prefix+value])for(const k of formsFor(option,t)){
  const entry=t.map.get(k)
  if(entry&&!entry.derived)return entry
 }
 return null
}
// One-way inclusions. A brass instrument is also a musical instrument.
// A general instrument need not be brass. Never infer historical dates here.
const subsets={animals:['sea','fish','reptile','birds','cats','bugs','monkeys','desert','farm'],produce:['marketfruit','roots'],kitchenware:['kitchenhand','kitchenpower'],sports:['ball','water','winter','run'],music:['winds','strings','drums','oldmusic'],sea:['oceanfish'],fish:['oceanfish']}
// Proof by context: derive a dish or drink only if the entire filling or
// flavour resolves within the exact child question. No recursive free text.
const contextRoutes=[
 ['coffee','מיץ','juice'],['coffee','שייק','shake'],
 ['meals','בורקס','q5d7a3c309068'],['meals','בורקס','qb71fea71589c'],['meals','רביולי','q1222380e7378'],
 ['meals','פיצה','pizza'],['meals','טוסט','mix98fd2e85256a'],
 ['meals','כריך','mix396bd69531d1'],['meals','טורטייה','mix3548d3858b51'],
 ['meals','חביתה','q4a7f98d6c931'],['meals','גלידת','ice'],
 ['meals','סושי','q0f805903b8a4'],['meals','מרק','soup'],
 ['meals','פסטה','pasta'],['meals','עוגת','cakes'],['meals','סלט','salads'],
 ['meals','המבורגר','mix1fbe40960b73'],['meals','פנקייק','q353b8f47c5a7'],
 ['meals','פיתה','pita'],['meals','שווארמה','qb6af6baf13d2']
].map(([root,label,id])=>{
 const child=questionIndex.get(id)
 if(!child)throw Error('Missing typed category '+id)
 return {root,label,child}
})
function scopedDish(t,s){
 // Keep a bread-and-filling phrase tied to a single recognized filling.
 const p=plain(s).replace(/^(?:סנדו+י[ץצ]|סנדביץ|סנדביצ) /,'כריך ')
  .replace(/^(?:פרוסה|פרוסת לחם|לחם|לחמניי?ה|בגט|חלה) עם /,'כריך עם ').replace(/^גלידה (?:בטעם )?/,'גלידת ').replace(/^טורטיה /,'טורטייה ')
 for(const {root,label,child} of contextRoutes){
  if((root!==t.id&&child.id!==t.id)||!p.startsWith(label+' '))continue
  const value=p.slice(label.length+1).replace(/^(?:עם|במילוי|בתוספת|בטעם) (?:של )?/,'')
  if(value.startsWith(label+' '))continue
  const v=fragment(child,value)||combine(child,value)
  if(!v)continue
  if(child.id===t.id)return v
  const word=v.word.startsWith(label+' ')?v.word:label+' '+v.word,key=normalize(word)
  const canonical=t.map.get(key)
  if(canonical)return canonical
  return {key,word,i:Math.min(4,v.i+(v.derived?0:1)),derived:true,source:child.id,forms:[word]}
 }
 return null
}
function infer(t,s){
 const dish=scopedDish(t,s)
 if(dish)return dish
 if(subsets[t.id]?.length){
  for(const id of subsets[t.id]){
   const child=questionIndex.get(id)
   const entry=child.map.get(normalize(s))
   if(!entry||entry.derived)continue
   return {...entry,i:Math.min(4,entry.i+1),derived:true,source:id}
  }
 }

 // Validate all parts of a new compound. Neither a novel spelling nor
 // a rare modifier alone can create a high tier.
 if(!leaders[t.id]&&!composable.has(t.id))return null
 let p=plain(s)
 if(leaders[t.id])p=p.replace(leaders[t.id],'')
 const simple=fragment(t,p)
 if(simple)return simple
 return combine(t,p)
}
function combine(t,p){
 if(!composable.has(t.id))return null
 // A second ingredient can itself start with vav (e.g. וניל). Test each
 // possible boundary and accept only a fully validated split.
 let found
 for(const m of p.matchAll(/ ו(?=[א-ת]{2})| עם | בתוספת | פלוס /g)){
  const left=p.slice(0,m.index),right=p.slice(m.index+m[0].length)
  if(left.length<2||right.length<2)continue
  const a=fragment(t,left),b=fragment(t,right)
  if(!a||!b)continue
  if(found&&!(found.includes(a)&&found.includes(b)))return null
  found=[a,b]
 }
 if(!found)return null
 if(found[0]===found[1])return found[0]
 found.sort((a,b)=>a.key<b.key?-1:1)
 const i=Math.min(...found.map(x=>x.i))
 const prefix=prefixFor[t.id]
 const word=found.map((v,j)=>j&&prefix&&v.word.startsWith(prefix)?v.word.slice(prefix.length):v.word).join(' ו')
 const existing=t.map.get(normalize(word))
 if(existing)return existing
 const reverse=t.map.get(normalize(found[1].word+' ו'+found[0].word))
 if(reverse)return reverse
 return {word,i,key:found.map(v=>v.key).join('+'),derived:true,forms:[word]}
}
// Save only combinations whose two canonical components validate on every launch.
const discovered=[]
function learnRevealed(t,result){
 if(!t||!result?.derived||!result.score||typeof result.word!=='string')return
 const entry=resolve(t,result.word,false)
 if(entry?.derived&&entry.key===result.key)remember(t,entry)
}
function remember(t,entry,saveNow=true){
 const root=questionIndex.get(t.id)
 if(!entry?.derived||root.map.has(normalize(entry.word))||discovered.length>=350)return
 if(infer(root,entry.word)?.key!==entry.key)return
 root.map.set(normalize(entry.word),entry)
 root.entries.push(entry)
 discovered.push([t.id,entry.word])
 if(saveNow)save('combinations-v1',discovered)
}
const oldDiscoveries=load('combinations-v1',[])
if(Array.isArray(oldDiscoveries))for(const row of oldDiscoveries.slice(0,350)){
 if(!Array.isArray(row))continue
 const [id,w]=row,t=questionIndex.get(id)
 if(t&&typeof w==='string'&&w.length<=60)remember(t,infer(t,w),false)
}
// The same mix applies to a local game and to an online room. Choose only
// among unseen prompts. Keep large subjects moving throughout a full cycle.
function choosePrompt(pool,recentIds,opening){
 const recent=recentIds.slice(-8).map(id=>questionIndex.get(id)).filter(Boolean)
 const families=new Set(recent.map(familyOf))
 const related=new Set(recent.flatMap(t=>t.near||[]))
 const last=recent.at(-1)
 // Pick uniformly from eligible prompts instead of always favoring the
 // largest domains. Relax constraints only as the unseen pool runs out.
 const lastDomains=new Set(recent.slice(-4).map(t=>t.domain))
 const sessionDomains=new Set(recent.map(t=>t.domain))
 let candidates=[],best=Infinity
 for(const t of pool){
  if(!playable(t))continue
  const cost=(recent.includes(t)?128:0)+(opening&&t.broad?64:0)
   +(last?.domain===t.domain?32:0)+(lastDomains.has(t.domain)?16:0)
   +(families.has(familyOf(t))||related.has(t.id)?8:0)
   +(sessionDomains.has(t.domain)?4:0)+(opening&&!t.opener?2:0)
  if(cost>best)continue
  if(cost<best){best=cost;candidates=[]}
  candidates.push(t)
 }
 return candidates[rand(candidates.length)]
}
function makeDeck(n){
 const ids=new Set(activeQuestions.map(t=>t.id))
 const saved=load('question-cycle-v2',[])
 const seen=new Set(Array.isArray(saved)?saved.filter(k=>ids.has(k)):[])
 const prev=load('previous-deck',[])
 const previous=Array.isArray(prev)?prev.filter(k=>ids.has(k)):[]
 const deck=[]
 while(deck.length<n){
  if(seen.size>=ids.size)seen.clear()
  const pool=activeQuestions.filter(t=>!seen.has(t.id)&&!deck.includes(t))
  const fresh=pool.filter(t=>!previous.includes(t.id))
  const next=choosePrompt(fresh.length?fresh:pool,[...previous,...deck.map(t=>t.id)],deck.length===0)
  seen.add(next.id);deck.push(next)
 }
 save('question-cycle-v2',[...seen])
 save('previous-deck',deck.map(t=>t.id))
 return deck.map(t=>({...t,mode:'rare'}))
}
function effectiveRank(t,entry){
 if(t.mode==='old')return 5-entry.i
 if(t.type!=='R'||!t.adjust||!Object.hasOwn(t.adjust,entry.key))return entry.i
 // The rarity law with real answers, computed once when the question opens:
 // a band shift from a known opening band, or a ceiling from the observed
 // share when the opening band is not stored (an inferred dish or phrase).
 const a=t.adjust[entry.key]
 if(a&&typeof a==='object')return Number.isInteger(a.ceiling)?Math.min(entry.i,Math.max(0,a.ceiling)):entry.i
 const shift=Math.trunc(Number(a))||0
 return Math.min(5,Math.max(0,entry.i+shift))
}
function exampleBands(t){
 const rows=Array.from({length:6},()=>[])
 for(const entry of t.entries)if(!entry.derived)rows[effectiveRank(t,entry)].push(entry.word)
 return rows
}
// Sent to the browser only after a reveal. The ladder follows the room's
// learned shifts, so its examples match the tiers that were just scored.
function ladderFor(t){
 return exampleBands(t).map(row=>({examples:row.slice(0,3),size:row.length}))
}
// A locked answer that is itself a listed answer of the band it scored in.
function listedAnswer(t,result){
 const entry=result?.key&&!result.derived&&!result.judged&&t.map.get(result.key)
 return !!entry&&!entry.derived&&entry.key===result.key&&effectiveRank(t,entry)===result.rank
}
// The full list for one revealed question, at the base tiers the dictionary shows.
function answerSheet(t){
 const forms={}
 for(const e of t.entries)if(!e.derived&&e.forms.length>1)forms[e.word]=e.forms.slice(1)
 return {id:t.id,prompt:t.main||t.prompt,type:t.type,rows:t.rows,forms}
}
function evaluateAnswer(t,s,left,learn=true,typos=true,durationMs=ROUND_MS){
 const match=resolve(t,s,typos)
 if(!match)return null
 const fresh=!!match.derived&&!questionIndex.get(t.id).map.has(normalize(match.word))
 if(learn)remember(t,match)
 const rank=effectiveRank(t,match)
 const detail=t.meta?.[match.key],ageBonus=detail?5*detail.age:0
 const speed=Math.ceil((detail?25:50)*Math.max(0,Math.min(1,left/durationMs)))
 return {...match,rank,fresh:fresh&&t.map.has(normalize(match.word)),ageBonus,speed,rarity:detail?.rarity,score:100*(rank+1)+ageBonus+speed}
}
function tally(sets){
 // Even a stale client or pre-upgrade room can never use a backup answer.
 const picks=sets.map(set=>set[0])
 return picks.map(a=>{
  const zero={score:0,rank:-1,cancelled:[]}
  if(!a)return {...zero,word:'נגמר הזמן'}
  if(picks.filter(other=>other&&other.key===a.key).length>1)
   return {...zero,word:'כפילות',cancelled:[a.word]}
  return {...a,cancelled:[]}
 })
}
