// A public racing identity is independent of the secret per-room ticket.
let guestProfile=null
function playerKey(){
 if(guestProfile)return guestProfile
 const stored=load('racer-v1','')
 guestProfile=typeof stored==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(stored)?stored:crypto.randomUUID()
 save('racer-v1',guestProfile)
 return guestProfile
}
function editAlias(seek){
 if(game||pendingJoin)return
 draftFruit=soloFruit
 draftName=onlineName||nicknames[rand(nicknames.length)]
 show('<section id="alias-screen" data-seek="'+seek+'" class="net-box profile">'+tag('ראש בראש · 7 שאלות')+
  '<h1>איך יקראו לך במרוץ?</h1>'+castPicker()+
  '<div class="room-sheet"><label for="public-nick">כינוי ציבורי</label><div class="roster single">'+nameSlot()+'</div></div>'+
  '<p class="name-note">הכינוי והדמות יישמרו בדפדפן ויוצגו ליריב ובטבלת המובילים. בחרו כינוי בלי פרטים אישיים.</p>'+
  '<p id="err" class="err" role="alert"></p>'+btn(seek?'שמירה וחיפוש יריב':'שמירת הפרופיל','keepAlias',seek?'play':'check')+
  '<div>'+btn('חזרה ללובי','homeLobby','','join-shortcut')+'</div></section>')
 $('.player').id='public-nick'
 $('.player').setAttribute('aria-label','כינוי ציבורי')
 refreshFruit()
}
actions.homeLobby=()=>home()
actions.profile=openLocker
actions.keepAlias=()=>{
 const el=$('#alias-screen')
 if(!el)return
 readNames()
 if(!validAlias(draftName)){
  $('#err').textContent='2 עד 14 תווים, כולל אות ולכל היותר 4 ספרות'
  $('.player').setAttribute('aria-invalid','true')
  $('.player').focus({preventScroll:true})
  return
 }
 onlineName=draftName;soloFruit=draftFruit
 save('public-name',onlineName);save('fruit',soloFruit)
 if(el.dataset.seek==='true')actions.seek()
 else home()
}

