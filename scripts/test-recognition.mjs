import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const code=['worker/bank.js','web/progress.js'].map(path=>readFileSync(path,'utf8')).join('\n;\n')
const memory=new Map()
const open=()=>runInNewContext(code+';({activeQuestions,questionIndex,evaluateAnswer,resolve,correctionFor,tally,choosePrompt,dailyDeck,discovered,retryText,learnRevealed})',{
 localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
})
const ctx=open(),all=ctx.activeQuestions,find=id=>ctx.questionIndex.get(id)
const answer=(id,s)=>ctx.evaluateAnswer(find(id),s,13000,false,false)
for(const w of ['כדור','כדורים','כדור באולינג','דלעת'])assert(!answer('q9c2e2ac2907b',w))
for(const w of ['דבק מגע','דבק חם','שרף','שרפים','בוץ','כתם','כתמים','נוזל'])assert(answer('sf7e6e355cde2',w),w)
// The only intentionally short list is the closed Mediterranean set.
for(const t of all)assert(t.id==='seaBorder'?t.entries.length===21:t.entries.length>30,t.id)
const same=[
 ['qe62ad853acb0','קלף משחק','קלפי משחק','קלף','playing card'],
 ['qbf42cf9c8fd2','פרס כספי','צ׳ק',"צ'ק",'צק','צ’ק','צ׳קים','הצ׳ק','צ׳ק כספי','צ׳ק ענק','שיק','שיקים','המחאה','המחאות','check','cheque','prize cheque'],
 ['qbf42cf9c8fd2','כסף','מזומן','כסף מזומן','מזומנים','cash'],
 ['s363add6b491c','שטיח','שטיח מעופף','מרבד קסמים','בשטיח קסום','magic carpet'],
 ['q9c2e2ac2907b','נעליים','נעלים','נעלי באולינג','נעליים להשכרה','זוג נעליים','ראיתי שם נעליים','bowling shoes'],
 ['q9c2e2ac2907b','נקניקיות','נקניקיה','נקניקייה בלחמנייה','הוט דוג','hot dogs'],
 ['q9c2e2ac2907b','שקיות נעליים','שקית נעלים','שקית לנעליים','שקיות של נעליים','שקיות לנעלי באולינג'],
 ['sf7e6e355cde2','ממתקים','ממתק','ממתקים דביקים','ממתקים שנמסו'],
 ['sf7e6e355cde2','חמצוצים','חמצוץ','סוכריות גומי חמוצות'],
 ['sf7e6e355cde2','נצנצים','ניצנצים','גליטר','glitter'],
 ['s363add6b491c','דלעת','בדלעת','דלעת קסומה','pumpkin'],
 ['s363add6b491c','כרכרת דלעת','בכרכרה מדלעת','pumpkin carriage'],
 ['marketfruit','אננס','לדוגמה אננס','אני הולך על אננס','התשובה היא אננס'],
 ['seaBag','מגבת','לקחתי מגבת לחוף הים'],
 ['q42a809337f20','אורגנו','שמתי קצת אורגנו','oregano'],
 ['q42a809337f20','אורגנו ובזיליקום','אני מפזר אורגנו ובזיליקום','בזיליקום ואורגנו'],
 ['q4fad9038d6a4','ריבת תות','אני הולכת על ריבת תותים','ריבת תות שדה'],
 ['q873d9ea19ebd','מהירות','ספידומטר','speedometer'],
 ['q62a28ff2d96f','להגיב','להוסיף תגובה'],
 ['q4eea431c4fc8','נוזל כביסה','ג׳ל לכביסה','ג׳ל כביסה'],
 ['q51dbdfd6876c','מסמך','documents','דוקומנט'],
 ['q148198e26908','חימום','heat','heating'],
 ['qbdf11b22bac4','מברשת','מכחול','paintbrush'],
 ['q298200f37975','מחט','מחט תפירה','needle'],
 ['qca8f710712e7','מחבט','מחבט טניס','racquet'],
 ['q2b11585ead1d','לימון','פלח לימון','lemon'],
 ['q3a1adc078d0a','שער','מספר שער','gate'],
 ['q3a1adc078d0a','קוד הזמנה','PNR','מספר הזמנה'],
 ['q4b29e15f44e9','דיסק און קי','USB stick','flash drive'],
 ['keyboard','פרינט סקרין','print screen','prtsc'],
 ['qbba7c1db2c62','סנר','תוף סנר','snare'],
 ['qbe0e20097340','פוקוס','מיקוד','focus'],
 ['qf69adbe86ba5','מידה','גודל'],
 ['q1f0b7a437042','שומשום ופרג','פרג ושומשום'],
 ['q17e24e41a503','שוקולד צ׳יפס','נטיפי שוקולד'],
 ['q1280a3a1aac0','פסק זמן','טיים אאוט','timeout'],
 ['link718ffb8ed26c','קיר','שעון קיר'],
 ['linkb2503176a0d7','מטיל','מטיל זהב'],
 ...['chef','cookHeat'].flatMap(id=>[
  [id,'טיגון','טגון','לטגן','מטגנים','טִגּוּן','טיגון בשמן','אני מטגנת את הבצל','לטגן במחבת','טיגון של שניצל','frying'],
  [id,'טיגון עמוק','טיגון בשמן עמוק','לטגן בשמן עמוק','deep fry'],
  [id,'אפייה','אפיה','לאפות','אופים','אפיית לחם','אופים עוגה','לאפות בתנור','baking'],
  [id,'אידוי','לאדות','בישול באדים','steam'],
  [id,'בישול בוואקום','סו ויד','סו־ויד','sous vide'],
  [id,'הרתחה','להרתיח את המים','מרתיחים מים','הרתחת מים']
 ]),
 ['chef','חיתוך','לחתוך ירקות','חותכים את הבצל','cutting'],
 ['chef','הקצפה','מקציפים','הקצפת חלבונים','להקציף שמנת מתוקה'],
 ['chef','לישה','ללוש את הבצק','לישת בצק','kneading'],
 ['chef','טחינה','לטחון','טוחנים קפה','grind'],
 ['bakeTools','מערוך','מערוכים','rolling pin'],
 ['fryFood','טבעות בצל','טבעת בצל','onion rings'],
 ['fryFood','פלאפל','כדורי פלאפל','falafel'],
 ['qbbceb40c36c8','מאפינס','מאפין','muffins'],
 ['q193201ec06e6','אורז מוקפץ','אורז מטוגן','fried rice'],
 ['recipe','מיליליטר','מ״ל','ml'],
 ['pancakeDough','אבקת אפייה','אבקת אפיה','baking powder'],
 ['q040c86d88fee','יריות מגוף ראשון','משחק יריות מגוף ראשון','FPS'],
 ['q400fc1f2502c','קצב פריימים','פריימים לשנייה','frame rate','FPS'],
 ['q33820389c056','מדע בדיוני','מד"ב','sci fi'],
 ['q2f6bc6dd1870','מפתח תוכנה','מפתחת תוכנה','Software Developer'],
 ['qa31063bc7144','גזר','גזרים','carrots'],
 ['qdaef9e5d6c2b','תה נענע','תה עם נענע'],
 ['q0bfac6debe67','פדל','דוושות','pedal'],
 ['q0bfac6debe67','גלגל','גלגלים','Wheel'],
 ['q0bfac6debe67','ברקס','בלמים','brake'],
 ['q8cae98a49d0a','פינג פונג','טניס שולחן','table tennis'],
 ['q9c56d8a53d3e','סיסמה','סיסמא','Password'],
 ['q1bb7fe8ae881','השתקה','מיוט','Mute'],
 ['qb71fea71589c','תפוח אדמה','תפוחי אדמה','תפוד'],
 ['q2c5f848137ad','נענע','עלי נענע'],
 ['q934ac00e2621','טיגריס','טייגר','tiger'],
 ['photoPrint','היפוך','להפוך'],
 ['meals','מפרום','מַפְרוּם','mafrum'],
 ['meals','לחם','לחמים','bread'],
 ['meals','במבה','BAMBA'],
 ['meals','גבינה','גבינות','cheese'],
 ['meals','פסטה ברגים','פסטה בורג'],
 ['meals','סנדוויץ׳ עם טונה','כריך טונה'],
 ['meals','טוסט עם עגבניות וגבינה','טוסט גבינה ועגבנייה'],
 ['meals','בורקס במילוי של תרד וגבינות','בורקס גבינה ותרד'],
 ['meals','פיצה עם פטריות וזיתים','פיצה זית + פטרייה'],
 ['coffee','שייק תותים ובננה','שייק בננות ותות'],
 ['coffee','מיץ גזר ותפוח','מיץ תפוחים וגזר סחוט'],
 ['coffee','הפוך','הפוך גדול על חלב שיבולת שועל בלי סוכר','הזמנתי קפה הפוך קטן בבקשה'],
 ['coffee','אמריקנו','אמריקאנו','americano'],
 ['coffeepeople','בריסטה','בריסטא','BARISTA'],
 ['coffeepeople','מלצר','מלצריות','waitress'],
 ['marketfruit','אננס','קניתי בשוק אננסים','pineapple'],
 ['marketfruit','תות','תותי שדה','strawberries'],
 ['skin','שמן גזר','שמן שיזוף עם גזר','carrot oil'],
 ['trades','נהג אוטובוס','נהגת אוטובוס','bus driver'],
 ['trades','מהנדסת תוכנה','מהנדס תוכנה','software engineer'],
 ['q35888c443dd6','קרם פטיסייר','פטיסייר'],
 ['q35888c443dd6','אגוזי מלך','אגוז מלך','walnuts'],
 ['q35888c443dd6','אוכמניות','אוכמנייה','blueberries'],
 ['q21c41d5aed02','לעצור בתחנה הבאה','תעצור בתחנה הבאה בבקשה'],
 ['q62a28ff2d96f','להצמיד','לנעוץ','pin'],
 ['qbe1b0f52b6f8','טוויטר','אקס','X'],
 ['q1d7d30b14f47','בלוטות׳','בלוטוס','bluetooth'],
 ['seaBag','מגבת','מגבות חוף','מגבת ים','beach towel'],
 ['cafeTable','כוס','המלצר הביא לנו כוסות'],
 ['storePhone','אפליקציה','מחקתי את האפליקציות','יישומים','apps'],
 ['storePhone','צילום מסך','צילומי מסך','screenshots'],
 ['schoolBell','פקקים','נתקעתי בפקק','היו פקקים'],
 ['keyboardShortcut','העתקה','להעתיק','Ctrl+C','Cmd+C'],
 ['muteCall','לשתף מסך','שיתוף מסך','share screen'],
 ['photoPrint','חיתוך','לחתוך','crop'],
 ['trainStop','רציף','מספר הרציף','platform'],
 ['sports','כדור נוצה','בדמינטון','badminton'],
 // Natural first answers on broad prompts, with plurals, spellings and English.
 ['bugs','חרגול','חרגולים'],
 ['bugs','בומבוס','בומבוסים','דבורת בומבוס','bumblebee'],
 ['q-zoo','צב','צבים'],['q-zoo','פיל','פילים'],['q-zoo','ג׳ירפה','ג׳ירפות'],
 ['q-zoo','היפופוטם','סוס יאור','היפו'],['q-zoo','ברדלס','צ׳יטה'],
 ['q-veg','סלרי','כרפס'],['q-veg','רוקט','רוקולה','ארוגולה'],['q-veg','קייל','kale'],
 ['q-super','סלסילה','סל','סל קניות'],['q-super','עגלה','עגלת קניות'],
 ['q-kitchen','כיריים','כירה','כיריים גז'],['q-kitchen','מזלג','מזלגות'],
 ['q-myth','בת ים','בתולת ים','בתולת הים'],['q-myth','רוח רפאים','רוחות רפאים'],
 ['q-hot','וסאבי','וואסבי','wasabi'],['q-hot','שאטה','פלפל שאטה'],
 ['q-bath','אסלה','שירותים','אסלות'],['q-bath','פן','מייבש שיער'],
 ['q-street','פנס רחוב','מנורת רחוב','עמוד תאורה'],['q-street','ספסל','ספסלים'],
 ['costume','ספיידרמן','ספיידר מן','איש העכביש'],['costume','באטמן','בטמן'],
 ['costume','אסתר','המלכה אסתר'],
 ['sports','קראטה','קרטה','karate'],
 ['q-sea','סנדלי מים','נעלי ים'],['q-sea','כיסא','כיסא ים','כיסא חוף'],
 // Hebrew in every question: the definite article, plurals that another answer
 // lists with the same singular, and full or defective spelling.
 ['q-zoo','זברה','זברות','הזברות'],
 ['furniture','שולחן','שלחן','השולחנות'],['furniture','כיסא','כסא'],['furniture','ארון','ארונות'],
 ['q-kitchen','סיר','הסירים'],['bugs','חיפושית','חיפושיות'],['marketfruit','תות','התותים'],
 ['q-bath','מגבת','מגבות'],['q-street','עץ','עצים'],['birds','יונה','יונים'],['birds','תוכי','תוכים'],
 ['q-myth','דרקון','דרקונים'],['costume','מכשפה','מכשפות'],['q-bag','עיפרון','עפרון','עפרונות'],
 ['q-tool','פטיש','פטישים'],
 ['trades','טייח','טייחית'],['trades','מתמחר','מתמחרת'],['trades','מתקין פרקט','מתקינת פרקט'],
 ['music','שופר','שופרות'],['se7ad0959cea9','שרקן','שרקנים'],
 // One concept listed twice under two names joins into one slot.
 ['q243b168a9c3c','סקלר','סקאלר'],['q91e682548dad','הגדה','הגדות פסח'],['noise','טריקת דלת','דלת נטרקת'],
 ['se0317683216a','צ׳יפס','טוגנים'],['s8a2bbea019e9','טלפורט','טלפורטציה'],['saf5e95a6c514','שעון עצר','סטופר'],
 ['sbe2eeb6f7a74','מחלקת שירות','מחלקת שירות לקוחות'],['sbe2eeb6f7a74','מחלקת חשבונות','מחלקת הנהלת חשבונות'],
 // Deeper bands: new answers keep one key across Hebrew, plural, spelling and English forms,
 // in quick questions, editorial questions and shelf questions reached through additions.txt.
 ['se7ad0959cea9','קפיברה','capybara'],['s49f4b9cf1875','שרקן','חזיר ים'],
 ['s8133199564ff','תמרור גמלים','גמלים'],['sf05e924ddf7a','שולחן פינג פונג','שולחן טניס','פינג פונג'],
 ['s68fd6e7822e0','כבש המושק','שור המושק','musk ox'],['s68a521efe80e','לימודי מתמטיקה','מתמטיקה'],
 ['s5718cad92296','ממ״ד','ממ"ד','ממד','מקלט'],['sa727a1a8400f','כומתה','כומתות'],['sc8ad1789b070','שב','שבי','sit'],
 ['q-hot','אריסה','חריסה','הריסה','harissa'],['q-wheels','מסוק','הליקופטר','helicopter'],
 ['q-red','הפועל','הפועל תל אביב'],['q243b168a9c3c','דג קרב','בטה','betta'],
 ['q00159fe55bd1','ברווזן','פלטיפוס','platypus'],['qd5557f20764d','עמי ותמי','הנזל וגרטל'],
 ['qd5557f20764d','עוץ לי גוץ לי','רומפלשטילצכן'],['q386f75452a2d','משתעממים','משתעמם','משתעממת'],
 ['q9c579eac625a','מוחצים פצעונים','מפוצצים פצעונים'],['qea829663165e','ים כנרת','כנרת','הכנרת'],
 ['q74be287d8b54','תלוש שכר','תלוש','תלושים'],['q058aeb6de26d','פקק','פקקים','נתיך','פיוזים'],
 ['qffaff5c9e67d','שישיית מים','שישייה','שישיות מים'],['q934ac00e2621','בואש','סקונק'],
 ['q0728d19ebcde','משיכת חבל','גרירת חבל'],['q84bc90f69612','צבוע','צבועים'],
 ['qe8927eba8fd4','גלוסקמה','גלוסקמאות'],['q4dd333144f15','פרונטמן','frontman'],
 ['s5b43c90337a6','וואר','var'],['q385164d14aad','סופגנייה','סופגניות'],
 ['q1f30b43e5f3d','מפתח','מפתח רזרבי'],['q7400b44ae098','כוכב נינג׳ה','שוריקן']
]
for(const [id,first,...rest] of same){
 const a=answer(id,first)
 assert(a,id+' '+first)
 for(const word of rest){
  const b=answer(id,word)
  assert(b,id+' '+word)
  assert.equal(a.key,b.key,id+' '+word)
  assert.equal(a.score,b.score,id+' '+word)
  assert(ctx.tally([[a],[b]]).every(r=>r.score===0))
 }
}
const invalid={
 // Two senses or a typo: no plural, spelling or article rule may cross them.
 class:['ספרה'],q9403dcbb512c:['מלונים'],chef:['טגיון'],
 q965ffe9ac5c8:['יצחקים'],s199e8463545f:['פריזים','לונדונים'],
 sea:['כויויויריש','דויויויולפין'],
 s04bd5d5dd009:['אלון','הגשרים'],
 bugs:['עכביש','עקרב','מרבה רגליים','שבלול','תולעת','קרציה'],
 'q-veg':['תפוח','בננה','אגס','לחם'],
 'q-zoo':['דינוזאור','עץ'],
 'q-super':['מטוס','אריה'],
 'q-tool':['מסמר','דבק'],
 'q-myth':['אריה','כלב'],
 'q-bath':['מקרר','כיריים'],
 'q-kitchen':['מיטה','מקלחת'],
 'q-cold':['שמש','מדבר'],
 qbf42cf9c8fd2:['צ׳ק אין','פנקס צ׳קים','לא צ׳ק','צ׳ק או גביע','שייק','מדליויויה'],
 q42a809337f20:['שמתי','מפזרים קצת מגבת','מוסיפים אורגנו עם מברשת','אני לא מוסיף אורגנו'],
 q4fad9038d6a4:['מקלדת','ריבת תות ונעליים','ריבה או דבש'],
 q4eea431c4fc8:['מכונת כביסה','ספידומטר','אורז'],
 q873d9ea19ebd:['מגבת','שוקולד','לוח'],
 q51dbdfd6876c:['מברשת','בצל'],
 qbdf11b22bac4:['רכב','נוזל כביסה'],
 q298200f37975:['הגה','מזגן'],
 qca8f710712e7:['אורגנו','תרמיל'],
 q3a1adc078d0a:['מזוודה','טייס','מחשב'],
 qbba7c1db2c62:['גיטרה','שומשום','אוזניות'],
 qbe0e20097340:['חצובה','פסנתר','כתובת'],
 q1f0b7a437042:['טיגון','שומשום ומקלדת','כדורגל'],
 q17e24e41a503:['שוקולד וטניס','להקציף'],
 link718ffb8ed26c:['יד שעון','קיר שעון'],
 linkb2503176a0d7:['זהב מטיל'],
 chef:['שמן','קמח','מחבת','טיגון ומחשב','שניצל','טיגון או אפייה','לטגן נעליים','טיגון עמוק במקלדת','טיגון של','לא טיגון','tahini'],
 cookHeat:['ללוש','ערבוב','קירור','אני לשה בצק','בצל','מחבת','לטגן ולאפות','טיגון של מחשב'],
 fryFood:['טיגון','לטגן','מחבת','שמן'],
 bakeTools:['אפייה','טיגון','סוכר','עוגה'],
 pancakeDough:['אפייה','טיגון','מחבת'],
 qbbceb40c36c8:['טיגון','אפייה','מחבת'],
 q040c86d88fee:['גזר','עכבר','מסך'],
 q400fc1f2502c:['מלפפון','קפה'],
 qa31063bc7144:['מקלדת','צלחת'],
 qdaef9e5d6c2b:['קפה','אספרסו','קולה'],
 q0bfac6debe67:['רכב','כביש','נהג','פדלים וגלגל'],
 q1bb7fe8ae881:['פופקורן','ספה'],
 q8cae98a49d0a:['כדורגל','שחייה','סיוף'],
 qb71fea71589c:['תבנית','מזלג'],
 q934ac00e2621:['פיל','לווייתן','נמר','ג׳ירפה','דלמטי'],
 q9c56d8a53d3e:['תמר','חציל'],
 meals:['מפררום','ברגים','כתום','פרפרים','פפיונים','צדפים','מחשב','פסטה עם מחשב','פיצה עם זיתים ונעליים','טוסט גבינה ועגבנייה וטלפון','לחם ומפרום','בורקס עם גבינה וחצץ','טוסט טוסט גבינה','לא לחם'],
 coffee:['בריסטה','קפה עם מלפפון ונעליים','הפוך קטן על חלב מקלדת','מיץ תפוח ומברשת','שייק תות ומחשב','קפוצ׳ינו עם בורג'],
 coffeepeople:['קפוצ׳ינו','אמריקנו','אספרסו'],
 marketfruit:['תפוח אדמה','תות עם חול','מלפפון','תפוח ובננה'],
 skin:['שמן מנוע','קרם פטיסייר','שמן של מכונית'],
 storePhone:['מטען','מחקתי את המטען','מחקתי תמונה וחולצה'],
 seaBag:['קפה','אפליקציות'],cafeTable:['מלצר','בריסטה'],fridgeDoor:['מגנט'],
 schoolBell:['תפוז'],keyboardShortcut:['Ctrl+QWQ'],treeFruit:['תות שדה','אבטיח'],
 q35888c443dd6:['קרם הגנה','פיסטוק וחצץ'],q1d7d30b14f47:['טלוויזיה'],
 // Near misses for the deeper bands: a hyrax is no rodent, a sea horse eats no plants, and so on.
 se7ad0959cea9:['שפן סלע','קיפוד','חפרפרת','ארנב','חזירים'],s40bf0890b342:['סוס ים','אריה','חזיר','חזירים'],
 s68fd6e7822e0:['דוב חום','גמל','קנגורו'],qcf406697b7ba:['מדחום','פלס','מד זווית','שעון'],
 q0728d19ebcde:['טניס','שחייה','ריצה','אגרוף'],q84bc90f69612:['סנאי','פרה'],
 qe8927eba8fd4:['דינוזאור','טלפון'],qf14547444362:['עץ','קיר'],q4dd333144f15:['קהל','מעריץ'],
 q00159fe55bd1:['עטלף','כלב','לטאה'],s5b43c90337a6:['טאצ׳דאון'],sa727a1a8400f:['צעיף','משקפיים'],
 q385164d14aad:['פיצה','לחם','פיתה'],'q-wheels':['רחפן']
}
for(const [id,list] of Object.entries(invalid))for(const s of list)assert.equal(answer(id,s),null,id+' '+s)
// additions.txt reaches shelf questions with the band it names, after the shelf's own spread.
for(const [id,word,band] of [['s8133199564ff','תמרור גמלים',4],['sf05e924ddf7a','שולחן מטבח',2],['s68a521efe80e','לימודי בלשנות',4],['sc8ad1789b070','שכב',2]])
 assert.equal(Math.floor(answer(id,word).score/100),band,id+' '+word)
