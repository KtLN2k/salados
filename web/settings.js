// These routes belong to the main menu only. Room links keep their own fragment.
const settingsTabs=[
 ['settings','סאונד','sound'],
 ['about','אודות','about'],
 ['terms','תנאי שימוש','terms'],
 ['privacy','פרטיות ומשפטי','lock']
]
const settingsTab=()=>settingsTabs.find(([key])=>key===location.hash.slice(1))
const updated='<p class="issue-date">עודכן ב־17 בדצמבר 2026</p>'

function termsText(){
 return updated+`
  <h3>לפני הזינוק</h3>
  <p>סלאדוס הוא משחק מילים לשעות הפנאי. מתחרים אונליין מול יריב אקראי בכינויים לבחירתכם או בחדר פרטי עם חברים. ההשתתפות היא בחירה שלכם. אם התנאים לא מתאימים לכם, הימנעו ממשחק. ילדים ובני נוער, עברו על התנאים עם הורה או אפוטרופוס וקבלו את הסכמתו לפני המשחק.</p>
  <h3>משחק הוגן</h3>
  <p>בחרו כינוי מכבד בלי פרטים מזהים. אין להתחזות לאחרים, להטריד, להכניס תוכן פוגעני, להשתמש בבוטים, לשבש חדרים או לנסות לשנות תוצאות. הצטרפו רק לחדרים שהוזמנתם אליהם. שתפו קודים וקישורי צפייה רק עם מי שאתם רוצים במשחק.</p>
  <p>בניצוץ היומי יש ניסיון אחד ביום לכל פרופיל דפדפן. לאחר חשיפת החידה יש 30 שניות לנעילת תשובה. יציאה או תום הזמן ללא מענה נחשבים לפסילה. החידה מתחלפת בחצות לפי שעון ישראל. התוצאות אינן משפיעות על דירוג המרוצים.</p>
  <h3>מי מקבל נקודות?</h3>
  <p>התשובה המתאימה הראשונה ננעלת. אפשר לתקן טעות כל עוד נשאר זמן. בחדר עם פסילת כפילויות, כל מי שנתן את אותה התשובה מקבל עליה אפס. רק אישור שלכם ישלח תיקון מוצע. התוצאות מציגות את הנוסח ששלחתם. השרת קובע את הזמן והניקוד בחדר. לכל הפירות סיכוי שווה.</p>
  <p>מאגר המילים ודירוגי הנדירות מתעדכנים. גם מילה מתאימה יכולה להיות חסרה במאגר. התוצאות מיועדות למשחק בלבד ואין להן ערך כספי.</p>
  <h3>היצירה והשימוש בה</h3>
  <p>אפשר להזמין חברים ולשתף תוצאות אישיות. הזכויות בקוד, באיורים ובתכנים שייכות לבעלי הזכויות בהם. העתקה, הפצה ושימוש מסחרי דורשים רשות, למעט שימוש שמותר לפי דין או רישיון מתאים.</p>
  <h3>שינויים וזמינות</h3>
  <p>המשחק עשוי להשתנות או להיעצר לצורכי תחזוקה. תקלות ברשת או בדפדפן עלולות להשפיע על זמן התגובה ועל שמירת תוצאות. נציג בעמוד הזה את הנוסח המעודכן ואת תאריך העדכון. אין בתנאים כדי לגרוע מזכויות שלא ניתן להתנות עליהן לפי דין.</p>
`
}

