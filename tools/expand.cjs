// Stable IDs are content based. Changing an unrelated question never moves a score.
const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex').slice(0,12)
module.exports=({catalog,read,normalize,forms})=>{
 const index=new Map(catalog.map(t=>[t.id,t]))
 const rows=()=>[[],[],[],[],[],[]]
 const lines=file=>read(file).trim().split('\n').filter(l=>l&&!l.startsWith('#'))
 function parse(list){
  return list.split(/\s+/).map(token=>token.replaceAll('_',' ').split('~'))
 }
 function add(id,domain,main,words,props={}){
  if(index.has(id))throw Error(id)
  const t={id,main,prompt:main,type:'R',domain,edited:true,rows:rows(),spellings:{},...props}
  if(t.rule)t.prompt+=' ('+t.rule+')'
  const known=new Set()
  for(const [i,[word,...other]] of words.entries()){
   for(const v of [word,...other]){
    const k=normalize(v)
    if(!k||v.length>50||/[<>&]/.test(v)||known.has(k))throw Error(main+' / '+v)
    known.add(k)
   }
   t.rows[Math.floor(6*i/words.length)].push(word)
   if(other.length)t.spellings[word]=other
  }
  if(t.rows.some(r=>r.length<2))throw Error('Too few concepts '+main)
  index.set(id,t);catalog.push(t)
  return t
 }
 let domain,groups={}
 for(const line of lines('scenes.txt')){
  if(line.startsWith('[')){domain=line.slice(1,-1);continue}
  const [main,words]=line.split('|')
  const t=add('q'+digest(main),domain,main,parse(words))
  ;(groups[domain]??=[]).push(t)
 }
 for(const line of lines('kitchen.txt')){
  const [main,words]=line.split('|')
  add('mix'+digest(main),'food',main,parse(words),{mix:true,family:'fillings'})
 }
 for(const line of lines('links.txt')){
  const [key,words]=line.split('|'),before=key.startsWith('-'),noun=key.slice(1)
  add('link'+digest(key),'words','מילה שבאה '+(before?'לפני':'אחרי')+' ״'+noun+'״',parse(words),{rule:'אפשר לכתוב גם את הצירוף המלא',family:'link',prefix:before?key:noun})
 }
 for(const id of ['house','slogan'])index.get(id).family='link'
 const countries=[],capitals=[]
 let region,label
 for(const line of lines('atlas.txt')){
  if(line.startsWith('[')){[region,label]=line.slice(1,-1).split('|');continue}
  const pairs=line.split(' ').map(s=>s.split(':').map(x=>parse(x)[0]))
  if(region==='asia')pairs.push([['רוסיה'],['מוסקבה']],[['קפריסין'],['ניקוסיה']])
  if(region==='europe')pairs.push([['טורקיה','תורכיה'],['אנקרה']])
  countries.push(pairs.map(p=>p[0]));capitals.push(pairs.map(p=>p[1]))
  add('countries'+region,'world','מדינה ב'+label,countries.at(-1),{family:'countries'})
  if(region!=='pacific')add('capitals'+region,'travel','עיר בירה של מדינה ב'+label,capitals.at(-1),{family:'capitals'})
 }
 function merge(lists){
  const seen=new Set()
  return lists.flatMap(list=>list.map((w,i)=>[i/list.length,w])).sort((a,b)=>a[0]-b[0])
   .flatMap(([,words])=>{
    if(seen.has(normalize(words[0])))return []
    const out=words.filter(w=>{const k=normalize(w);if(seen.has(k))return false;seen.add(k);return true})
    for(const w of out)seen.add(normalize(w))
    return [out]
   })
 }
 const globe=add('globe','world','שם של מדינה בעולם',merge(countries),{family:'countries'})
 const city=add('capitals','travel','שם של עיר בירה בעולם',merge(capitals),{family:'capitals'})
 index.get('aleph').family=index.get('seaBorder').family='countries'
 // Restore only self-contained subjects with a clear boundary.
 for(const [id,domain,main] of [
 ['run','play','ענף או מקצה באתלטיקה קלה'],['legume','food','דגן או קטנייה'],['chef','food','פעולה שעושים כשמכינים אוכל'],
 ['solids','science','צורה בתלת־ממד'],['autoTool','things','כלי עבודה במוסך'],['blue','science','גוון של כחול או של ירוק'],
 ['pastfarm','time','כלי שהיה בחווה לפני המצאת הטרקטור'],['pastpaper','time','על מה כתבו לפני המצאת הדפוס'],['oldclock','time','דרך למדוד זמן בלי סוללה']
 ]){
  const t=index.get(id);t.domain=domain;t.reference=false;t.main=t.prompt=main;delete t.rule
 }
 const from=t=>t.rows.flat().map(w=>[w,...(t.spellings?.[w]||(!t.spellings&&forms[w]?forms[w].split(','):[]))])
 function union(id,domain,title,sources,extra='',ban=''){
  const exclude=new Set(ban.split(' ').map(w=>normalize(w.replaceAll('_',' '))))
  const lists=sources.split(' ').map(k=>from(index.get(k)))
  if(extra)lists.push(parse(extra))
  return add(id,domain,title,merge(lists).filter(([w])=>!exclude.has(normalize(w))),{family:id})
 }
 const animals=union('animals','nature','שם של בעל חיים','zoo birds sea reptile fish bugs farm desert cats monkeys flying','כלב חתול עכבר סוס עטלף ינשוף חפרפרת אוגר טווס שפן צב גירית חולדה ינשוף חשופית חלזון ציקדה סנונית יתוש נמלה תולעת חילזון אייל_צפון תיקן פשפש עכביש עכביש_זאב זבוב נדל גמל_שלמה מרבה_רגליים שממית עצלן וומבט ברווזן דב_קוטב רכיכה נוטרייה פשוש צוצלת שחרור פשוש נמיית_כיס למינג טוקן חדף ארינמל דפניה','אריות דובים פילים צבים נמרה בבבון')
 const jobs=union('trades','people','שם של מקצוע שאפשר להתפרנס ממנו','jobs film medicalstaff coffeepeople weddingstaff stationstaff tech auto oldjob','גננת מאמן_טניס מגיש שמאי רועה כלבן מוזג מחזאי מורה_לפיתוח_קול דייל_קרקע מורה_לפסנתר סתת מו״ל מורה_לנהיגה רפלקסולוג שדרן_רדיו קופירייטר יהלומן איש_יחסי_ציבור פקיד_שומה שליח_על_אופניים שופטת אדריכלית סייע ספרנית פסלת רתך וטרינרית חוקר_פרטי אקטואר','סטודנט עובד עו״ד')
 const plants=union('plants','nature','שם של עץ או פרח','trees flowers','כלנית שושנה חצב קיסוסית_קוצנית עץ_תפוח תפוז מנגו תות רימון תאנה צפצפה יסמין סחלבים ערמון דקל_תמר אקליפטוס פסיפלורה קמליה בזיליקום_פורח פיקוס_השדרות אזדרכת אלה_אטלנטית דולב_מזרחי','בזיליקום_פורח קיסוסית_קוצנית פסיפלורה')
 const sport=union('sports','play','שם של ענף ספורט','ball water winter run','כדורגל כדורסל טניס שחייה התעמלות ג׳ודו רכיבה_על_סוסים רכיבה_על_אופניים ספורט_מוטורי אגרוף אגרוף_תאילנדי בלט היאבקות הרמת_משקולות קראטה טיפוס התעמלות_קרקע טאקוונדו טריאתלון ריצת_שטח ריקוד תחרות_ריקודים קפיצה_בחבל פיתוח_גוף התעמלות_אמנותית אקרובטיקה חתירה אתלטיקה_קלה אתלטיקה קפיצה_למים טרמפולינה ג׳יו_ג׳יטסו מרוץ_מכוניות גלגיליות סקייטבורד ניווט טיפוס_ספורטיבי פארקור סקווש גלישת_אוויר קפואירה קריקט סנוקר')
 const produce=union('produce','food','שם של פרי או ירק','marketfruit roots','עגבנייה מלפפון חסה פלפל גזר בצל כרוב תפוח_אדמה בננה קישוא חציל קישוא סלק אבטיח דלעת זוקיני סלרי גמבה כרובית בצל_ירוק ברוקולי פלפל_חריף עגבניית_שרי פטרוזיליה פטרייה בטטה שום כרישה קולרבי תרד שומר כרוב_סגול עלי_בייבי ארטישוק פלפל_צהוב דלורית צנון קולורבי פלפל_אדום אספרגוס תירס סלק_אדום שעועית_ירוקה פלפל_ירוק מנגולד אפונה כוסברה בננה שסק סברס פיטאיה תאנה ארטישוק_ירושלמי עגבניית_תמר קייל משמש פלפל_כתום מלפפון_בייבי קרמבולה סלק_צהוב לוביה במיה קולרבי עולש רוקט נבטים לפת צנונית חזרת שורש_פטרוזיליה חמוציות אננס תפוח_עץ אבוקדו תמר אסאי אשכולית פומלו אתרוג פטריית_שמפיניון ברוקומיני צנון_יפני חבוש כרוב_ניצנים רוקולה ארוגולה אנדיב עגבנייה_ירוקה סלק_לבן קישוא_עגול חסה_ערבית בצל_סגול מלפפון_פרסי כרוב_סיני כרוב_לבן נבטי_חמנייה')
 const cuisine=union('meals','food','שם של מאכל','dessertshop cakes sweet soup bread pasta salads','פיצה שניצל המבורגר צ׳יפס עוף פלאפל שווארמה חומוס פסטה אורז סלט מרק קציצות בורקס דג_בתנור לזניה שקשוקה סטייק קוסקוס חמין ג׳חנון נקניקייה סושי גולש פתיתים פירה תפוחי_אדמה_בתנור פשטידה מצה קבב מג׳דרה אורז_מוקפץ שיפודים עלי_גפן מוקפץ מג׳דרה עוף_בגריל ביצה_קשה חביתה כבד_קצוץ מלאווח סביח כריך שקשוקה_ירוקה חריימה אטריות גיוזה פנקייק המבורגר_טבעוני עוף_בקארי סמבוסק צ׳ולנט מוסקה אסאדו פלפל_ממולא קובה נודלס רביולי אושפלו פרגית בשר_טחון צלי שניצל_תירס טופו_מוקפץ קובה_סלק דג_מרוקאי באן לאפה טורטייה פאייה דים_סאם פולנטה ראמן קנלוני טוסט גונדי פיתה פתות קארי כרוב_ממולא מרק_מיסו ריזוטו').id
 const given=add('given','names','שם פרטי שאפשר לשמוע בארץ',merge(groups.names.slice(0,4).map(from)),{family:'names'})
 const tools=union('kitchenware','things','כלי או מכשיר להכנת אוכל','kitchenhand kitchenpower','סיר מחבת כף מזלג מיקסר סכין_מטבח ספל מסננת תבנית גזייה מצקת פלנצ׳ה מסחטה טוסטר מקציף כיריים_חשמליות כף_מדידה')
 for(const t of groups.names)t.family='names'
 // A separate letter challenge must have a pool of independently valid answers.
 // Only Hebrew forms satisfying the displayed constraint can be used.
 const challenges=[]
 for(const [source,label] of [[animals,'בעל חיים'],[globe,'מדינה'],[city,'עיר בירה'],[given,'שם פרטי'],[jobs,'מקצוע'],[plants,'עץ או פרח'],[sport,'ענף ספורט'],[produce,'פרי או ירק'],[index.get(cuisine),'מאכל'],[tools,'כלי מטבח'],[index.get('cities'),'עיר בארץ'],[index.get('music'),'כלי נגינה'],[groups.science.find(t=>t.main.includes('מחזורית')),'יסוד כימי'],[groups.world[0],'שפה'],[groups.names.at(-1),'שם משפחה']]){
  const sourceWords=from(source),rules=[]
  for(const letter of 'אבגדהוזחטיכלמנסעפצקרשת'){
   rules.push(['start',letter,(/^(מדינה|עיר|שפה)/.test(label)?'שמתחילה באות ':'שמתחיל באות ')+letter+'׳',w=>w.startsWith(letter)])
   rules.push(['inside',letter,'עם האות '+letter+'׳',w=>w.replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).includes(letter)])
  }
  for(const n of [3,4,5,6,7])rules.push(['length',n,'ב־'+n+' אותיות',w=>w.length===n])
  for(const letter of 'התינרם')rules.push(['end',letter,'שמסתיים ב־'+letter+'׳',w=>w.endsWith(letter)])
  const choices=[]
  for(const [kind,arg,title,ok] of rules){
   const words=sourceWords.map(set=>set.filter(v=>/^[א-ת ׳״'־-]+$/.test(v)&&ok(v.replace(/[^א-ת]/g,'')))).filter(s=>s.length)
   if(source===globe&&kind==='start'&&arg==='א')continue
   if(words.length<16||words.length>sourceWords.length*.61)continue
   choices.push({source,label,kind,arg,title,words})
  }
  const pick=kind=>choices.filter(x=>x.kind===kind).sort((a,b)=>b.words.length-a.words.length)
  challenges.push([...pick('start').slice(0,7),...pick('length').slice(0,4),...pick('end').slice(0,3),...pick('inside').slice(0,13)])
 }
 let level=0
 while(catalog.filter(t=>t.lex).length<175&&challenges.some(list=>list[level])){
  for(const list of challenges){
   if(!list[level])continue
   const {source,label,kind,arg,title,words}=list[level]
   const main=label+' '+title.replace('שמסתיים','שנגמר').replace('שנגמר',/^(מדינה|עיר|שפה)/.test(label)?'שנגמרת':'שנגמר')
   add('lex'+digest(source.id+kind+arg),source.domain,main,words,{family:source.family||source.id,sourceId:source.id,lex:[kind,arg],rule:kind==='length'?'בכתיב עברי, בלי לספור רווחים':'לפי הכתיב בעברית'})
  }
  level++
 }
 // Append only. History masks index active questions in catalog order.
 for(const line of lines('encounters.txt')){
  if(line.startsWith('[')){domain=line.slice(1,-1);continue}
  const [main,words]=line.split('|')
  add('q'+digest(main),domain,main,parse(words))
 }
 // Collapse verified aliases already appearing as separate rows in legacy data.
 // Keep the more common rank and preserve original forms as accepted input.
 const same=['רימון|רימונים','צ׳דר|גבינת צ׳דר','כריך|סנדוויץ׳','זיתים|זית','אוכמניות|אוכמנייה','גולדן רטריבר|גולדן','תחש|כלב נקניק','תות|תות שדה','אננס|אננסים','גזר|גזרים','תפוח אדמה|תפוחי אדמה','פטריות|פטרייה','כוס|כוסות','עגבנייה|עגבניות','שעון|שעונים','שן|שיניים','אריה|אריות','פיל|פילים','קוף|קופים','כלב|כלבים','פרפר|פרפרים','דג|דגים','חתול|חתולים','פרה|פרות','נעל|נעליים','גרב|גרביים','עלה|עלים','זמר|זמרת','שחקן|שחקנית','מוכר|מוכרת','קופאי|קופאית','רקדן|רקדנית','טבח|טבחית','מעצב|מעצבת','מתכנת|מתכנתת','אח|אחות','דוגמן|דוגמנית','רוקח|רוקחת','עורך דין|עו״ד','ספרן|ספרנית','דב נמלים|דוב נמלים','צלם|צלמת','שופט|שופטת','אדריכל|אדריכלית','וטרינר|וטרינרית','במאי|במאית','אורנגאוטן|אורנג אוטן','ציפור|ציפורים','פומלה|פומלו','לימון|לימונים','קולורבי|קולרבי','קינמון|קנמון','שום|שום טרי','סלט|סלט ירקות','מחשב נייד|לפטופ','מונית|מונית רגילה','אופניים|אופניים רגילים','תפוח|תפוח עץ','אבוקדו|אבוקדו טרי'].map(s=>s.split('|'))
 for(const t of catalog.filter(t=>!t.reference&&!t.lex&&!t.prefix&&t.type==='R')){
  const seen=new Map()
  t.rows.forEach((row,i)=>row.forEach(w=>seen.set(normalize(w),{i,w})))
  for(const [x,y] of same){
   if(x==='אח'&&t.domain!=='people')continue
   const a=seen.get(normalize(x)),b=seen.get(normalize(y))
   if(!a||!b||a===b)continue
   const [keep,remove]=a.i<=b.i?[a,b]:[b,a]
   const row=t.rows[remove.i]
   if(row.length<3)continue
   if(!t.spellings)t.spellings=Object.fromEntries(t.rows.flat().map(w=>[w,(forms[w]||'').split(',').filter(Boolean)]))
   t.spellings[keep.w]=[...new Set([...(t.spellings[keep.w]||[]),remove.w,...(t.spellings[remove.w]||[])])]
   row.splice(row.indexOf(remove.w),1);seen.delete(normalize(remove.w));delete t.spellings[remove.w]
  }
 }
 // Never merge meanings across prompts. Add a spelling only to an existing
 // concept and never let an automatic alias shadow a local answer.
 const translations=lines('translations.txt').map(s=>s.split('|'))
 for(const t of catalog.filter(t=>!t.reference&&!t.lex&&!t.prefix&&t.type==='R')){
  const slot=new Map()
  for(const word of t.rows.flat())for(const v of [word,...(t.spellings?.[word]||(!t.spellings&&forms[word]?forms[word].split(','):[]))])slot.set(normalize(v),word)
  for(const [term,alternatives] of translations){
   const word=slot.get(normalize(term))
   if(!word)continue
   for(const alias of alternatives.split(',')){
    if(slot.has(normalize(alias)))continue
    if(term==='כסף'&&!['metal'].includes(t.id)&&!t.main.includes('יסוד בטבלה'))continue
    if(term==='ספר'&&t.domain==='people'||term==='מפתח'&&['people','tech'].includes(t.domain))continue
    if(term==='מלון'&&t.domain==='travel')continue
    if(term==='עכבר'&&t.domain==='tech')continue
    if(term==='תפוז'&&t.main.includes('צבע'))continue
    if(t.main.includes('סיומת'))continue
    if(!t.spellings)t.spellings=Object.fromEntries(t.rows.flat().map(w=>[w,(forms[w]||'').split(',').filter(Boolean)]))
    ;(t.spellings[word]??=[]).push(alias)
    slot.set(normalize(alias),word)
   }
  }
 }
 console.log('Letter prompts',catalog.filter(t=>t.lex).length,'playable',catalog.filter(t=>!t.reference).length)
}