// Everyday answers that a long list or a late import ranked as rare keep an explicit band (recall.txt).
for(const [id,word,band] of [['noise','תרנגול',2],['q-veg','במיה',3],['q-sea','שש בש',2],['qe5408dffd6f5','קצף גילוח',2],
 ['qe0be04ff04e1','מזוזה',2],['s7b7e54df9ff8','אמבולנס',2],['s7b7e54df9ff8','רכב אספנות',6],['s62d2cde1585a','בקבוק פלסטיק',1],
 ['s49f4b9cf1875','וטרינר',1],['sd30e73bf6b14','מטוס',1],['sac9a8fbc56ad','מחליק',2],['sa727a1a8400f','כיפה',2],['sfbe075a842ea','בקר',1]])
 assert.equal(Math.floor(answer(id,word).score/100),band,id+' '+word)
// A plural belongs to its own singular: סירות is not the plural of סיר.
for(const [id,word,want] of [['q-wheels','סיר',null],['class','ספר',null],['q-wheels','סירות','סירה']])
 assert.equal(answer(id,word)?.word??null,want,id+' '+word)
for(const t of all)for(const [word,wrong] of [['קוף','קופה'],['טבע','טבעת'],['סיר','סירה'],['ספר','ספרות'],['מלך','מלכות']])
 assert.notEqual(ctx.resolve(t,word,false)?.word,wrong,t.id+' '+word)