function privacyText(){
 return updated+`
  <h3>מה נשאר במכשיר?</h3>
  <p>הדפדפן שומר את הכינוי שבחרתם, הדמות והלבוש, הגדרות הסאונד, השיאים, הניסיון, התקדמות קודמת, היסטוריית השאלות וצירופי מילים שזוהו. מי שמשתמש באותו דפדפן עשוי לראות אותם. ניקוי נתוני האתר מוחק את ההתקדמות המקומית.</p>
  <h3>הניצוץ היומי</h3>
  <p>כדי לספור ניסיון אחד ביום נשמרים תאריך ושעת התחלה, מזהה ניסיון, מפתח מחושב של הדפדפן וקוד תשובה או פסילה. לאחר המענה מוצגים נתוני הבחירה המצטברים, כולל מספרים שנשלחו. טקסט חופשי שאינו ברשימת התשובות נשמר כקוד מחושב ואינו מוצג לאחרים. אל תכתבו פרטים אישיים.</p>
  <h3>תזכורת לחידה</h3>
  <p>רק אם תפעילו תזכורת, יישמרו כתובת המסירה של הדפדפן, מזהה מחושב של פרופיל המשחק ומועדי ההרשמה והשליחה. בודקים אם כבר עניתם באותו פרופיל. שירות ההתראות של המכשיר מקבל בקשת משלוח בלי הכינוי או התשובה. אפשר לכבות דרך ״מה חדש״ בתפריט הלובי. ההרשמה תימחק בכיבוי, עם קבלת הודעה על כתובת שפג תוקפה או לאחר 180 ימים ללא חידוש.</p>
  <h3>מי רואה אותי במשחק?</h3>
  <p>במסך הבית מוצג מספר השחקנים שהיו פעילים ב־50 השניות האחרונות. המשחק משתמש במזהה אקראי בדפדפן או במזהה החשבון באתר, אם קיים. השרת שומר מפתח מחושב מהמזהה כדי לספור פעילות ולשייך תוצאות. המפתח אינו מוצג לשחקנים אחרים.</p>
  <p>בדו־קרב מול יריב אקראי הכינוי, הדמות והניקוד שלכם יכולים להופיע בטבלה ציבורית. רצוי להשתמש בכינוי מומצא. הטבלאות היומיות מתחלפות בחצות בישראל. רשומות ישנות מתנקות בהדרגה. נתוני השיא המצטברים נשמרים בשרת גם אחרי מחיקת הנתונים בדפדפן. בלי חשבון, מחיקת אחסון הדפדפן מנתקת את הקישור לתוצאות קודמות. משחקי חברים ומשחקים חוזרים אינם נספרים בטבלה.</p>
  <p>מוצג גם מספר המחפשים יריב בתור הפעיל. פריטי הדמות גלויים במשחק ובדירוג. השרת שומר את סך הנקודות לפתיחת פריטים לפי מזהה דפדפן מחושב, גם בחדרים פרטיים. באתגר אדום נגד כחול נשמרים לכל תאריך הצבע, הנקודות של הפרופיל ותוצאת הקבוצות כדי לפתוח פרסים. לשחקנים אחרים מוצגים רק נתונים קבוצתיים מצטברים. השם בחדר פרטי לא נכנס לדירוג. מחיקת נתוני האתר מנתקת את הגישה להתקדמות.</p>
  <h3>מה נשלח לחדר?</h3>
  <p>אין חובה חוקית למסור מידע. כדי לשחק עם חברים צריך לבחור כינוי, ואפשר להגריל אחד. במצב ראש בראש הדמות ומזהה זמני משמשים לחיפוש יריב. הכינוי הציבורי מאושר בנפרד מהכינוי לחדרים פרטיים. כדי לצמצם חזרות נשלחים לשרת מזהי 14 השאלות האחרונות במצב הזה. הם אינם מוצגים ליריב. אל תכתבו שם מלא, טלפון או פרטים אישיים בכינוי או בתשובות.</p>
  <p>כדי לנהל את המרוץ ולחשב תוצאות, שרת סלאדוס מעבד את קוד החדר, מזהה ומפתח שחקן, הכינוי, הדמות, התשובות, הניקוד, זמני המשחק ומצב החיבור. מפתח החזרה לחדר נשמר גם בלשונית כדי לאפשר חיבור מחדש.</p>
  <p>שחקני החדר ומי שפותח קישור צפייה יכולים לראות את הכינוי, הדמות, מצב המשחק והניקוד. התשובות נחשפות לשאר המשתתפים ולצופים בסיום השאלה. מי שקיבל קישור יכול להעביר אותו לאחרים.</p>
  <p>במרוץ המילים, כשהבדיקה הנוספת פעילה, תשובה לא מוכרת עשויה להישלח ל־OpenAI עם השאלה, דוגמאות מהמילון ולעיתים חיווי כללי על שכיחות המושג בשאלות אחרות. אין לציין פרטים אישיים. קוד החדר, הכינוי ומפתח השחקן אינם נשלחים למודל. הבדיקה עלולה לטעות. בכדור אחרון אין בדיקת AI בזמן המשחק.</p>
  <p>אנו מבקשים שלא לשמור את התגובה לשימוש חוזר ב־OpenAI. יומני ניטור שימוש לרעה עשויים להישמר אצל הספק עד 30 יום. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noopener noreferrer">מידע נוסף</a></p>
  <h3>לכמה זמן?</h3>
  <p>החיפוש פג תוך תשע שניות מהפסקת העדכונים. אחרי שיבוץ, רשומת החיפוש פגה בתוך שתי דקות ומתנקה בחיפושים הבאים. גישה לחדר פגה כעבור שלוש שעות מהעדכון האחרון שלו בשרת. רשומות שפג תוקפן מנוקות בקבוצות כשנפתחים חדרים חדשים. המחיקה בפועל עשויה להיות מאוחרת יותר.</p>
  <p>לכיול דרגות הנדירות נשמרות בנפרד ספירות מצטברות לפי שאלה ותשובה תקפה, בלי כינויים או מפתחות שחקנים. טעויות לא נכנסות למאגר הזה. לספירות אין מועד מחיקה קבוע.</p>
  <p>מושג שאושר ומתאים לשימוש חוזר יכול להיכנס למילון של השאלה כבר מהפעם הראשונה. נשמרים הניסוח המילוני, דרגת הנדירות וקודים מחושבים לזיהוי צורות כתיב. הרשומה זמינה גם בחדרים אחרים ללא מועד מחיקה קבוע, בלי כינוי או קוד חדר. תשובות שנפסלו אינן נכנסות למילון. אישורים זמניים מהגרסה הקודמת תקפים עד 30 יום.</p>
  <h3>אחסון ובחירה</h3>
  <p>שירותי האחסון של האתר עשויים לעבד נתונים טכניים כמו כתובת IP לצורך תפעול ואבטחה. בקוד המשחק אין כלי פרסום או מעקב שיווקי. אפשר לחסום אחסון בדפדפן, אך השיאים, ההעדפות והחזרה לחדר עלולים להיפגע.</p>
  <h3>עיון ותיקון</h3>
  <p>לפי חוק הגנת הפרטיות ניתן לעיין במידע אישי עליכם ולבקש תיקון או מחיקה של מידע שגוי, חלקי, לא ברור או לא מעודכן, בכפוף לדין. אפשר לשנות כינוי לפני כניסה לחדר חדש. מחיקת נתונים בדפדפן אינה מוחקת רשומות בשרת.</p>
  <p><a href="https://www.gov.il/he/pages/duty_to_notify" target="_blank" rel="noopener noreferrer">מידע נוסף באתר הרשות להגנת הפרטיות</a></p>
  <h3>רישיונות</h3>
  <p>הגופן Noto מופץ ברישיון <a href="/font-license.txt" target="_blank" rel="noopener" dir="ltr">SIL Open Font License 1.1</a>. קודי ההזמנה נוצרים בעזרת <a href="/qr-license.txt" target="_blank" rel="noopener" dir="ltr">QRCode for JavaScript</a> מאת Kazuhiko Arase. בקישורים מופיעים נוסחי הרישיונות והקרדיטים.</p>`
}

