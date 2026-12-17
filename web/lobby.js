// Lobby controls are mounted again after navigation and when sound is toggled.
const lobbyNews=(()=>{
 const issue='2026-12-17-categories'
 const mark=(kind,label,art)=>'<button class="news-icon '+kind+'" type="button" data-act="'+kind+'" title="'+label+'" aria-label="'+label+'" aria-haspopup="dialog"><svg viewBox="0 0 44 44" aria-hidden="true" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round">'+art+'</svg></button>'
 function controls(){
  const help=mark('rules','איך משחקים?','<circle cx="22" cy="23" r="16.8" fill="#141311"/><circle cx="20.5" cy="20.5" r="16.8" fill="#fffdf1"/><path d="M15 16c0-7 12-7 11.7-.6-.2 4.4-6.4 4.1-6.4 8.2" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="20.3" cy="29" r="2.3" stroke="none" fill="currentColor"/>')
  const news=mark('updates','מה חדש בסלאדוס?','<path fill="#141311" d="M7 9 39 6 41 35 27 36 18 42 17 37 9 38Z"/><path fill="#ff97ad" d="M4 6 36 4 38 32 24 33 15 39 14 34 6 35Z"/><path fill="#141311" stroke="none" d="m17 10 7-.6-1 13-4 .3Z"/><circle cx="21.5" cy="27" r="2.5" stroke="none" fill="currentColor"/>')
  return help+news
 }
 const today=()=>new Date(localDay()*86400000).toISOString().slice(0,10)
 let checked='',seen='',pending='',hideTimer,showTimer
 function hide(){
  clearTimeout(showTimer);clearTimeout(hideTimer)
  $('#spark-invite')?.remove()
 }
 function syncLamp(day,played){
  $('.spark-lamp')?.classList.toggle('played',played)
  if(played){save('spark-done',day);hide()}
 }
 function invite(day){
  if(!$('#hall')||!$('.spark-lamp')||dialog.open||document.hidden||location.hash==='#daily'||day!==today()||seen===day||load('spark-done','')===day||load('spark-dismissed','')===day)return
  if($('#splash')){showTimer=setTimeout(()=>invite(day),250);return}
  const lamp=$('.spark-lamp')
  if(lamp.getBoundingClientRect().bottom<=0)return
  seen=day
  const tip=document.createElement('aside')
  tip.id='spark-invite';tip.setAttribute('aria-label','הזמנה לחידה היומית')
  tip.innerHTML='<button type="button" class="spark-try" data-act="spark"><strong>עוד לא ניסיתם את החידה של היום!</strong><span>בואו לגלות כמה יחשבו כמוכם</span></button><button type="button" class="spark-hide" aria-label="סגירת התזכורת להיום">'+icon('x')+'</button>'
  lamp.after(tip)
  const close=()=>{
   const focused=tip.contains(document.activeElement)
   save('spark-dismissed',day);hide()
   if(focused)lamp.focus({preventScroll:true})
  }
  tip.querySelector('.spark-hide').onclick=close
  const schedule=()=>{clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(!tip.contains(document.activeElement))hide()},10000)}
  tip.onpointerenter=tip.onfocusin=()=>clearTimeout(hideTimer)
  tip.onpointerleave=tip.onfocusout=schedule
  schedule()
 }
 async function check(){
  if(!$('#hall')||document.hidden||location.hash==='#daily'||new URLSearchParams(location.search).has('room'))return
  const day=today()
  if(day===checked||day===pending)return
  if(checked&&checked!==day)hide()
  pending=day
  try{
   const status=await roomRequest({action:'sparkStatus',token:playerKey()})
   if(status.day!==today())return
   checked=status.day
   syncLamp(checked,status.played||load('spark-done','')===checked)
   dailyAlerts.refresh()
   if(!status.played){clearTimeout(showTimer);showTimer=setTimeout(()=>invite(status.day),380)}
  }catch{
   // Failed lookups must never tell players they missed a puzzle.
  }finally{if(pending===day)pending=''}
 }
 function mounted(){
  const badge=$('header .updates')
  if(badge&&load('news-seen','')!==issue)badge.classList.add('unread')
 }
 function open(){
  hide()
  save('news-seen',issue)
  $('header .updates')?.classList.remove('unread')
  modal('מה חדש בסלאדוס?',`<section id="salados-news">
   <div class="news-date"><time datetime="2026-12-17">17 בדצמבר 2026</time></div>
   <div class="news-change"><h3>שאלות קצרות, תשובות מפתיעות</h3><p>מקצוע בבית ספר, משהו בצבע כתום, כלי נשק עתיק (לא חם). בכל שאלה מחפשים תשובה שמתאימה בול ושרק מעטים יחשבו עליה.</p></div>
   <div class="news-feature"><h3>הניצוץ היומי</h3><p>חידה אחת ביום וניסיון אחד לפתור אותה. אחרי שתענו תגלו כמה שחקנים חשבו בדיוק כמוכם.</p>
   <button type="button" data-act="spark" class="news-play">${load('spark-done','')===today()?'לתוצאות של היום':'לחידה של היום'}</button></div>
   <div class="reminder-slot"></div>
   <div class="news-change"><h3>חציל או סלט חצילים?</h3><p>שתי התשובות מתאימות לחומוס וכל אחת נספרת בנפרד. גם רעיון חדש יכול להגיע עד ULTIMATE. אם יש הצעה לשנות את התשובה, הבחירה בידיכם.</p></div>
   <div class="news-change"><h3>נקודה לכל מטר</h3><p>חזרנו לניקוד של 100 עד 600 נקודות ועוד בונוס של עד 50. השיאים, הדירוג והפריטים שפתחתם נשמרו.</p></div>
   <div class="news-change"><h3>גם תשובות מפתיעות מקבלות הזדמנות</h3><p>במרוץ נבדוק את המילה ששלחתם לפני שנציע תיקון. אם הבדיקה מתעכבת, בונוס המהירות עדיין נקבע לפי רגע השליחה.</p></div>
   <div class="news-change"><h3>יותר דרכים לענות</h3><p>הרחבנו את המילון בבאולינג, במסיבת יום ההולדת וביער האגדות. גם ״דלעת״ יכולה לקחת אתכם לצד השני של היער.</p></div>
  </section>`)
  dailyAlerts.mount($('#salados-news .reminder-slot'))
 }
 window.addEventListener('storage',e=>{
  if(e.key==='salados-spark-done'&&load('spark-done','')===today())syncLamp(today(),true)
  if(e.key==='salados-spark-dismissed'&&load('spark-dismissed','')===today())hide()
  if(e.key==='salados-news-seen'&&load('news-seen','')===issue)$('header .updates')?.classList.remove('unread')
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#spark-invite')&&!dialog.open)$('#spark-invite .spark-hide').click()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
 window.addEventListener('pageshow',check)
 window.addEventListener('online',check)
 setInterval(check,30000)
 return {controls,open,hide,mounted,check,syncLamp}
})()