const hallTabs=[['today','שיא היום'],['total','מצטבר היום'],['record','כל הזמנים']]
let hallChoice=0,hallVersion=0,hallData=null
const populationLabel=n=>n===1?'1 מחובר':fmtPoints(n)+' מחוברים'
function startHall(){
 renderKitButton()
 const box=$('#hall')
 if(!box||/^\d{6}$/.test(codeFromURL()))return
 box.innerHTML='<div class="league-title"><strong>'+icon('trophy')+' המובילים</strong><span id="population" title="שחקנים פעילים ב־50 השניות האחרונות">בודקים חיבור…</span></div>'+
  '<div id="queue-count" role="status"></div><div class="board-tabs" role="group" aria-label="סוג הדירוג">'+hallTabs.map((t,i)=>'<button data-act="switchTable:'+i+'" aria-pressed="'+(i===hallChoice)+'">'+t[1]+'</button>').join('')+'</div>'+
  '<div id="board-rows"><div class="empty-board">טוענים תוצאות…</div></div>'+
  '<div class="board-tail"><span id="my-position">ראש בראש · 7 שאלות</span><button data-act="seeBoard">לטבלה המלאה</button></div>'
 refreshHall()
}
function visibleRacers(data,limit){
 const row=p=>'<div class="league-entry'+(p.mine?' own':'')+'"><strong>'+p.place+'</strong>'+portrait(p.fruit,'',p.look)+'<span>'+labelName(p.nickname)+(p.mine?' · אני':'')+'</span><b>'+metres(p.score)+'</b></div>'
 if(!data.rows.length)return '<div class="empty-board"><b>קו הזינוק פנוי!</b><span>סיימו ראש בראש עם ניקוד כדי להופיע כאן</span></div>'
 const list=data.rows.slice(0,limit)
 return list.map(row).join('')+(limit===20&&data.mine&&!list.some(p=>p.mine)?'<div class="my-row">'+row(data.mine)+'</div>':'')
}
actions.switchTable=i=>{
 if(!$('#hall')||!hallTabs[i]||i===hallChoice)return
 hallChoice=i;hallData=null
 document.querySelectorAll('.board-tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'))
 $('#board-rows').innerHTML='<div class="empty-board">טוענים תוצאות…</div>'
 $('#my-position').textContent='ראש בראש · 7 שאלות'
 refreshHall()
}
actions.seeBoard=()=>{
 const when=hallChoice===2?'השיא האישי הגבוה ביותר במשחק אחד, מאז פתיחת הטבלה.':'היום מתחלף בחצות לפי שעון ישראל. '+(hallChoice===0?'כל שחקן מיוצג בתוצאה הגבוהה שלו במשחק אחד.':'כל הנקודות ממשחקים מלאים היום נספרות יחד.')
 modal(hallTabs[hallChoice][1],'<section class="league-detail"><p>'+when+' נספרים רק דו־קרבות מלאים מול יריב אקראי. בשוויון חולקים מקום.</p><div id="full-table">'+(hallData?visibleRacers(hallData,20):'טוענים תוצאות…')+'</div><p>עד 20 המובילים והמקום שלך · מחוברים הם מי שהיו פעילים ב־50 השניות האחרונות.</p></section>'+btn('חזרה ללובי','close','check'))
 refreshHall()
}
async function refreshHall(){
 if(document.hidden||net?.display||displayHash)return
 const hall=$('#hall'),ver=++hallVersion
 try{
  const d=await roomRequest({action:hall||$('#locker')||$('.pick-fruit')?'board':'pulse',token:playerKey(),mode:hallTabs[hallChoice][0]})
  if(hallVersion!==ver)return
  updateCareer(d.points)
  if(!hall?.isConnected)return
  hallData=d
  $('#population').textContent=populationLabel(d.online)
  const waiting=d.waitingCount||0
  $('#queue-count').textContent=waiting===0?'כרגע אין ממתינים לראש בראש':waiting===1?'שחקן אחד מחפש יריב עכשיו':fmtPoints(waiting)+' שחקנים מחפשים יריב'
  $('#queue-count').className=waiting?'queue-active':''
  $('#population').className='connected'
  $('#board-rows').innerHTML=visibleRacers(d,3)
  $('#my-position').textContent=d.mine?'מקום '+d.mine.place+' · '+metres(d.mine.score):hallChoice===2?'שיא במשחק אחד':'איפוס בחצות · ישראל'
  if(dialog.open&&$('#full-table'))$('#full-table').innerHTML=visibleRacers(d,20)
 }catch{
  if(!hall?.isConnected||hallVersion!==ver)return
  hallOffline()
  $('#board-rows').innerHTML='<div class="empty-board">אין חיבור לטבלה. מנסים שוב…</div>'
  if(dialog.open&&$('#full-table'))$('#full-table').textContent='הטבלה לא זמינה כרגע'
 }
}
function hallOffline(){
 if(!$('#population'))return
 $('#population').textContent='אין חיבור';$('#population').className=''
 $('#queue-count').textContent='ממתינים לחיבור מחדש';$('#queue-count').className=''
 $('#my-position').textContent='הנתונים אינם עדכניים'
}
window.addEventListener('offline',()=>{hallVersion++;hallOffline()})
window.addEventListener('pageshow',e=>{if(e.persisted)refreshHall()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHall()})
window.addEventListener('online',refreshHall)
// Refresh the public queue faster than the heartbeat. Avoid extra board
// requests when racing. The server deduplicates pulses across browser tabs.
setInterval(()=>{if($('#hall'))refreshHall()},7500)
setInterval(()=>{if(!$('#hall'))refreshHall()},18000)