function roomNotice(){
 return `<div class="room-notice">הכינוי גלוי לשחקנים ולצופים. הימנעו מפרטים אישיים. התשובות נחשפות בסוף השאלה.
 <div><button data-act="readPolicy:2">תנאי שימוש</button><button data-act="readPolicy:3">פרטיות ומשפטי</button></div></div>`
}
function aboutText(){
 return `<h3>כמה נדיר הראש שלך?</h3>
  <p>יש לכם ${ROUND_SECONDS} שניות למצוא תשובה אחת. אם כולם חשבו על תפוח, אולי דווקא פיטאיה תיקח אתכם רחוק יותר. טעיתם? נסו שוב עד שהזמן ייגמר. פגעתם? התשובה ננעלת והפרי שלכם יוצא לריצה.</p>
  <div class="fruit-line" aria-hidden="true">${cast.map((_,i)=>portrait(i)).join('')}</div>
  <h3>שמונה רצים, אותם סיכויים</h3>
  <p>לכל פרי סגנון ריצה וחגיגה משלו. הניקוד נקבע לפי התשובה והזמן. כל מטר שווה נקודה אחת, והמרחק מצטבר לאורך המרוץ.</p>
  <h3>מה מסתתר במאגר?</h3>
  <p>${activeQuestions.length} שאלות קצרות במרוץ המילים. בכל סיבוב מחפשים תשובה נכונה שכמה שפחות אנשים יחשבו עליה. בחדרים, שכיחות התשובות במשחקים קודמים יכולה לשנות את דירוג הנדירות בדרגה אחת.</p>
  <div class="about-links">${btn('איך משחקים?','rules','','link')}${btn('חיפוש במאגר','dictionary','','link')}</div>`
}