const dailyAlerts=(()=>{
 const capable=()=>isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone
 const appleMobile=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const request=(action,extra={})=>roomRequest({action,token:playerKey(),...extra})
 const bell='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20q3 4 6 0M12 2v2M4 17h16l-2-4v-3a6 6 0 0 0-12 0v3z"/></svg>'
 const decode=key=>Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0))
 let busy=false
 async function stop(subscription){
  await request('pushOff')
  save('daily-alert',false)
  await subscription?.unsubscribe().catch(()=>{})
 }
 // Renew only an existing enrollment. Never prompt or re-subscribe on load.
 async function refresh(){
  if(!load('daily-alert',false)||!capable()||busy||window.top!==window)return
  try{
   const reg=await navigator.serviceWorker.getRegistration('/')
   const sub=await reg?.pushManager?.getSubscription()
   if(Notification.permission==='denied'){await stop(sub);return}
   if(sub&&Notification.permission==='granted')await request('pushInfo',{endpoint:sub.endpoint})
  }catch{} // Enrollment can still be managed from the updates panel.
 }
 async function clear(){
  if(busy)throw Error('busy')
  if(!('serviceWorker' in navigator))return
  const reg=await navigator.serviceWorker.getRegistration('/')
  const sub=await reg?.pushManager?.getSubscription()
  if(sub||load('daily-alert',false))await stop(sub)
 }
 async function mount(el){
  if(!el)return
  el.innerHTML='<h3>'+bell+'תזכורת יומית</h3><p role="status"></p><button type="button" hidden></button>'
  const info=el.querySelector('p'),toggle=el.querySelector('button')
  function state(text,label,handler){
   if(!el.isConnected)return
   info.textContent=text
   toggle.hidden=!label;toggle.disabled=false;toggle.onclick=handler||null
   toggle.textContent=label||''
  }
  if(appleMobile()&&!standalone())return state('באייפון ובאייפד הוסיפו את סלאדוס למסך הבית דרך תפריט השיתוף. פתחו משם את המשחק ולחצו על סימן הקריאה להפעלת התזכורת.')
  if(!capable())return state('הדפדפן הזה לא תומך בהתראות. החידה מחכה לכם בנורה בכל יום.')
  if(window.top!==window)return state('כדי להפעיל תזכורת, פתחו את המשחק בחלון נפרד.')
  const blocked='ההתראות חסומות. אפשר לאפשר אותן בהגדרות המכשיר או הדפדפן ולחזור לכאן.'
  const retry=()=>mount(el)
  const failure=()=>state(Notification.permission==='denied'?blocked:'לא הצלחנו לעדכן את התזכורת. בדקו את החיבור ונסו שוב.','ניסיון נוסף',retry)
  if(Notification.permission==='denied'&&!load('daily-alert',false))return state(blocked)
  state('בודקים אם התזכורת פעילה…')
  try{
   await navigator.serviceWorker.register('/salados-sw.js',{scope:'/',updateViaCache:'none'})
   const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),8000))])
   let subscription=await registration.pushManager.getSubscription()
   const {key,enabled}=await request('pushInfo',{endpoint:subscription?.endpoint})
   const showOn=()=>state('התזכורת פעילה. נזכיר לכם ב־18:00 לפי שעון ישראל רק אם עוד לא עניתם.','כיבוי התזכורת',turnOff)
   async function turnOff(){
    if(busy)return
    busy=true;toggle.disabled=true
    try{await stop(subscription);subscription=null;state('התזכורת כבויה במכשיר הזה.','הפעלת תזכורת',turnOn)}
    catch{failure()}
    finally{busy=false}
   }
   async function turnOn(){
    if(busy)return
    busy=true;toggle.disabled=true;info.textContent='מחכים לאישור ההתראות…'
    try{
     // Subscribe inside the click so iOS can attribute the permission to the player.
     subscription=subscription||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(key)})
     await request('pushOn',{key,optIn:true,endpoint:subscription.endpoint})
     save('daily-alert',true);showOn()
    }catch(err){
     if(Notification.permission==='denied')state(blocked)
     else if(err.name==='NotAllowedError')state('לא ניתן אישור להתראות. אפשר להפעיל אותן בכל עת.','הפעלת תזכורת',turnOn)
     else failure()
    }finally{busy=false}
   }
   if(Notification.permission==='denied'){
    if(load('daily-alert',false))await stop(subscription)
    state(blocked)
   }else if(enabled){save('daily-alert',true);showOn()}
   else state('נזכיר לכם ב־18:00 לפי שעון ישראל, רק אם עוד לא עניתם על החידה.','הפעלת תזכורת',turnOn)
  }catch{failure()}
 }
 return {mount,clear,refresh}
})()