for(const [id,one,many] of [['q-teen-room','סוד','סודות'],['scc5da0642a16','גדר','גדרות']])
 assert(answer(id,one)&&answer(id,one).key===answer(id,many).key,id+' '+one)
// A homonym keeps its own sense: a cat's paw is not a spoon, and a swamp is not an egg.
for(const [id,word,want] of [['q5e85b8097ac8','כפות','כפות'],['q5e85b8097ac8','כף','כפות'],['q5e85b8097ac8','spoon',null],
 ['q5e85b8097ac8','spoons',null],['q33bf6dab44ca','ביצה','ביצה'],['q33bf6dab44ca','ביצות','ביצה'],['q33bf6dab44ca','ביצים',null],
 ['q33bf6dab44ca','egg',null],['q33bf6dab44ca','eggs',null]])
 assert.equal(answer(id,word)?.word??null,want,id+' '+word)
// A correction must be an unambiguous, strictly valid term and still needs a second, explicit send.
for(const [id,raw,want] of [['marketfruit','תפחו','תפוח'],['marketfruit','אננסס','אננס'],['marketfruit','tbbx','אננס'],['skin','שמן גזזר','שמן גזר'],['chef','טגיון','טיגון'],['meals','מפררום','מפרום']]){
 assert.equal(answer(id,raw),null,raw)
 const match=ctx.correctionFor(find(id),raw)
 assert.equal(match?.word,want,raw)
 assert.equal(answer(id,match.word).key,match.key)
}
for(const [id,raw] of [['marketfruit','תפוצ'],['marketfruit','לא אננס'],['marketfruit','tbbx+'],['marketfruit','אננס או בננה'],['coffee','בריסטה'],['skin','שמן מנוע'],['chef','טג'],['marketfruit','12345']])assert.equal(ctx.correctionFor(find(id),raw),null,raw)
assert.equal(ctx.correctionFor([...ctx.questionIndex.values()].find(t=>t.lex),'תפחו'),null)
assert.equal(answer('meals','פיצה').rank,0)
assert.equal(answer('meals','לחם').rank,2)
assert(answer('meals','מפרום').rank>answer('meals','לחם').rank)
assert.equal(answer('skin','שמן גזר').rank,4)
assert.equal(answer('marketfruit','אננס').rank,2)
assert.equal(answer('meals','פיצה עם פטריות וזיתים').rank,Math.min(answer('pizza','פטריות').rank,answer('pizza','זיתים').rank))
assert.match(ctx.retryText(find('cooking'),'טיגון'),/מקור חום/)
assert.match(ctx.retryText(find('bakeTools'),'טיגון'),/כלי אפייה/)
assert.match(ctx.retryText(find('cookHeat'),'ללוש'),/חום/)
for(const [a,b] of [['q5d7a3c309068','qb71fea71589c'],['q9485daf1d557','qb34aded1dec5']]){
 for(const id of [a,b])for(const word of find(id).rows.flat())assert(answer(a,word)&&answer(b,word),word)
}
const learned=ctx.evaluateAnswer(find('meals'),'בורקס במילוי תרד וגבינה',10000,true,false)
assert(learned.fresh)
const again=open()
assert.equal(again.resolve(again.questionIndex.get('meals'),'בורקס גבינות ותרד',false).key,learned.key)
assert.equal(again.discovered.length,1)
const topic=find('coffee'),revealed=answer('coffee','שייק תותים ובננה')
assert(revealed.derived)
ctx.learnRevealed(topic,{...revealed,word:'מחשב'})
ctx.learnRevealed(topic,{...revealed,key:'made-up'})
ctx.learnRevealed(topic,{...revealed,score:0})
assert.equal(ctx.discovered.length,1)
ctx.learnRevealed(topic,revealed)
ctx.learnRevealed(topic,revealed)
assert.equal(open().discovered.length,2)
assert(!all.some(t=>t.lex||t.id==='aleph'||/באות |עם האות | אותיות|לפי הכתיב/.test(t.prompt)))
for(const [retained,imported] of [['q400fc1f2502c','q484572242250'],['qa662854fa6f2','q010c3b957455'],['q1f0b7a437042','q3dc1a896d7b0']]){
 assert(all.includes(find(retained))&&!all.includes(find(imported)))
 for(const word of find(imported).rows.flat())assert(answer(retained,word),word)
}
// Old games still have to validate their frozen question IDs.
const lexical=[...ctx.questionIndex.values()].filter(t=>t.lex)
assert.equal(lexical.length,175)
const four=lexical.find(t=>t.sourceId==='meals'&&t.lex[0]==='length'&&t.lex[1]===4)
assert(answer(four.id,'טוסט'))
for(const s of ['לחם','טוסט1','טוסטים','toast','טוסטים קרים'])assert(!answer(four.id,s))
for(const t of lexical)for(const e of t.entries){
 const parent=find(t.sourceId),anchor=ctx.resolve(parent,e.word,false)
 assert(anchor,t.id+' '+e.word)
 for(const form of e.forms)assert.equal(ctx.resolve(parent,form,false)?.key,anchor.key,form)
}
for(let i=0;i<80;i++)assert(!ctx.choosePrompt(all,[],true).broad)
const deploymentDay=Date.UTC(2026,11,15)/86400000
assert.equal(ctx.dailyDeck(deploymentDay).map(t=>t.id).join(','),'meals,trades,lex573d5c4bbe9c,capitalsasia,qbe1b0f52b6f8,clocks,link7e423ba160b0')
for(let d=1;d<=366;d++){
 const deck=ctx.dailyDeck(deploymentDay+d)
 assert(!deck[0].broad&&!deck.some(t=>t.lex||t.id==='aleph'))
}
console.log('Recognition:',same.length,'equivalence groups,',Object.values(invalid).flat().length,'exclusions, letter scopes, verified replay, tier bounds and daily continuity passed')