const soundRows=[
 ['muted','צלילי המשחק',''],
 ['music','מוזיקת רקע','<bdi>Pitaya FM</bdi> · נחלשת בזמן השאלה'],
 ['clicks','לחיצות','בחירת פרי וכפתורי התפריט'],
 ['countdown','ספירה לאחור','הזינוק בחדר והשניות האחרונות'],
 ['effects','אפקטים','טעויות, ריצה וחגיגות ניצחון']
]
function soundPanel(){
 const signal='<span class="music-meter" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
 const rows=soundRows.map(([key,name,desc])=>`<button type="button" class="sound-row" role="switch" data-pref="${key}" aria-label="${name}">
   <span>${name}${key==='music'?signal:''}${desc?'<small>'+desc+'</small>':''}</span><span class="slider-switch" aria-hidden="true"></span>
  </button>`)
 return `<div class="sound-board">
  ${rows[0]}
  <div class="volume-label"><label for="level">עוצמת קול</label><output dir="ltr" for="level"></output></div>
  <input type="range" id="level" min="0" max="100" step="1" dir="ltr">
  ${rows.slice(1).join('')}
  <div class="sound-foot"><button class="btn" data-act="trySound"><b>${icon('play')}בדיקת סאונד</b></button>
  <span class="pref-status" role="status"></span></div>
 </div>`
}
function syncSoundPanel(message){
 const area=$('.sound-board')
 if(!area)return
 scorePlayer.meter()
 const mute=soundPrefs.muted
 const volume=mute?0:soundPrefs.volume
 for(const row of area.querySelectorAll('[data-pref]')){
  const key=row.dataset.pref
  row.setAttribute('aria-checked',String(key==='muted'?!mute:soundPrefs[key]))
  row.disabled=key!=='muted'&&key!=='music'&&mute
 }
 $('#level').value=volume
 $('#level').setAttribute('aria-valuetext',volume+'%')
 $('#level').style.setProperty('--level',volume+'%')
 $('.volume-label output').value=volume+'%'
 $('[data-act="trySound"]').disabled=mute
 $('.pref-status').textContent=message||(mute?'המשחק מושתק':'נשמר אוטומטית בדפדפן')
}
function soundUpdated(key,value){
 adjustSound(key,value)
 const stored=load(key==='muted'?'mute':key,null)
 const saved=(key==='volume'&&soundPrefs.muted||stored===soundPrefs[key])&&load('mute',false)===soundPrefs.muted
 syncSoundPanel(saved?'':'השינוי בתוקף בלשונית הזו בלבד')
}
function settingsPage(tab){
 const [key,label,symbol]=tab
 const content=({settings:soundPanel,about:aboutText,terms:termsText,privacy:privacyText})[key]()
 const nav=settingsTabs.map(([route,name,k])=>`<a href="#${route}" ${route===key?'aria-current="page"':''}>${icon(k)}${name}</a>`).join('')
 return `<div id="preferences">
  <div class="prefs-nav"><div class="prefs-sign"><h1>הגדרות</h1><span id="sound-fruit">${actor(soloFruit,'idle','mascot')}</span></div>
   <nav aria-label="הגדרות ומידע">${nav}</nav>
  </div>
  <article class="prefs-sheet" aria-labelledby="prefs-title">
   <h2 id="prefs-title" tabindex="-1">${icon(symbol)}${label}</h2>
   ${key==='settings'?content:`<div class="policy">${content}</div>`}
   ${key==='privacy'?btn('מחיקת נתוני המשחק מהמכשיר','clearLocal','','link erase-local'):''}
   ${key!=='settings'?btn('חזרה למשחק','exit','back','link policy-back'):''}
   <div class="race-seam" aria-hidden="true"></div>
  </article>
 </div>`
}