function leavePodium(again){
 const current=net
 if(!current)return
 // Remove the invitation immediately when a player leaves, even while a poll is in progress.
 const {token,code}=current
 stopRoom()
 roomRequest({action:'leave',token,code}).catch(()=>{})
 if(again)actions.seek()
}
actions.newDuel=()=>leavePodium(true)
actions.duelHome=()=>leavePodium(false)
for(const act of ['offer','accept','decline','withdraw'])actions[act]=()=>command(act)
function duelFinal(r){
 const me=mySeat(r),other=r.players.find(x=>x.id!==me.id)
 const left=r.reason!=='complete',winner=me.total>other.total,tie=me.total===other.total
 const title=left?'היריב התנתק':tie?'סיימתם בתיקו!':winner?'ניצחת!':'הפעם היריב ניצח'
 const progress=left?'':recordStrip(onlineName||me.name,'duel-'+r.turn,r.myXP||0,me.total)
 const card=p=>{
  const won=!left&&!tie&&p.total>=(Math.max(me.total,other.total))
  const best=p.best
  return '<div class="podium-lane'+(won?' gold':'')+'"><div class="result-name">'+(won?icon('trophy'):'')+labelName(p.name)+(p===me?'<small>אני</small>':'')+'</div>'+
   actor(p.fruit,left||tie?'idle':won?'win':'loss','vs-fruit',p.tone,p.look)+
   '<strong>'+metres(p.total)+'</strong>'+(left?'':best?'<div class="peak">'+rank(best.rank)+'<span>'+esc(best.word)+' <bdi>+'+best.score+'</bdi></span></div>':'<div class="peak">אין תשובה שננעלה</div>')+'</div>'
 }
 const sub=left?'המרוץ נעצר בלי הכרעה.':(tie?'שניכם באותו מרחק':metres(Math.abs(me.total-other.total))+' הפרש')+' · '+(r.ranked?'משחק דירוג':'משחק ידידותי')
 show('<section class="duel-end"><div id="offer-strip" role="status" aria-live="polite"></div>'+
  '<h1>'+title+'</h1><div class="win-margin">'+sub+'</div><div id="earned-place"></div><div class="duel-podium">'+card(me)+card(other)+'</div>'+
  '<div class="duel-actions"><div id="replay-action"></div><div class="after-nav">'+btn('יריב חדש','newDuel','play','btn alt')+btn('חזרה ללובי','duelHome','friends','btn alt')+'</div></div>'+progress+'</section>',winner&&!left?'#c0fa34':'#bcaaff')
 if(!left&&me.total&&r.ranked){
  const badge=$('#earned-place')
  roomRequest({action:'board',token:playerKey(),mode:'today'}).then(d=>{
   if(badge?.isConnected&&d.mine&&d.day===r.scoreDay){
    badge.textContent='מקום '+d.mine.place+' היום · שיא יומי '+metres(d.mine.score)
   }
  }).catch(()=>{})
 }
 if(!left&&winner){play([392,493,587,784,987],.15);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)burst()}
}
function syncOffer(r){
 const box=$('#offer-strip'),action=$('#replay-action')
 if(!box||!action)return
 const offer=r.replay
 const state=offer?.state
 const waiting=state==='waiting',sent=offer?.by===r.me
 const other=r.players.find(p=>p.id!==r.me)
 const key=[state,sent].join('-')
 if(box.dataset.state===key)return
 box.dataset.state=key
 clearInterval(beat)
 box.innerHTML='';action.innerHTML=''
 if(state==='open'){
  action.innerHTML=btn('עוד משחק מול '+labelName(other.name),'offer','play')+'<small>משחק חוזר הוא ידידותי</small>'
 }else if(waiting){
  const options=sent?btn('ביטול','withdraw','','ask-no'):btn('אישור','accept','check','ask-yes')+btn('לא עכשיו','decline','','ask-no')
  box.innerHTML='<div class="offer-line"><span>'+(sent?'מחכים לאישור של '+labelName(other.name):labelName(other.name)+' הזמין אותך למשחק חוזר')+'</span><b id="replay-time"></b></div><div class="accept-group">'+options+'</div>'
  if(!sent)play([520,659,784],.07,'clicks')
  const draw=()=>{
   const left=Math.max(0,Math.ceil((offer.until-Date.now()-offset)/1000))
   const timer=$('#replay-time')
   if(timer)timer.textContent=left+'s'
   for(const b of box.querySelectorAll('button'))b.disabled=!left
  }
  draw();beat=setInterval(draw,250)
 }else if(state){
  const states={declined:'המשחק החוזר נדחה',withdrawn:'ההזמנה בוטלה',expired:'חלון ההזמנה הסתיים',left:'היריב חזר ללובי'}
  action.innerHTML='<p>'+states[state]+'</p>'
 }
}
