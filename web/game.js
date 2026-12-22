const $=q=>document.querySelector(q),main=$('main'),dialog=$('dialog'),footer=$('footer')
const icons={
keypad:'<rect x="2" y="3" width="20" height="18" rx="2"/><path stroke-width="2.6" d="M6 8h2m3 0h2m3 0h2M6 12h2m3 0h2m3 0h2M9 16h6"/>',
menu:'<path d="M2 5h20M2 12h20M2 19h20"/>',
help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14v.4M12 16v2"/>',
news:'<path stroke-linejoin="round" d="M2 3h20v14H10l-5 4v-4H2ZM7 8h10M7 12h7"/>',
pencil:'<path d="M3 21L4 15 17 2 22 7 9 20Z M14 5L19 10M4 15L9 20"/>',
sound:'<path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 4Q27 12 19 20"/>',
mute:'<path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/><path d="M16 9L22 15M16 15L22 9"/>',
play:'<path d="M5 3 21 12 5 21Z" fill="currentColor"/>',
friends:'<circle cx="9" cy="7" r="3.6"/><path d="M2 21V18Q2 14 9 14T16 18V21ZM15 4Q21 7 15 11M18 14Q23 15 22 21"/>',
x:'<path d="M5 5 19 19M5 19 19 5"/>',
check:'<path stroke-width="3.5" d="M3 11 10 18 21 5"/>',
trophy:'<path d="M6 3H18V7Q18 15 12 15Q6 15 6 7ZM6 5H2Q2 12 8 12M18 5H22Q22 12 16 12M12 15V21M7 21H17"/>',
0:'<path fill="currentColor" d="M3 7H21L16 17H-1Z"/>',
1:'<path d="M1 18 8 6H14L7 18ZM12 18 19 6H24L18 18Z" fill="currentColor"/>',
2:'<path d="M1 9 6 3H18L23 9 12 21ZM1 9H23M7 9 12 21 17 9 12 3Z" stroke-width="1.6"/>',
3:'<path d="M13 1 2 14H10L8 23 22 9H14L18 1Z" fill="currentColor"/>',
4:'<path d="M1 5 7 11 12 3 17 11 23 5 20 18H4Z" fill="currentColor"/><path d="M5 21H19"/>',
5:'<path d="M12 0 14 7 21 3 17 10 24 12 17 14 21 21 14 17 12 24 10 17 3 21 7 14 0 12 7 10 3 3 10 7Z" fill="currentColor"/>'
}
const mark='<svg viewBox="0 0 68 48" fill="currentColor" aria-hidden="true"><path d="M1 16 29 13 23 19H1ZM5 24H25L22 29H3ZM11 34H33L30 38Z"/><path d="M44 13C15 0 12 53 39 44Q65 49 65 23Q65 6 44 13M44 11Q32 13 28 2Q42 1 44 11M44 11Q49-1 62 1Q60 11 44 11"/><path stroke="#c0fa34" stroke-width="4" d="M41 21 39 28M53 21 51 28M37 32Q44 40 52 32" fill="none"/></svg>'
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" fill="none">'+icons[k]+'</svg>'
const esc=s=>s.replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(label,action,k='',cls='btn')=>'<button type="button" class="'+cls+'" data-act="'+action+'"><b>'+(k!==''?icon(k):'')+label+'</b></button>'
const tag=s=>'<div class="eyebrow">'+s+'</div>'
const colors=['#eae7de','#b8f984','#65dcff','#c1aaff','#ffc659','#c0fa34']
const rank=i=>'<b class="rank" style="--accent:'+colors[i]+'">'+icon(i)+ranks[i]+'</b>'
const tape=ranks.map((_,i)=>rank(i)).join('')
const runImg=actor(validFruit(load('fruit',0)),'run')
const actions={}
let game=null,frame,clock=null
function header(){
 const muted=soundPrefs.muted
 const sound='<button class="sound" aria-label="'+(muted?'הפעלת צלילים':'השתקה')+'" data-act="sound">'+icon(muted?'mute':'sound')+'</button>'
 const markButton='<button aria-label="סלאדוס, תפריט ראשי" class="mini" data-act="exit">'+mark+'<img src="brand.svg" alt=""></button>'
 const sub=$('#preferences,#net-setup,#locker,#alias-screen,#standings')
 const bar=$('header')
 bar.classList.toggle('sub-nav',!!sub)
 if(sub){
  const target=sub.id==='net-setup'?'netBack':sub.id==='standings'?'leaveBoard':sub.id==='preferences'?'exit':'homeLobby'
  const back=btn('חזרה ללובי',target,'back','back-menu')
  bar.innerHTML=markButton.replace('data-act="exit"','data-act="'+target+'"')+'<div class="tools">'+back+(sub.id==='preferences'?'':sound)+'</div>'
  return
 }
 if($('#hall'))bar.innerHTML=lobbyNews.homeBar()
 else bar.innerHTML=markButton+'<div class="tools">'+(!game?lobbyNews.controls():(game.done?'':btn('יציאה','exit','x','exit')))+sound+'</div>'
 lobbyNews.mounted()
}
function show(html,bg='var(--ice)',home=false){
 cancelAnimationFrame(frame);clock=null
 document.body.className=home?'home':''
 document.body.style.setProperty('--bg',bg)
 main.innerHTML=home?html:'<section class="panel">'+html+'</section>'
 header()
 footer.innerHTML=home?'<button class="crew-link" type="button" data-act="crews" aria-haspopup="dialog"><span>אדום נגד כחול</span></button><span id="population" title="שחקנים פעילים ב־50 השניות האחרונות">בודקים חיבור…</span>':''
 activeViewport.refresh()
 scorePlayer.scene(!!$('#entry,.starting,.display-room'))
 window.scrollTo(0,0)
}
function home(){
 document.title='SALADOS • סלאדוס'
 game=null
 const logo='<img class="wordmark" src="brand.svg" alt="SALADOS" width="740" height="192">'
 const replay=!matchMedia('(prefers-reduced-motion: reduce)').matches
 show(`<section id="hall" class="hero">
  <div class="art"><img src="runner.svg" alt="" width="730" height="670"></div>
  <div class="copy">
   <h1>${replay?'<button type="button" data-act="intro" aria-label="SALADOS · הפעלת הפתיח">'+logo+'</button>':logo}</h1>
   <div class="subtitle">כמה נדיר הראש שלך?</div>
   <p>${ROUND_SECONDS} שניות לשאלה. ככל שהתשובה נדירה יותר, רצים רחוק יותר.</p>
   <div class="actions">
    ${btn('ראש בראש','seek','play')}
    ${btn('משחק עם חברים','multi','friends','btn alt')}
   </div>
   ${btn('יש לי קוד חדר','joinCode','keypad','code-link')}
  </div>
 </section>`,'#ffffff',true)
 if(typeof startHall==='function')startHall()
}
function modal(title,content){
 const dismiss=content.includes('class="cast-close"')?'':'<button class="modal-return" data-act="close" aria-label="סגירת החלון">'+icon('x')+'</button>'
 dialog.innerHTML='<div class="modal-heading"><h2 id="heading">'+title+'</h2>'+dismiss+'</div>'+content
 if(!dialog.open)dialog.showModal()
 // A closed dialog has no scroll box. Reset after showModal and its focus step.
 const heading=dialog.querySelector('#heading')
 if(dialog.querySelector('.rules,#salados-news')){
  heading.tabIndex=-1;heading.focus({preventScroll:true})
  requestAnimationFrame(()=>{if(dialog.open&&heading.isConnected)dialog.scrollTop=0})
 }
 dialog.scrollTop=0
}
actions.updates=()=>lobbyNews.open()
actions.spark=()=>dailySpark.open()
actions.intro=()=>{play([285,395,550],.09,'clicks');launchSalados()}
actions.rules=()=>modal('איך משחקים?','<div class="rules"><p><b>ראש בראש אונליין.</b> המשחק מחפש יריב אמיתי. אחרי 10 שניות בלי התאמה אפשר להמשיך לחכות, לעבור לחידה היומית או לשחק מול המחשב במשחק ידידותי מחוץ לטבלה. המחשב משלב תשובות קודמות של שחקנים עם תשובות מהמאגר. בפער של יותר מ־150 נקודות, המחשב מקל כשאתם בפיגור ומעלה את הקושי כשאתם מובילים. המשחק נותן עדיפות לשאלות שלא ראיתם לאחרונה. הכינוי שבחרתם יופיע מול היריב ובמשחק מדורג גם בטבלה הציבורית. משחקים שבע שאלות, גם אם שניכם כתבתם את אותה התשובה. אחרי חמש שניות על המסלול עוברים אוטומטית לשאלה הבאה, גם בחדר עם חברים.</p><p><b>'+ROUND_SECONDS+' שניות לכל שאלה במרוץ.</b> התשובה המתאימה הראשונה ננעלת מיד. אם המילה לא מתאימה, אפשר לנסות שוב כל עוד נשאר זמן. כשמופיעה הצעה, רק אישור שלכם ישלח את הנוסח המוצע. אם בדיקת תשובה נקטעת, המשחק מנסה שוב פעם אחת ושומר את זמן השליחה המקורי. תשובה באנגלית שאינה במילון נספרת עד RARE. אפשר גם להשאיר תשובה תקפה או לערוך אותה. השעון ממשיך לרוץ.</p><p><b>על מה פחות אנשים יחשבו?</b> ב״משהו בצבע כתום״ גם גזר וגם גלגל הצלה מתאימים. גלגל הצלה נדיר יותר בשאלה הזאת ולכן שווה יותר נקודות.</p><p><b>איך נקבעת הדרגה?</b> לפי החלק מהשחקנים שנותנים את אותה תשובה בשאלה הזאת: COMMON לפחות '+rarityFloors[0]+'%, UNCOMMON מ־'+rarityFloors[1]+'%, RARE מ־'+rarityFloors[2]+'%, EPIC מ־'+rarityFloors[3]+'%, LEGENDARY מ־'+String(rarityFloors[4]).replace('.',',')+'% ו־ULTIMATE פחות מזה. כתיב אחר, יחיד ורבים או שם הקטגוריה (״הר מירון״ בשאלה על הרים) הם אותה תשובה. תיאור שמוסיפים לתשובה, כמו צבע, גודל או ייעוד (״בצל לבן״), מעלה עד '+(qualifierReach===2?'שתי':qualifierReach)+' דרגות מעליה, ושם של סוג אחר (״דוב קוטב״) נשאר בדרגה שלו. רעיון שאינו במאגר נבדק לפי אותם כללים. אחרי מספיק משחקים, תשובה שרבים בוחרים יורדת, ותשובה שנבחרת לעיתים רחוקות עולה דרגה אחת לכל היותר.</p><p><b>כל דרגה שווה עוד 100 נקודות.</b> מקבלים 100 נקודות על COMMON ועד 600 על ULTIMATE, ועוד עד 50 נקודות על מהירות. כל נקודה מקדמת אתכם מטר אחד. המרחק מצטבר משאלה לשאלה. על המסלול רצים איתכם עד שני יריבים קרובים. הדירוג כולל את כל המשתתפים. לחצו על שם בטבלה כדי לבדוק את התוצאה שלו. האפקטים מסמנים את הדרגה בלבד.</p><p><b>הניצוץ היומי.</b> לחצו על הנורה בלובי כדי לנסות את החידה של היום. מרגע חשיפת החידה יש 30 שניות לנעילת תשובה אחת. יציאה, רענון או תום הזמן בלי תשובה פוסלים את הניסיון היומי. בתפריט תחת ״מה חדש״ אפשר להפעיל תזכורת יומית.</p><p><b>אדום נגד כחול.</b> בכל יום משובצים לצבע. צברו נקודות במרוצי מילים עד חצות בישראל. אם הצבע שלכם ניצח ותרמתם נקודות, תקבלו ניצחון קבוצתי במחסן.</p><p><b>טבלת המובילים.</b> נספרים רק משחקי ראש בראש שהסתיימו מול יריב אקראי. השיא היומי והסכום היומי מתאפסים בחצות בישראל. שיא כל הזמנים הוא התוצאה הטובה ביותר במשחק אחד. משחקים חוזרים הם ידידותיים.</p><p><b>עם חברים</b> עד 20 משתתפים במרוץ, עד 10 בקבוצות ובכדור אחרון. כל אחד משחק מהמכשיר שלו. המארח שולח קוד או קישור. הדרגות בחדרים מתעדכנות לפי שכיחות של תשובות נכונות במשחקים קודמים. במצב כפילויות, כל מי ששלח את אותה תשובה מקבל אפס בסיבוב הזה. הניקוד המצטבר קובע מי מנצח.</p><p><b>כדור אחרון.</b> בחדר עם חברים הכדור עובר פעם אחת לכל שחקן בסדר אקראי. רק מי שקיבל את הכדור בוחר תשובה. טעות או סוף הזמן מובילים להדחה. בכל סבב יורדת שנייה, מ־10 עד 5. מי שנשאר אחרון מנצח.</p><p><b>ניסיון אישי.</b> בסיום משחק מקבלים 10 נקודות ניסיון לכל דרגה של תשובה שזכתה בניקוד. בכל 500 עולים רמה. הרמה נשמרת במכשיר ואינה משנה את הניקוד.</p></div><div class="levels">'+tape+'</div>'+btn('הבנתי','close','check')+'<br>'+btn('תשובות לשאלות ששיחקתם','dictionary','','link'))
actions.sound=()=>{
 adjustSound('muted',!soundPrefs.muted)
 const button=$('header .sound')
 if(button){
  const muted=soundPrefs.muted,label=muted?'הפעלת צלילים':'השתקה'
  button.setAttribute('aria-label',label)
  button.innerHTML=icon(muted?'mute':'sound')+(button.closest('.lobby-menu')?label:'')
 }
 play([420,630],.08,'clicks')
}
actions.exit=()=>{
 if($('#preferences'))return leaveSettings()
 if($('#seeking'))return actions.cancelSeek()
 if(game?.online)return onlineExit()
 home()
}
actions.close=()=>{
 if(dailySpark.running())return
 dialog.close();main.style.visibility=''
 if(clock?.pause){clock.end+=performance.now()-clock.pause;clock.pause=0;tick();$('#entry')?.focus({preventScroll:true})}
}
dialog.addEventListener('cancel',e=>{e.preventDefault();actions.close()})
const laneTag=(id,tone,look)=>'<span class="lane-tag" style="--lane:'+validTone(tone)+'deg">'+portrait(id,'',look)+'</span>'
const labelName=(v)=>'<bdi>'+esc(v||'אורח')+'</bdi>'
let onlineName=load('public-name','')
if(!validAlias(onlineName))onlineName=''
let kitPoints=Math.max(0,Number(load('career',0))||0)
let crewWinsCount=Math.max(0,Number(load('crew-wins',0))||0)
const initialKit=allowedLook(load('fruit',0),load('look',0),kitPoints,crewWinsCount)
let soloFruit=initialKit.fruit,draftFruit=soloFruit,soloLook=initialKit.look
actions.fruitPage=showFruitPage
actions.pick=i=>{if(unlockAt[0][i]>kitPoints)return flagNotice(cast[i][0]+' · חסרות '+racePoints(unlockAt[0][i]-kitPoints)+' נקודות');draftFruit=validFruit(i);refreshFruit();play([360+32*i,535+19*i],.06,'clicks')}
actions.audition=()=>audition()
actions.pose=i=>{audition(i);dialog.querySelector('[aria-pressed=true]').focus({preventScroll:true});if(i===5)play([440,664,880,1320],.08)}
let soloName=cleanName(load('player','')),soloTone=validTone(load('tone',0))
let draftName=soloName,draftTone=soloTone
const dice='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 3H21V22H2Z"/><path d="M6 7H8M15 7H17M10.5 12.5H12.5M6 18H8M15 18H17" stroke-width="3.3"/></svg>'
function nameSlot(i=0){
 const prompt='שם או כינוי',target='',current=draftName
 return '<div class="name-slot"><button data-act="audition" class="skin-btn" title="אנימציות" aria-label="צפייה באנימציות">'+portrait(draftFruit,'',soloLook)+'</button><input class="player" inputmode="text" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="14" enterkeyhint="done" value="'+esc(current||'')+'" aria-label="'+prompt+'" placeholder="'+prompt+'"><button type="button" class="dice" aria-label="הגרלת כינוי'+target+'" title="הגרלת כינוי" data-act="nick:'+i+'">'+dice+'</button></div>'
}
function readNames(){if($('.player'))draftName=cleanName($('.player').value)}
main.addEventListener('input',e=>{
 if(!e.target.matches('.player'))return
 readNames();$('#err').textContent=''
 document.querySelectorAll('.player').forEach(el=>el.removeAttribute('aria-invalid'))
})
main.addEventListener('keydown',e=>{
 if(!e.target.matches('.player')||e.key!=='Enter'||e.isComposing)return
 e.preventDefault()
 const names=[...document.querySelectorAll('.player')],next=names[names.indexOf(e.target)+1]
 if(next)next.focus({preventScroll:true})
 else if($('#locker')){e.target.blur();actions.saveKit()}
 else if($('#alias-screen')){e.target.blur();actions.keepAlias()}
 else{e.target.blur();if($('#net-setup')){if($('#room-code')&&$('#room-code').value.length!==6)$('#room-code').focus({preventScroll:true});else actions.netGo()}}
})
actions.nick=i=>{
 readNames()
 const names=[draftName].map(nameKey)
 const el=document.querySelectorAll('.player')[i]
 el.value=shuffle(nicknames).find(s=>!names.includes(nameKey(s)))
 el.dispatchEvent(new Event('input',{bubbles:true}))
 play([440,750],.08,'clicks')
}
const modeName={history:'עתיק ונדיר',old:'הכי עתיק',new:'הכי מודרני',rare:'הכי נדיר'}
function questionLane(){
 const me=mySeat(net.state),group=shownPlayers(net.state)
 const place=1+group.filter(p=>p.total>me.total).length
 const label=net.state.number===1?'על קו הזינוק':'מקום '+place+' מתוך '+group.length
 return '<div class="question-lane">'+actor(me.fruit,'run','lane-fruit',me.tone,me.look)+'<div class="lane-score">'+label+'<strong>'+racePoints(me.total)+' נק׳</strong></div></div>'
}
function begin(){
 const {topic,who,players,i,durationMs}=game
 show('<div class="meta"><button class="compact-exit" aria-label="יציאה" data-act="exit">'+icon('x')+'</button><b class="identity">'+actor(game.fruits[who],'idle','badge',game.skins[who],game.looks?.[who])+(game.teams?teamMark(game.teams[who]):'')+players[who]+'</b><span class="question-count" dir="ltr">'+(i+1)+' / '+game.limitLabel+'</span><div class="timer" dir="ltr"><span id="sec">'+(durationMs/1000).toFixed(1)+'</span>s</div></div><div class="line"><div></div></div>'+questionLane()+tag(modeName[topic.mode])+'<h1>'+esc(topic.main||topic.prompt)+(topic.rule?'<small class="prompt-note">('+esc(topic.rule)+')</small>':'')+'</h1><form autocomplete="off"><input id="entry" lang="he" autocomplete="off" autocorrect="off" inputmode="text" enterkeyhint="send" autocapitalize="off" aria-label="התשובה שלך" placeholder="מקלידים תשובה..." maxlength="50" spellcheck="false"><button aria-label="שליחה">'+icon('check')+'</button></form><div class="status" role="status" id="status">התשובה הנכונה הראשונה ננעלת</div>','#fffdf1')
 $('form').addEventListener('submit',e=>{e.preventDefault();submit()})
 $('#entry').addEventListener('compositionstart',()=>{if(clock)clock.composing=true})
 $('#entry').addEventListener('compositionend',()=>{if(clock)clock.composing=false})
 $('#entry').focus({preventScroll:true})
 activeViewport.queue()
 clock={end:performance.now()+onlineRemaining(),prev:durationMs/1000};tick()
}
function tick(){
 if(!clock||clock.pause)return
 const t=Math.max(0,clock.end-performance.now()),sec=Math.ceil(t/1000)
 $('#sec').textContent=(Math.ceil(t/100)/10).toFixed(1)
 $('.line div').style.transform='scaleX('+Math.min(1,t/game.durationMs)+')'
 if(sec!==clock.prev){clock.prev=sec;if(sec<=4){scorePlayer.hush();$('.line').classList.add('hot');if(sec)play([260],.08,'countdown')}}
 if(!t)return finish()
 frame=requestAnimationFrame(tick)
}
function tryAgain(message,guess=null){
 if(!clock||!$('#entry'))return
 clock.locked=false
 const field=$('#entry'),status=$('#status')
 field.disabled=false;$('form button').disabled=false
 status.innerHTML=actor(game.fruits[game.who],'wrong','miss',0,game.looks?.[game.who])+'<span>'+esc(message)+'</span>'
 status.className='status retry'
 if(guess){
  const original=field.value,round=clock
  status.className='status clarify'
  status.innerHTML='<span>האם התכוונת ל״<bdi>'+esc(guess.word)+'</bdi>״?</span><div class="answer-choice"><button class="send-fix" type="button">כן, לשלוח</button><button class="decline-fix" type="button">'+(guess.keep?'לא, לשלוח כמו שכתבתי':'לא, לערוך')+'</button></div>'
  const yes=status.querySelector('.send-fix'),no=status.querySelector('.decline-fix')
  let used=false
  const current=()=>!used&&round===clock&&!clock.locked&&!clock.composing&&field.isConnected&&field.value===original&&performance.now()<clock.end
  function choose(change){
   if(!current())return
   used=true
   if(!change&&!guess.keep){
    field.oninput();field.focus({preventScroll:true});field.select()
    return
   }
   field.oninput=null
   if(change)field.value=guess.word
   submit(true)
  }
  yes.onpointerdown=no.onpointerdown=e=>e.preventDefault()
  yes.onclick=()=>choose(true)
  no.onclick=()=>choose(false)
 }
 field.focus({preventScroll:true});field.select()
 field.oninput=()=>{status.textContent='התשובה הנכונה הראשונה ננעלת';status.className='status';field.oninput=null}
 if(!guess)play([200,135])
}
function submit(confirmed=false){
 if(!clock||clock.pause||clock.locked||clock.composing)return
 const t=Math.max(0,clock.end-performance.now())
 if(!t)return finish()
 const field=$('#entry'),word=field.value.trim()
 if(!word)return
 // Only the server has the answer list. It locks a match or replies with a
 // retry note, a spelling suggestion or a question about a short word.
 // The field keeps focus so a retry doesn't close the keyboard.
 field.oninput=null
 clock.locked=true
 $('form button').disabled=true
 return onlineAnswer(word,confirmed)
}
function finish(){onlineTimeout()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const [action,value]=b.dataset.act.split(':')
 if(action!=='sound'&&!b.closest('#preferences'))play([320],.08,'clicks')
 actions[action]?.(Number(value))
})
function race(){
 game.log.push({topic:game.topic,results:game.onlineResults})
 showClimb(net.state)
}
function tierReason(topic,a){
 if(a?.checkFailed)return esc(a.word)
 if(a?.englishCap)return 'תשובה באנגלית שאינה במילון מקבלת עד דרגת RARE'
 if(!a?.score)return a?.cancelled?.length?'תשובה זהה הופיעה פעמיים בחדר עם פסילת כפילויות':'הזמן נגמר לפני שננעלה תשובה'
 if(topic.mode==='history')return 'הדרגה משלבת נדירות ותקופה. בונוס הוותק מחושב בנפרד.'
 if(topic.type==='T')return topic.mode==='old'?'ככל שהתשובה עתיקה יותר הדרגה עולה':'ככל שהתשובה חדשה יותר הדרגה עולה'
 const share=rarityRange(a.rank)
 if(a.shift)return a.shift>0?'התשובה עלתה דרגה כי שחקנים בחרו בה לעיתים רחוקות בשאלה הזאת. '+share:'התשובה ירדה כי שחקנים רבים בחרו בה בשאלה הזאת. '+share
 if(a.judged)return 'התשובה נבדקה לפי משמעותה. '+share
 if(a.derived)return 'הצירוף מקבל את הדרגה של המרכיב הנפוץ שבו. '+share
 return share
}
// The rarity law in the player's words: the share of players who give it.
function rarityRange(i){
 const f=rarityFloors,pct=n=>String(n).replace('.',',')+'%'
 return i===0?'לפחות '+pct(f[0])+' מהשחקנים צפויים לתת את התשובה הזאת':
  i===5?'פחות מ־'+pct(f[4])+' מהשחקנים צפויים לתת את התשובה הזאת':
  'בין '+pct(f[i])+' ל־'+pct(f[i-1])+' מהשחקנים צפויים לתת את התשובה הזאת'
}
actions.ladder=()=>{
 const {topic,results}=game.log.at(-1)
 const mine=!net.display&&results[game.who],focus=mine||results.slice().sort((a,b)=>b.score-a.score)[0]
 // The server adds examples per tier only after the reveal.
 const bands=topic.ladder||[]
 const total=bands.reduce((n,band)=>n+band.size,0)
 const count=focus.score&&focus.listed&&topic.type==='R'&&bands[focus.rank]
  ?'<small class="tier-share">בדרגה הזאת '+bands[focus.rank].size+' מתוך '+total+' תשובות במאגר של השאלה</small>':''
 // Earlier rounds of this question, sent by the server with the reveal.
 const share=focus.score&&focus.share,of=Number(share?.of),pct=Number(share?.pct)
 const often=Number.isInteger(of)&&of>=100&&Number.isInteger(pct)&&pct>=0&&pct<=100
  ?'<small class="tier-share">שכיחות התשובה מתוך <bdi dir="ltr">'+of.toLocaleString('en-US')+'</bdi> תשובות קודמות · '+(pct?'<bdi dir="ltr">'+pct+'%</bdi>':'פחות מ־<bdi dir="ltr">1%</bdi>')+'</small>':''
 const sample=ranks.map((_,i)=>{
  const picked=focus.rank===i
  // A band can be empty: the law never fills it with a weaker example.
  const answer=picked?focus.word:bands[i]?.examples[0]||'—'
  return '<div class="rung '+(picked?'picked':'')+'"><b>'+(picked?icon('trophy')+' ':'')+esc(answer)+'</b>'+rank(i)+'<b>'+racePoints(100*(i+1))+'</b></div>'
 }).reverse().join('')
 const summary=focus.score?'<b>'+esc(focus.word)+' · '+racePoints(focus.score)+' נק׳</b><br>'+racePoints(100*(focus.rank+1))+' בסיס'+(topic.mode==='history'?' + '+racePoints(focus.ageBonus)+' ותק':'')+' + '+racePoints(focus.speed)+' מהירות<br>':''
 const all=revealedSheets().some(sheet=>sheet.id===topic.id)?btn('כל התשובות לשאלה','sheet','','link'):''
 modal('סולם הדרגות','<p>'+esc(topic.prompt)+'</p><p>'+summary+tierReason(topic,focus)+count+often+'</p><div class="ladder">'+sample+'</div><p>'+modeName[topic.mode]+' · דוגמה מכל דרגה</p>'+btn('חזרה למרוץ','close','check')+all)
}
actions.sheet=()=>openDictionary(game?.log.at(-1)?.topic.id||'')
function burst(){
 for(let i=0;i<28;i++){
  const b=document.createElement('i');b.className='burst'
  b.style.background=[...colors,'#141311'][rand(7)]
  const left=i%2,dx=(left?1:-1)*(15+rand(65))
  b.style.left=left?'0':'100%';document.body.append(b)
  const a=b.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*.6+'vw,-'+(25+rand(42))+'vh) rotate(390deg)',offset:.42},{transform:'translate('+dx+'vw,40vh) rotate(760deg)'}],{duration:940+rand(660),delay:rand(140)})
  a.onfinish=()=>b.remove()
 }
}
installSettings()
scorePlayer.install()
if(!openSettingsRoute())home()
// A question's answer list reaches the browser only after its reveal in a
// room. Keep the latest lists so players can look back at what they played.
function revealedSheets(){
 const list=load('revealed-v1',[])
 return Array.isArray(list)?list.filter(sheet=>typeof sheet?.id==='string'&&typeof sheet.prompt==='string'&&Array.isArray(sheet.rows)&&sheet.rows.length===6):[]
}
function keepSheet(sheet){
 if(typeof sheet?.id!=='string'||!Array.isArray(sheet.rows))return
 const list=[...revealedSheets().filter(s=>s.id!==sheet.id),sheet].slice(-40)
 while(list.length>1&&JSON.stringify(list).length>400000)list.shift()
 save('revealed-v1',list)
}
function sheetEntries(sheet){
 const forms=sheet.forms&&typeof sheet.forms==='object'?sheet.forms:{}
 return sheet.rows.flatMap((row,i)=>Array.isArray(row)?row.filter(w=>typeof w==='string').map(word=>{
  const all=[word,...(Array.isArray(forms[word])?forms[word]:[])]
  return {word,i,key:normalize(word),forms:all,keys:all.map(normalize)}
 }):[])
}
actions.dictionary=()=>openDictionary('')
function openDictionary(focusId){
 const topics=revealedSheets().reverse().map(sheet=>({...sheet,entries:sheetEntries(sheet)}))
 if(!topics.length)return modal('מאגר התשובות','<div class="lookup"><p>אחרי כל שאלה במרוץ אפשר לעיין כאן בכל התשובות שלה.</p></div>'+btn('סגירה','close','check'))
 const total=new Set(topics.flatMap(t=>t.entries.map(e=>t.id+' '+e.key))).size
 modal('מאגר התשובות','<div class="lookup"><p>'+(total===1?'תשובה אחת':total.toLocaleString('en-US')+' תשובות')+' · '+(topics.length===1?'שאלה אחת ששיחקתם':topics.length.toLocaleString('en-US')+' שאלות ששיחקתם')+'</p><input id="lookup" type="search" maxlength="50" aria-label="חיפוש תשובה" autocomplete="off" placeholder="חיפוש תשובה"><select id="scope" aria-label="בחירת שאלה"><option value="">כל השאלות ששיחקתם</option>'+topics.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.prompt)+'</option>').join('')+'</select><div class="findings" aria-live="polite"></div><p class="note"></p></div>'+btn('סגירה','close','check'))
 const input=$('#lookup'),scope=$('#scope'),out=$('.findings')
 if(topics.some(t=>t.id===focusId))scope.value=focusId
 let limit=20
 function refresh(){
  const q=input.value.trim(),k=normalize(q)
  const scoped=topics.filter(t=>!scope.value||scope.value===t.id)
  const exact=[],related=[]
  if(!q&&!scope.value){
   out.innerHTML=''
   $('.lookup .note').textContent='בחרו שאלה לעיון בכל התשובות שלה, או חפשו מילה כדי להשוות בין השאלות.'
   return
  }
  for(const t of scoped){
   if(!q){for(const e of t.entries)related.push([t,e]);continue}
   for(const e of t.entries){
    if(k&&e.keys.includes(k))exact.push([t,e])
    else if(k&&e.keys.some(key=>key.includes(k)))related.push([t,e])
   }
  }
  const render=([t,e])=>'<article><div><b>'+esc(e.word)+'</b>'+(scope.value?'':'<small>'+esc(t.prompt)+'</small>')+(e.forms.length>1?'<small>גם '+e.forms.slice(1).map(esc).join(' · ')+'</small>':'')+'</div><div>'+(t.type==='T'?'<small>עתיק · '+racePoints(100*(6-e.i))+'</small>'+rank(5-e.i)+'<small>מודרני</small>':'')+rank(e.i)+'<small>'+(t.type==='T'?'בסיס למודרני ':'בסיס ')+racePoints(100*(e.i+1))+'</small></div></article>'
  const shown=related.slice(0,limit)
  out.innerHTML=(q?'<h3>'+(exact.length===1?'התאמה בשאלה אחת':exact.length?'התאמה ב־'+exact.length+' שאלות':'אין התאמה ישירה')+'</h3>':'')+exact.map(render).join('')+(related.length?'<h3>'+(q?'תשובות קרובות':'תשובות בשאלה')+' · '+related.length+'</h3>':'')+shown.map(render).join('')+(shown.length<related.length?'<button class="link more">עוד תשובות</button>':'')
  if(q&&!exact.length&&k.length>=4){
   const near=new Set()
   for(const t of scoped)for(const e of t.entries)if(e.keys.some(key=>key.length>=4&&oneEdit(k,key)))near.add(e.word)
   if(near.size===1){
    const word=[...near][0]
    out.insertAdjacentHTML('afterbegin','<button class="send-fix" type="button">חיפוש ״'+esc(word)+'״ במקום?</button>')
    out.querySelector('.send-fix').onclick=()=>{input.value=word;limit=20;refresh()}
   }
  }
  const more=out.querySelector('.more')
  if(more)more.onclick=()=>{limit+=30;refresh()}
  $('.lookup .note').textContent='אלה דרגות הבסיס לכל שאלה. אחרי שיצטברו מספיק תשובות, השכיחות במשחקים יכולה להעלות או להוריד את הדירוג בדרגה אחת.'
 }
 let lookupTimer
 scope.onchange=()=>{limit=20;clearTimeout(lookupTimer);refresh()}
 input.oninput=()=>{limit=20;clearTimeout(lookupTimer);lookupTimer=setTimeout(()=>{if(input.isConnected)refresh()},125)}
 refresh()
 dialog.scrollTop=0
}