function openSettingsRoute(){
 const tab=settingsTab()
 if(game||new URLSearchParams(location.search).has('room'))return false
 if(!tab){
  if($('#preferences'))home()
  return false
 }
 if(!document.body.classList.contains('home')&&!$('#preferences')&&main.firstChild)return false
 if(dialog.open)actions.close()
 show(settingsPage(tab))
 document.body.classList.add('preferences')
 document.title=tab[1]+' · הגדרות סלאדוס'
 syncSoundPanel()
 $('#prefs-title').focus({preventScroll:true})
 return true
}
function leaveSettings(){
 if(history.state?.saladosMenu)return history.back()
 history.replaceState(null,'',location.pathname+location.search)
 home()
}
function eraseDeviceData(){
 // Avoid clearing any other site data or the tab credentials for active rooms.
 for(let i=localStorage.length-1;i>=0;i--){
  const key=localStorage.key(i)
  if(key?.startsWith('salados-'))localStorage.removeItem(key)
 }
}

function installSettings(){
 Object.assign(icons,{
  gear:'<path stroke-linejoin="round" d="M10 2h4l.6 2.7 2.2 1.2 2.6-.8 2 3.6-2 1.9v2.8l2 1.9-2 3.6-2.6-.8-2.2 1.2L14 22h-4l-.6-2.7-2.2-1.2-2.6.8-2-3.6 2-1.9v-2.8l-2-1.9 2-3.6 2.6.8 2.2-1.2Z"/><circle cx="12" cy="12" r="3.5"/>',
  back:'<path d="M3 12H21M14 5l7 7-7 7" stroke-width="2.8"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-11v2" stroke-width="3"/>',
  terms:'<path d="M5 2h10l4 4v16H5zM8 9h8m-8 4h8m-8 4h6"/>',
  lock:'<path d="M5 10h14v11H5ZM8 10V7a4 4 0 118 0v3m-4 4v4"/>'
 })
 document.addEventListener('click',e=>{
  const link=e.target.closest('.gear, .prefs-nav nav a')
  if(!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return
  e.preventDefault()
  if(link.classList.contains('gear'))history.pushState({saladosMenu:true},'',link.hash)
  else history.replaceState(history.state,'',link.hash)
  play([320],.08,'clicks')
  openSettingsRoute()
 })
 window.addEventListener('hashchange',openSettingsRoute)
 main.addEventListener('click',e=>{
  const row=e.target.closest('[data-pref]')
  if(!row||row.disabled)return
  const key=row.dataset.pref
  soundUpdated(key,!soundPrefs[key])
  if(key==='music')return
  if(key==='countdown')play([260],.08,'countdown')
  else if(key==='effects')play([350,525,700])
  else play([420,630],.08,'clicks')
 })
 main.addEventListener('input',e=>{
  if(e.target.id==='level')soundUpdated('volume',e.target.valueAsNumber)
 })
 main.addEventListener('change',e=>{
  if(e.target.id==='level')play([420,630],.08,'preview')
 })
 let reset
 actions.trySound=()=>{
  const fruit=$('#sound-fruit')
  if(!fruit||soundPrefs.muted)return
  if(!play([440,660,880,1108,1320,1760],.09,'preview')){
   syncSoundPanel('השמעת הצלילים אינה זמינה בדפדפן הזה')
   return
  }
  clearTimeout(reset)
  fruit.innerHTML=actor(soloFruit,'ultimate','mascot')
  reset=setTimeout(()=>{if(fruit.isConnected)fruit.innerHTML=actor(soloFruit,'idle','mascot')},1150)
 }
 actions.readPolicy=i=>{
  modal(settingsTabs[i][1],'<div class="policy">'+(i===2?termsText():privacyText())+'</div>'+btn('חזרה לחדר','close','check'))
  const title=dialog.querySelector('h2')
  title.tabIndex=-1;title.focus({preventScroll:true})
  dialog.scrollTop=0
 }
 actions.clearLocal=()=>modal('למחוק מהמכשיר?',`<p>כל הכינויים, השיאים, הניסיון, נתוני משחקים קודמים, היסטוריית השאלות וההגדרות של סלאדוס בדפדפן הזה יימחקו. אין דרך לשחזר אותם. גם התזכורת היומית תכובה במכשיר הזה. שאר הנתונים בשרת לא יושפעו.</p>${btn('ביטול','close')}${btn('מחיקה סופית','confirmClear','','link')}`)
 actions.confirmClear=async()=>{
  try{await dailyAlerts.clear();eraseDeviceData();location.reload()}
  catch{modal('המחיקה לא הושלמה','<p>אפשר למחוק את נתוני האתר בהגדרות הדפדפן.</p>'+btn('סגירה','close'))}
 }
}
