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
  '</section>')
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
let hallChoice=0,hallVersion=0
const populationLabel=n=>n===1?'1 מחובר':n.toLocaleString('en-US')+' מחוברים'
function startHall(){
 renderKitButton()
 if(!$('#hall')||/^\d{6}$/.test(codeFromURL()))return
 lobbyNews.check()
 refreshHall()
}
actions.switchTable=i=>{
 if(!$('#standings')||!hallTabs[i]||i===hallChoice)return
 hallChoice=i
 document.querySelectorAll('.board-tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'))
 $('#board-rows').innerHTML='<div class="empty-board">טוענים תוצאות…</div>'
 $('#my-position').textContent='טוענים…'
 delete $('#board-rows').dataset.version
 $('#board-context').textContent=boardContext()
 refreshHall()
}
// The full standings are a page, with a shareable route and browser back.
const hallRoot=()=>$('#hall')||$('#standings')
const boardContext=()=>[
 'התוצאה הגבוהה של כל שחקן היום',
 'סך הנקודות מכל המרוצים של היום',
 'השיא של כל שחקן במרוץ אחד מאז פתיחת הטבלה'
][hallChoice]
function openBoard(){
 if(net||game||pendingJoin||$('#standings'))return
 if(dialog.open)actions.close()
 document.title='טבלת המובילים · סלאדוס'
 show('<section id="standings" aria-labelledby="league-title">'+
  '<div class="leader-banner"><h1 id="league-title" tabindex="-1">'+icon('trophy')+'טבלת המובילים</h1><div class="leader-live"><span id="population">בודקים חיבור…</span><span id="queue-count"></span></div></div>'+
  '<div class="board-tabs" role="group" aria-label="סוג הדירוג">'+hallTabs.map((t,i)=>'<button data-act="switchTable:'+i+'" aria-pressed="'+(i===hallChoice)+'">'+t[1]+'</button>').join('')+'</div>'+
  '<div class="leader-context"><span id="board-context">'+boardContext()+'</span><strong id="my-position" role="status">טוענים…</strong></div>'+
  '<div id="board-rows"><div class="empty-board">טוענים תוצאות…</div></div>'+
  '<p class="leader-rules">עד 20 המובילים בראש בראש מדורג. בשוויון חולקים מקום. הדירוג היומי מתאפס בחצות לפי שעון ישראל.</p></section>')
 $('#league-title').focus({preventScroll:true})
 refreshHall()
}
function updatePersonal(d){
 $('#my-position').textContent=d.mine?'המקום שלי · '+d.mine.place+' / '+racePoints(d.mine.score):'אין לך תוצאה בדירוג הזה'
}
function drawTable(d){
 const list=$('#board-rows')
 const key=JSON.stringify([d.mode,d.rows])
 if(list.dataset.version===key)return
 list.dataset.version=key
 if(!d.rows.length){
  list.innerHTML='<div class="empty-board">'+actor(soloFruit,'idle','first-run',0,soloLook)+'<b>מי יכבוש את המקום הראשון?</b><span>סיימו ראש בראש מדורג עם נקודות</span></div>'
  return
 }
 const best=Math.max(1,d.rows[0].score)
 const place=p=>'<span class="board-place" aria-label="מקום '+p.place+'">'+p.place+'</span>'
 const person=p=>'<span class="board-player">'+labelName(p.nickname)+(p.mine?' <small>אני</small>':'')+'</span>'
 const top=d.rows.slice(0,3).map(p=>'<li class="flag-place'+(p.mine?' is-me':'')+'" data-place="'+p.place+'">'+
   place(p)+actor(p.fruit,'idle','flag-actor',0,p.look)+'<div>'+person(p)+'<b>'+racePoints(p.score)+'</b></div></li>').join('')
 const more=d.rows.slice(3).map(p=>'<li class="board-row'+(p.mine?' is-me':'')+'">'+place(p)+portrait(p.fruit,'',p.look)+person(p)+
   '<span class="distance-line" aria-hidden="true"><i style="width:'+100*p.score/best+'%"></i></span><b>'+racePoints(p.score)+'</b></li>').join('')
 list.innerHTML='<ol class="leader-flags" aria-label="ראש הטבלה">'+top+'</ol>'+(more?'<ol class="leader-list" start="4" aria-label="המשך הדירוג">'+more+'</ol>':'')
}
actions.seeBoard=()=>{
 if(!$('#hall'))return
 history.pushState({saladosLeaders:true},'','#leaders')
 openBoard()
}
actions.leaveBoard=()=>{
 if(history.state?.saladosLeaders)return history.back()
 history.replaceState(null,'',location.pathname+location.search)
 home()
}
window.addEventListener('hashchange',()=>{
 if(location.hash==='#leaders'&&$('#hall'))openBoard()
 else if($('#standings')&&location.hash!=='#leaders'){home();$('button[data-act="seeBoard"]')?.focus({preventScroll:true})}
})
async function refreshHall(){
 if(document.hidden||net?.display||displayHash)return
 const hall=hallRoot(),ver=++hallVersion
 const standings=$('#standings')
 const needsProfile=hall||$('#locker')||$('.pick-fruit')
 try{
  const d=await roomRequest({action:needsProfile?'board':'pulse',token:playerKey(),mode:standings?hallTabs[hallChoice][0]:'lobby',crews:!!needsProfile&&!standings})
  if(hallVersion!==ver)return
  updateCareer(d.points,d.crew)
  if(!hall?.isConnected)return
  $('#population').textContent=populationLabel(d.online)
  $('#population').className='connected'
  if(!standings)return
  const waiting=d.waitingCount||0
  $('#queue-count').textContent=waiting===0?'כרגע אין ממתינים לראש בראש':waiting===1?'שחקן אחד מחפש יריב עכשיו':waiting.toLocaleString('en-US')+' שחקנים מחפשים יריב'
  $('#queue-count').className=waiting?'queue-active':''
  drawTable(d)
  updatePersonal(d)
 }catch{
  if(!hall?.isConnected||hallVersion!==ver)return
  hallOffline()
  if(!standings)return
  $('#board-rows').innerHTML='<div class="empty-board">אין חיבור לטבלה. מנסים שוב…</div>'
  delete $('#board-rows').dataset.version
 }
}
function hallOffline(){
 if($('#crew-score'))$('#crew-score').textContent='אין חיבור. נעדכן את התוצאה כשיתחדש.'
 if(!$('#population'))return
 $('#population').textContent='אין חיבור';$('#population').className=''
 if(!$('#standings'))return
 $('#queue-count').textContent='ממתינים לחיבור מחדש';$('#queue-count').className=''
 $('#my-position').textContent='הנתונים אינם עדכניים'
}
window.addEventListener('offline',()=>{hallVersion++;hallOffline()})
window.addEventListener('pageshow',e=>{if(e.persisted)refreshHall()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHall()})
window.addEventListener('online',refreshHall)
// Refresh the public queue faster than the heartbeat. Avoid extra board
// requests when racing. The server deduplicates pulses across browser tabs.
setInterval(()=>{if(hallRoot())refreshHall()},7500)
setInterval(()=>{if(!hallRoot())refreshHall()},18000)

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
   '<strong>'+racePoints(p.total)+'</strong>'+(left?'':best?'<div class="peak">'+rank(best.rank)+'<span>'+esc(best.word)+' <bdi>+'+racePoints(best.score)+'</bdi></span></div>':'<div class="peak">אין תשובה שננעלה</div>')+'</div>'
 }
 const sub=left?'המרוץ נעצר בלי הכרעה.':(tie?'שניכם עם אותו ניקוד':racePoints(Math.abs(me.total-other.total))+' הפרש')+' · '+(r.ranked?'משחק דירוג':r.computer?'משחק ידידותי מול המחשב':'משחק ידידותי')
 show('<section class="duel-end"><div id="offer-strip" role="status" aria-live="polite"></div>'+
  '<h1>'+title+'</h1><div class="win-margin">'+sub+'</div><div id="earned-place"></div><div class="duel-podium">'+card(me)+card(other)+'</div>'+
  '<div class="duel-actions"><div id="replay-action"></div><div class="after-nav">'+btn('יריב חדש','newDuel','play','btn alt')+btn('חזרה ללובי','duelHome','friends','btn alt')+'</div></div>'+progress+'</section>',winner&&!left?'#c0fa34':'#bcaaff')
 if(!left&&me.total&&r.ranked){
  const badge=$('#earned-place')
  roomRequest({action:'board',token:playerKey(),mode:'today'}).then(d=>{
   if(badge?.isConnected&&d.mine&&d.day===r.scoreDay){
    badge.textContent='מקום '+d.mine.place+' היום · שיא יומי '+racePoints(d.mine.score)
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

// The color challenge is separate from local room teams and ranked standings.
const crewNames=['אדום','כחול']
let myCrew=null
function crewMeter(teams){
 const [red,blue]=teams.map(t=>t.score)
 const width=red+blue?100*red/(red+blue):50
 return '<span class="crew-meter" aria-hidden="true"><i style="width:'+width+'%"></i></span>'
}
function renderCrew(crew){
 myCrew=crew
 const button=$('.crew-link')
 if(button){
  button.innerHTML='<span>אדום נגד כחול</span><b class="side-'+crew.side+'">אני ב'+crewNames[crew.side]+'</b>'+crewMeter(crew.teams)
  const seen=load('crew-seen',0)
  if(crew.wins>seen){
   const prize=teamPrizes[crew.wins-1]
   flagNotice('הצבע שלכם ניצח! '+(prize?'נפתח במחסן · '+prize.title:'ניצחונות באוסף · '+crew.wins))
   save('crew-seen',crew.wins)
  }
 }
 if($('#crew-score'))paintCrew()
}
function paintCrew(){
 const target=$('#crew-score'),d=myCrew
 if(!target||!d)return
 const number=n=>n.toLocaleString('en-US')
 const {teams,side,last}=d
 const cards=teams.map(({score,racers},i)=>'<div class="crew-card side-'+i+'">'+
  '<b>'+crewNames[i]+(side===i?' · אנחנו':'')+'</b>'+actor(i?8:9,score>teams[1-i].score?'win':'idle','crew-fruit',0,i?2:0)+
  '<strong dir="ltr">'+number(score)+'</strong><small>'+(racers===1?'שחקן אחד תרם':racers?number(racers)+' תרמו נקודות':'מחכים לנקודות')+'</small></div>').join('')
 let recap=''
 if(last){
  const winner=last.red===last.blue?-1:Number(last.blue>last.red)
  const won=winner===last.side
  const date=last.day.split('-').slice(1).reverse().join('.')
  recap='<p class="crew-recap">'+date+' · '+(winner<0?'תיקו':won?'ניצחתם עם '+crewNames[winner]:crewNames[winner]+' ניצח')+' · אדום '+number(last.red)+' / כחול '+number(last.blue)+'</p>'
 }
 target.innerHTML='<div class="crew-cards">'+cards+'</div>'+crewMeter(teams)+
  '<p class="crew-mine">התרומה שלך היום · '+number(d.points)+' נק׳</p>'+recap
 const prize=teamPrizes[d.wins]
 $('#crew-reward').innerHTML=(prize?'<b>הפרס הבא · '+prize.title+'</b><span>ניצחונות <bdi dir="ltr">'+d.wins+' / '+teamPrizes.length+'</bdi></span>':'<b>כל פרסי הקבוצות פתוחים!</b><span>'+number(d.wins)+' ניצחונות</span>')
 $('#crew-locker').textContent=prize?'הצצה לפרס במחסן':'למחסן שלי'
}
actions.crews=()=>{
 modal('אדום נגד כחול','<section id="crews"><div id="crew-score">מתחברים לתחרות…</div>'+
  '<p>בכל יום מקבלים צבע אוטומטית. כל נקודה במרוץ מילים מצטרפת לצבע שלכם. בראש בראש מדורג הנקודות נוספות בסוף השאלה השביעית.</p>'+
  '<p>בחצות לפי שעון ישראל הצבע עם הכי הרבה נקודות מנצח. תרמתם לניצחון? בכל אחד מששת הניצחונות הראשונים ייפתח פריט במחסן. בתיקו אין פרס.</p>'+
  '<div id="crew-reward"></div><button id="crew-locker" class="spark-send" data-act="crewLocker">למחסן שלי</button></section>')
 paintCrew()
 refreshHall()
}
actions.crewLocker=()=>{
 actions.close()
 openLocker()
 const prize=teamPrizes[crewWinsCount]
 if(prize)actions.inspectPrize(prize)
}