// One idea, one key: singular and plural of a compound share a grade, so a
// plural cannot jump bands or escape a duplicate. Distinct ideas stay apart.
{
 const {questionIndex:q,resolve:r}=open()
 const same=(id,a,b)=>{const x=r(q.get(id),a,false),y=r(q.get(id),b,false);assert(x&&y,id+' '+a);assert.equal(x.key,y.key,a+' / '+b);assert.equal(x.i,y.i)}
 const apart=(id,a,b)=>{const x=r(q.get(id),a,false),y=r(q.get(id),b,false);assert(x&&y,id+' '+a);assert.notEqual(x.key,y.key,a+' / '+b)}
 same('sea','סרטן נזיר','סרטני נזיר');same('dive','משקפי שחייה','משקפת שחייה');same('bbq','פטריית פורטובלו','פטריות פורטובלו')
 same('qdc38606cf2df','מתכת','מתכות');same('music','מצלת','מצלתיים');same('q-sea','כפכף','כפכפים');same('q-sea','סנפיר','סנפירים')
 apart('trades','מהנדס חומרה','מהנדס חומרים');apart('trades','רופא שינה','רופא שיניים');apart('meals','פירה','פירות')
 apart('keyboard','גרש','גרשיים');apart('s04bd5d5dd009','מגדל','מגדלים')
 // The rarity law fills no band to meet a quota: a race question needs six
 // bands, a COMMON answer and twenty ideas. A thin band is a content gap.
 for(const t of q.values())if(t.approved)assert(t.rows.length===6&&t.rows[0].length>=1&&t.rows.flat().length>=20,t.id)
}
console.log('Singular and plural compounds share one key, singular words reach listed plurals, distinct ideas and place names stay apart')
