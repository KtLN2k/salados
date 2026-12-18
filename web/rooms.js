// One private player credential per room and tab. The shared URL contains only its code.
let net=null,config=null,polling,beat,noticeTimer,offset=0,netKey='',pendingJoin=false
const codeFromURL=()=>new URLSearchParams(location.search).get('room')||''
function tabToken(code,value){
 try{
  if(value===null)sessionStorage.removeItem('race-'+code)
  else if(value)sessionStorage.setItem('race-'+code,value)
  return sessionStorage.getItem('race-'+code)
 }catch{return null}
}
const raceMemory=Math.min(1200,Math.floor(activeQuestions.length/2))
const recentPrompts=()=>{
 const history=load('recent-duels',[])
 return Array.isArray(history)?history.map(id=>questionIndex.get(id)?.redirect||id).filter(id=>typeof id==='string'&&playable(questionIndex.get(id))).slice(-raceMemory):[]
}
function raceHistory(){
 const recent=recentPrompts()
 return {recent:recent.slice(-14),raceSeen:packHistory(recent.map(id=>historyQuestions.indexOf(questionIndex.get(id))),historyQuestions.length)}
}
const ballCardCount=7000
const ballSizeText=ballCardCount.toLocaleString('en-US')+' שאלות'
function ballHistory(){
 const list=load('last-ball-v3',[])
 return Array.isArray(list)?list.filter(n=>Number.isInteger(n)&&n>=0&&n<ballCardCount).slice(-2800):[]
}
function priorBallCards(){
 const seen=ballHistory()
 return {ballSeen:packHistory(seen,ballCardCount),lastBall:seen.slice(-12)}
}
const mySeat=r=>r.players.find(p=>p.id===r.me)
const hosting=r=>r.me===r.host
const lengthText=r=>r.length?r.length+' שאלות':'בלי הגבלה'
const shownPlayers=r=>r.players.filter(p=>!p.out)
const onlineRemaining=()=>Math.max(0,net.state.end-Date.now()-offset)
const inviteURL=r=>location.origin+'/?room='+r.code
function flagNotice(text){
 clearTimeout(noticeTimer);document.querySelector('.net-toast')?.remove()
 if(!text)return
 const el=document.createElement('div');el.className='net-toast';el.setAttribute('role','status');el.textContent=text;document.body.append(el)
 noticeTimer=setTimeout(()=>el.remove(),3500)
}
function setupRooms(code='',join=false){
 config={ball:false,teams:false,join:join||!!code,code,limit:10,length:10,unique:true}
 draftName=soloName||onlineName;draftTone=soloTone;draftFruit=soloFruit;game=null
 roomForm()
 refreshHall()
}
actions.multi=()=>setupRooms()
function roomForm(){
 const c=config,option=(label,action,selected)=>'<button class="option" aria-pressed="'+selected+'" data-act="'+action+'">'+label+'</button>'
 const tabs='<div class="room-tabs">'+option('יצירת חדר','netTab:0',!c.join)+option('הצטרפות','netTab:1',c.join)+'</div>'
 const codeBox='<label for="room-code">קוד החדר</label><input dir="ltr" id="room-code" inputmode="numeric" autocomplete="off" maxlength="6" enterkeyhint="go" placeholder="000000" value="'+esc(c.code)+'">'
 const modes=c.join?'':'<div class="ball-modes" role="group" aria-label="סוג המשחק">'+option(icon('play')+'מרוץ מילים','netMode:0',!c.ball)+option(lastBallClient.ballArt+'כדור אחרון','netMode:1',c.ball)+'</div>'
 const choices=c.ball?'<div class="ball-rules"><b>הכדור אצלך? בוחרים תשובה אחת.</b> טעות או סוף הזמן מוציאים מהמשחק. בכל שלב הכדור מגיע לכל שחקן פעם אחת, בסדר אקראי. השאלות עולות בקושי עד רמת מומחים והזמן מתקצר מ־10 ל־5 שניות. מי שנשאר אחרון מנצח!</div>':'<div class="room-pick"><b>הרכב</b><div>'+option('זוג','netCap:2',c.limit===2)+option('עד 10','netCap:10',c.limit===10&&!c.teams)+option('עד 20','netCap:20',c.limit===20)+option('קבוצות','netCap:4',c.teams)+'</div></div>'+
 '<div class="room-pick"><b>שאלות</b><div>'+[5,10,20,0].map(n=>option(n||'<span aria-label="בלי הגבלה">∞</span>','netLength:'+n,c.length===n)).join('')+'</div></div>'+
 '<button class="unique-pick" role="switch" aria-checked="'+c.unique+'" data-act="netUnique"><span class="switch-box">'+(c.unique?icon('check'):'')+'</span><span><b>פסילת תשובות זהות</b><small>'+(c.unique?'תשובה זהה שווה אפס לכל מי ששלח אותה.':'כל שחקן מקבל ניקוד גם על תשובה משותפת.')+'</small></span></button>'
 const info=c.join?'קיבלת קוד? מזינים אותו כאן ומצטרפים.':c.ball?'2–10 שחקנים · '+ballSizeText+' · 5 רמות קושי':c.teams?'שתי קבוצות שוות · 4, 6, 8 או 10 שחקנים':c.length?ROUND_SECONDS+' שניות · התשובה הנכונה הראשונה ננעלת':'משחקים עד שהמארח מסיים בין שאלות'
 show('<section id="net-setup" class="net-box"><h1>משחק עם חברים</h1>'+tabs+modes+'<p class="net-info">'+info+'</p><details class="seat-options"'+(c.expanded?' open':'')+'><summary>בחירת דמות</summary>'+castPicker()+'</details><div class="room-sheet"><label for="room-nick">הכינוי שלך</label><div class="roster single">'+nameSlot()+'</div>'+(c.join?codeBox:choices)+'</div>'+roomNotice()+'<div id="err" class="err" role="alert"></div>'+btn(c.join?'כניסה לחדר':'פתיחת חדר','netGo','play')+'</section>')
 $('.player').id='room-nick';refreshFruit()
 const details=$('.seat-options')
 details.ontoggle=()=>{if(details.isConnected)c.expanded=details.open}
 if(c.join){
  const field=$('#room-code')
  field.oninput=()=>{field.value=field.value.replace(/\D/g,'');c.code=field.value;$('#err').textContent=''}
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();actions.netGo()}}
 }
}
actions.netMode=v=>{if(pendingJoin)return;readNames();config.ball=!!v;roomForm()}
for(const [act,key] of [['netTab','join'],['netCap','limit'],['netLength','length'],['netUnique','unique']]){
 actions[act]=v=>{if(pendingJoin)return;readNames();if(key==='limit'){config.teams=v===4;v=v===4?10:v}config[key]=key==='join'?!!v:key==='unique'?!config.unique:v;roomForm()}
}
actions.netBack=()=>{if(!pendingJoin){history.replaceState(null,'','/');home()}}
async function roomRequest(body){
 const ctrl=new AbortController(),start=Date.now(),timeout=setTimeout(()=>ctrl.abort(),8500)
 try{
  const response=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:ctrl.signal})
  const payload=await response.json()
  if(!response.ok)throw Object.assign(new Error(payload.error),{status:response.status})
  if(payload.now){
   const elapsed=Date.now()-start
   if(elapsed<2000||!net)offset=payload.now-Date.now()+Math.min(500,elapsed/2)
  }
  return payload
 }finally{clearTimeout(timeout)}
}
actions.netGo=async()=>{
 if(pendingJoin||!$('#net-setup'))return
 readNames()
 const c=config,code=c.code
 if(!nameKey(draftName)){$('#err').textContent='צריך לבחור כינוי כדי לשחק';$('.player').focus();return}
 if(c.join&&!/^\d{6}$/.test(code)){$('#err').textContent='קוד החדר כולל שש ספרות';$('#room-code').focus();return}
 const token=(c.join&&tabToken(code))||crypto.randomUUID()
 pendingJoin=true
 $('#err').textContent='מתחברים…'
 document.querySelectorAll('#net-setup button').forEach(b=>b.disabled=true)
 try{
  const data=await roomRequest({action:c.join?'join':'create',code,token,...(!c.ball?raceHistory():{}),...(c.ball||c.join?priorBallCards():{}),name:draftName,tone:draftTone,fruit:draftFruit,look:soloLook,profile:playerKey(),ball:c.ball,length:c.length,limit:c.limit,teams:c.teams,unique:c.unique})
  soloName=mySeat(data).name;soloTone=mySeat(data).tone;soloFruit=validFruit(mySeat(data).fruit);save('fruit',soloFruit)
  save('player',soloName);save('tone',soloTone)
  connectRoom(data,token)
 }catch(err){
  if(err.status===401)tabToken(code,null)
  if($('#err'))$('#err').textContent=err.status?err.message:'החיבור נכשל. אפשר לנסות שוב.'
  document.querySelectorAll('#net-setup button').forEach(b=>b.disabled=false)
 }finally{pendingJoin=false}
}
function connectRoom(data,token){
 net={token,code:data.code,state:null,pick:null,offline:false}
 tabToken(data.code,token)
 history.replaceState(null,'','/?room='+data.code)
 netKey='';dialog.close()
 renderRoom(data)
 scheduleSync()
}
function stopRoom(){
 if(net&&!net.display)tabToken(net.code,null)
 net=null;netKey='';game=null
 clearTimeout(polling);clearInterval(beat);dialog.close()
 history.replaceState(null,'','/');home()
}
function sessionDelay(session){
 return session.offline?Math.min(6000,800*2**Math.min(3,session.failures||0)):null
}
function scheduleSync(ms){
 clearTimeout(polling)
 if(!net?.state)return
 const r=net.state
 if(r.duel&&r.phase==='final'){
  if(['open','waiting'].includes(r.replay?.state))polling=setTimeout(()=>command('sync'),ms??sessionDelay(net)??(document.hidden?4000:1250))
  return
 }
 const until=r.autoAt?r.autoAt-Date.now()-offset:r.ball&&r.phase==='results'?r.revealed+1700-Date.now()-offset:r.phase==='play'?(r.q?r.end:r.start)-Date.now()-offset:Infinity
 // Keep the fast cadence for a paired countdown or a locked answer.
 // Reading the question needs fewer requests. Deadline sync still wins.
 const cadence=sessionDelay(net)??(document.hidden?4500:r.duel?(r.phase==='play'&&r.q&&!mySeat(r).done?1700:r.phase==='results'?2400:680):r.ball&&['play','results'].includes(r.phase)?520:net.display?830:r.phase==='play'?(mySeat(r).done?720:1250):r.phase==='final'?4000:1500)
 // After the deadline the server may still be checking an in-time answer.
 const due=until<0&&net.display?cadence:until<0&&r.phase==='play'&&r.q&&!r.ball?450:until+65
 polling=setTimeout(()=>command('sync'),ms??(net.offline?cadence:Math.max(85,Math.min(cadence,due))))
}
async function command(action,extra={}){
 const session=net
 if(!session)return
 const sync=action==='sync'
 if(sync&&session.pollBusy)return
 if(sync)session.pollBusy=true
 else if(action!=='answer'){
  if(session.busy)return
  session.busy=true
 }
 const before=session.state
 try{
  const data=await roomRequest({action:session.display?'display':action,code:session.code,token:session.token,turn:before.turn,...(before.duel&&before.phase==='ready'?raceHistory():{}),...extra})
  if(session!==net)return
  if(action==='leave'){stopRoom();return}
  if(session.offline){flagNotice('החיבור חזר');session.offline=false;session.failures=0}
  if(data.rev>session.state.rev||data.rev===session.state.rev&&data.now>=session.state.now)renderRoom(data,action)
  return data
 }catch(err){
  if(session!==net)return
  if(err.status===401||err.status===404||session.display&&err.status===403){stopRoom();flagNotice(err.message);return}
  if(err.status===409){if(!sync&&['offer','accept','decline','withdraw'].includes(action))flagNotice('מצב ההזמנה השתנה');scheduleSync(0);return}
  if(sync)session.failures=(session.failures||0)+1
  if(sync&&!session.offline){session.offline=true;flagNotice('החיבור נקטע · מנסים להתחבר מחדש')}
  if(!sync)flagNotice(action==='answer'?'החיבור נקטע · מנסים להעביר את אותה תשובה':err.status?err.message:'השליחה נכשלה. נסו שוב')
 }finally{
  if(sync)session.pollBusy=false
  else if(action!=='answer')session.busy=false
  if(session===net&&sync&&session.state)scheduleSync()
 }
}
document.addEventListener('visibilitychange',()=>{if(net&&!document.hidden)scheduleSync(0)})
window.addEventListener('online',()=>{if(net)scheduleSync(0)})
function roomQR(r){
 const qr=new QRCodeLocal(-1,0);qr.addData(inviteURL(r));qr.make()
 const n=qr.getModuleCount()
 let d=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z'
 return '<svg aria-label="סריקה להצטרפות לחדר" role="img" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="'+(n+8)+'" height="'+(n+8)+'" fill="white"/><path d="'+d+'"/></svg>'
}
function showLobby(r){
 const rule=r.ball?ballSizeText+' · בכל שלב הקושי עולה עד רמת מומחים · טעות או סוף הזמן מובילים להדחה':lengthText(r)+' · '+ROUND_SECONDS+' שניות · תשובה נכונה אחת · '+(r.unique?'כפילויות נפסלות':'כפילויות מותרות')
 show('<section class="net-box lobby-room">'+tag(r.ball?'כדור אחרון':r.teams?'שתי קבוצות':r.limit===2?'ראש בראש':'מרוץ קבוצתי')+'<h1>'+(r.ball?'מי עולה למגרש?':'מי על קו הזינוק?')+'</h1><div class="pass"><button data-act="netQR" class="pass-qr" aria-label="הגדלת קוד הסריקה">'+roomQR(r)+'</button><div><b>קוד החדר</b><strong dir="ltr">'+r.code+'</strong><div class="pass-links">'+btn('שיתוף','netShare','','link')+btn('העתקת קישור','netCopy','','link')+'</div></div></div><div class="room-info">'+rule+'</div><div id="lineup"></div><div id="lobby-go"></div></section>')
}
function updateLobby(r){
 const people=r.players.map((p,i)=>'<div class="seat '+(p.id===r.me?'mine':'')+'">'+(r.teams?teamMark(i%2):'')+laneTag(p.fruit,p.tone,p.look)+'<b>'+labelName(p.name)+'</b><small>'+(!p.online?'מנותק':p.id===r.host?'מארח':p.id===r.me?'אני':'מחובר')+'</small></div>').join('')
 const active=r.players.filter(p=>p.online).length
 const lineup='<h3>שחקנים בחדר <b dir="ltr">'+r.players.length+' / '+r.limit+'</b></h3><div class="seats">'+people+(active<2?'<div class="seat open-seat"><b>ממתינים ליריב…</b></div>':'')+'</div>'
 if($('#lineup').dataset.list!==lineup){$('#lineup').innerHTML=lineup;$('#lineup').dataset.list=lineup}
 const go=$('#lobby-go')
 const key=String(hosting(r))+String(active)+String(!!r.displayKey)
 if(go.dataset.key!==key){
  go.dataset.key=key
  go.innerHTML=hosting(r)?btn('מתחילים','netStart','play'):'<p class="watch">מחכים שהמארח יתחיל את המשחק</p>'
  if(hosting(r)){
   const blocked=r.teams&&(active<4||active%2!==0)
   go.querySelector('button').disabled=active<2||blocked
   if(blocked)go.insertAdjacentHTML('beforeend','<p class="hint">צריך מספר זוגי של שחקנים מחוברים, לפחות ארבעה.</p>')
   if(r.displayKey)go.insertAdjacentHTML('beforeend','<br>'+btn('מסך גדול','project','','link'))
  }
 }
}
actions.netStart=()=>command('start')
actions.netQR=()=>modal('סרקו כדי להצטרף','<div class="big-qr">'+roomQR(net.state)+'</div><h2 dir="ltr">'+net.code+'</h2>'+btn('סגירה','close','check'))
actions.netCopy=async()=>{
 const url=inviteURL(net.state)
 try{await navigator.clipboard.writeText(url);flagNotice('קישור לחדר הועתק')}
 catch{modal('קישור הזמנה','<input class="copy-room" dir="ltr" readonly value="'+esc(url)+'">'+btn('סגירה','close'));$('.copy-room').select()}
}
actions.netShare=async()=>{
 if(!navigator.share)return actions.netCopy()
 try{await navigator.share({title:'SALADOS',text:'בואו לשחק סלאדוס! קוד החדר '+net.code,url:inviteURL(net.state)})}
 catch(e){if(e.name!=='AbortError')actions.netCopy()}
}
function onlineExit(){
 if(net?.display)return stopRoom()
 if(!net?.state)return
 if(net.state.duel){
  if(net.state.phase==='final')return actions.duelHome()
  return modal('לצאת מהדו־קרב?','<p>המרוץ ייעצר לשני השחקנים.</p>'+btn('להישאר','close')+btn('יציאה','netLeave','','link'))
 }
 modal('לצאת מהחדר?','<p>'+(hosting(net.state)?'אם יישארו שחקנים, ניהול החדר יעבור לאחד מהם.':'המשחק ימשיך בלעדיך.')+'</p>'+btn('להישאר','close')+btn('יציאה מהחדר','netLeave','','link'))
}
actions.netLeave=()=>{dialog.close();command('leave')}
function onlineRaceButtons(){
 const r=net.state
 const stop=hosting(r)&&!r.duel&&!r.last&&(!r.length||!r.autoAt)
 const status=r.autoAt?'<p class="auto-next">'+(r.last?'התוצאות הסופיות':'השאלה הבאה')+' בעוד <b id="next-auto"></b> שניות</p>':'<p class="watch">מחכים לחיבור מחדש של שחקן נוסף</p>'
 return teamTotals(r)+'<div class="race-review">'+status+(stop?btn('סיום המרוץ','netFinal','','link'):'')+'</div>'
}
function drawReviewTimer(){
 const timer=$('#next-auto')
 if(timer&&net?.state.autoAt)timer.textContent=Math.max(0,Math.ceil((net.state.autoAt-Date.now()-offset)/1000))
}
actions.netFinal=()=>command('final')
actions.netAgain=()=>command('again')
function netGame(r){
 const raw=r.players.map(p=>p.name)
 game={online:true,judge:!!(r.judge||r.dictionary),durationMs:r.end-r.start,teams:r.teams?r.players.map(p=>p.team):null,who:Math.max(0,r.players.findIndex(p=>p.id===r.me)),raw,players:raw.map(labelName),fruits:r.players.map(p=>validFruit(p.fruit)),looks:r.players.map(p=>p.look),skins:r.players.map(p=>p.tone),totals:r.players.map(p=>p.total),
  log:[],sets:raw.map(()=>[]),i:r.number-1,limitLabel:r.length||'∞',topic:r.q?{...questionIndex.get(r.q.id),...r.q}:null}
}
function countdown(r){
 const me=mySeat(r)||r.players[0]
 show('<div class="starting">'+tag('שאלה '+r.number+(r.length?' מתוך '+r.length:''))+actor(me.fruit,'run','mini-run',me.tone,me.look)+(r.duel?'<div class="duel-pair">'+labelName(me.name)+' <b>VS</b> '+labelName(r.players.find(p=>p!==me).name)+'</div>':'')+'<div id="go-number" class="num"></div><h2>'+(net.display?'מוכנים לזינוק?':'על הקו, '+labelName(me.name))+'</h2></div>','#c0fa34')
 function draw(){
  const el=$('#go-number')
  if(!el)return
  const secs=Math.ceil((r.start-Date.now()-offset)/1000)
  const word=secs>3?'היכון':secs>0?String(secs):'זינוק!'
  if(word!==el.textContent){
   el.textContent=word;play([secs>0?360:720],.08,'countdown')
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)el.animate([{transform:'scale(1.3) rotate(-4deg)'},{transform:'scale(1)'}],{duration:210})
  }
 }
 draw();beat=setInterval(draw,75)
}
function waiting(r){
 const sent=r.mine.length>0
 show('<section class="net-box">'+tag('שאלה '+r.number)+actor(mySeat(r).fruit,sent?'idle':'loss','mini-run',mySeat(r).tone,mySeat(r).look)+'<h1 id="answer-wait">'+(sent?'התשובה התקבלה!':net.pick?.retry?'בודקים שוב…':r.checking||net.pick?.checking?'בודקים את התשובה…':'נגמר הזמן')+'</h1>'+(sent&&net.pick?'<p><bdi>'+esc(net.pick.word)+'</bdi></p>':'')+'<div id="finished-seats" class="seats"></div><p class="watch" id="time-left"></p></section>','#c0fa34')
 const draw=()=>{const el=$('#time-left');if(el)el.textContent=onlineRemaining()>0?'מחכים לשאר השחקנים · '+Math.ceil(onlineRemaining()/1000)+' שניות':'מחשבים תוצאות…'}
 draw();beat=setInterval(draw,200)
}
function finishBoard(r){
 const me=mySeat(r),progress=net.display?'':recordStrip(me.name,'net-'+r.turn,r.myXP||0,me.total)
 const board=shownPlayers(r).sort((a,b)=>b.total-a.total)
 const top=board[0],score=teamScores(r)
 const wins=p=>r.teams?score[p.team]===Math.max(...score):p.total===top.total
 const winners=board.filter(wins)
 const standings=board.map(p=>'<div class="result finish-row '+(wins(p)?'champ':'')+'"><span class="identity"><b>'+(1+board.findIndex(x=>x.total===p.total))+'</b>'+(r.teams?teamMark(p.team):'')+laneTag(p.fruit,p.tone,p.look)+labelName(p.name)+(p.id===r.me?' · אני':'')+'</span><b>'+racePoints(p.total)+'</b></div>').join('')
 show('<section class="net-box"><div class="finish-title">'+winners.slice(0,3).map(p=>actor(p.fruit,p.total?'win':'loss','mini-run',p.tone,p.look)).join('')+'</div>'+tag((r.number===1?'שאלה אחת':r.number+' שאלות')+' · תוצאות החדר')+'<h1>'+(r.teams?(score[0]===score[1]?'תיקו בין הקבוצות!':'ניצחון לקבוצת '+teamNames[score[0]>score[1]?0:1]):winners.length>1?'תיקו במקום הראשון!':'מקום ראשון · '+labelName(top.name))+'</h1>'+(r.teams?teamTotals(r):'<div class="final num">'+racePoints(top.total)+' נק׳</div>')+progress+standings+
 (hosting(r)?btn('עוד משחק בחדר','netAgain','play'):'<p class="watch">המארח יכול לפתוח משחק נוסף</p>')+'<br>'+btn(net.display?'סגירת התצוגה':'יציאה מהחדר',net.display?'exit':'netLeave','','link')+'</section>','#c0fa34')
 play([392,493,587,784,987],.15)
 if(top.total&&!matchMedia('(prefers-reduced-motion:reduce)').matches)burst()
}
function renderRoom(r,action=''){
 const oldState=net.state
 if(oldState?.turn!==r.turn)net.pick=null
 net.state=r
 if(!net.display&&!r.ball&&r.q&&r.q.id!==oldState?.q?.id){
  const recent=recentPrompts()
  save('recent-duels',[...recent.filter(id=>id!==r.q.id).slice(1-raceMemory),r.q.id])
 }
 if(!net.display&&r.ball&&Number.isInteger(r.q?.card)&&r.q.card!==oldState?.q?.card){
  save('last-ball-v3',[...ballHistory().filter(i=>i!==r.q.card).slice(-2799),r.q.card])
 }
 if(r.ball&&r.phase!=='lobby')return lastBallClient.renderBall(r,oldState,action)
 const me=mySeat(r)
 const phase=r.phase==='play'?(!r.q?'countdown':net.display?'display':me.done||onlineRemaining()<=0?'waiting':'active'):r.phase
 const key=[r.turn,phase,phase==='waiting'?r.mine.length:phase==='final'?r.host+':'+shownPlayers(r).length:phase==='results'?shownPlayers(r).length:''].join('/')
 const changed=key!==netKey
 if(changed){
  netKey=key;clearInterval(beat)
  if(dialog.open)dialog.close()
  netGame(r)
  if(phase==='ready')show(tag('ראש בראש')+actor(mySeat(r).fruit,'run','mini-run',mySeat(r).tone,mySeat(r).look)+'<h2>מחכים לאישור החיבור של היריב…</h2>'+btn('ביטול','netLeave','x','btn alt'))
  if(phase==='lobby')showLobby(r)
  if(phase==='countdown')countdown(r)
  if(phase==='active')begin()
  if(phase==='waiting')waiting(r)
  if(phase==='results'){
   if(!net.display)fetchSheet(net,r)
   // Use the server's reveal time so a reconnect rejoins the race in progress.
   game.raceAt=performance.now()+(r.revealed||r.now)+350-Date.now()-offset
   game.onlineResults=r.players.map(p=>p.out?{score:0,rank:-1,word:'יצא מהחדר',cancelled:[]}:p.result)
   race()
  }
  if(phase==='final'&&r.duel){
   clearTimeout(polling)
   if(r.reason==='unconfirmed'&&r.ranked)return actions.newDuel()
   duelFinal(r)
  }
  if(phase==='final'&&!r.duel)finishBoard(r)
  scheduleSync()
 }
 if(phase==='final'&&r.duel){syncOffer(r);scheduleSync();return}
 if(phase==='display')showDisplay(r,changed)
 if(phase==='lobby')updateLobby(r)
 if(net?.display)document.body.classList.add('projected')
 if(phase==='active'){
  game.judge=!!(r.judge||r.dictionary)
  if(clock)clock.end=performance.now()+onlineRemaining()
  if(net.pick&&!r.checking&&!net.pick.sending&&action==='sync')transmitPick(net)
 }
 // A check that failed on the server goes once more, at its original time.
 if(phase==='waiting'&&r.retry&&net.pick&&!r.checking&&!net.pick.sending&&action==='sync')transmitPick(net)
 if(phase==='waiting'){
  const people=shownPlayers(r)
  const list=people.map(p=>'<div class="seat '+(p.done?'mine':'')+'">'+laneTag(p.fruit,p.tone,p.look)+labelName(p.name)+'<small>'+(p.done?'סיים':p.online?'עונה':'מנותק')+'</small></div>').join('')
  const panel=$('#finished-seats');if(panel.dataset.list!==list){panel.innerHTML=list;panel.dataset.list=list}
 }
 if(!changed&&phase==='results'&&!r.duel&&$('#race-buttons')&&(oldState.host!==r.host||oldState.autoAt!==r.autoAt)){
  $('#race-buttons').innerHTML=onlineRaceButtons();drawReviewTimer()
 }
 if(oldState&&oldState.host!==r.host&&hosting(r))flagNotice('ניהול החדר עבר אליך')
}
// Every attempt goes to the server, which holds the answer list. A pick stays
// "checking" until a reply, so a timeout screen waits for an in-time answer.
function onlineAnswer(word,confirmed=false){
 if(!net||net.pick)return
 net.pick={word,turn:net.state.turn,sending:false,checking:true,confirmed}
 const status=$('#status')
 status.className=game.judge?'status judging':'status'
 status.textContent=game.judge?'בודקים את התשובה…':'שולחים את התשובה…'
 transmitPick(net)
}
async function transmitPick(session,retry=false){
 const pick=session.pick
 if(!pick||pick.sending||session.state.turn!==pick.turn||onlineRemaining()<=0&&!session.state.retry&&!retry)return
 if(retry||session.state.retry){
  pick.retry=true
  const status=$('#status')
  if(status){status.className='status judging';status.textContent='בודקים שוב…'}
  else if($('#answer-wait'))$('#answer-wait').textContent='בודקים שוב…'
 }
 pick.sending=true
 const reply=await command('answer',{word:pick.word,turn:pick.turn,confirmed:pick.confirmed})
 pick.sending=false
 if(reply?.retry&&session===net&&session.pick===pick&&!pick.retry)return transmitPick(session,true)
 if(reply?.note&&session===net&&session.pick===pick&&$('#entry')&&!mySeat(session.state).done){
  session.pick=null
  const field=$('#entry'),changed=field.value.trim()!==pick.word
  // Offer a choice only for the text the server checked. Sending it stays explicit.
  const choice=!changed&&(reply.clarify?{word:reply.clarify,keep:true}:reply.suggestion?{word:reply.suggestion}:null)
  tryAgain(reply.note,choice)
  if(changed)field.setSelectionRange?.(field.value.length,field.value.length)
  return
 }
 // A lost response is reconciled by polling. Retry only the original word.
 if(session===net&&session.pick===pick&&$('#entry'))scheduleSync(250)
}
// Fetch the full answer list once per revealed question, for the dictionary.
function fetchSheet(session,r){
 const id=r.q?.id
 if(!id||!session.token||session.display||r.ball)return
 session.sheets??=new Set()
 if(session.sheets.has(id))return
 session.sheets.add(id)
 roomRequest({action:'answers',code:session.code,token:session.token,turn:r.turn,id})
  .then(sheet=>{if(sheet?.id===id)keepSheet(sheet)},()=>session.sheets.delete(id))
}
function onlineTimeout(){
 if(!net)return
 renderRoom(net.state)
 scheduleSync(20)
}
async function resumeRoom(){
 const code=codeFromURL()
 if(!/^\d{6}$/.test(code))return
 const token=tabToken(code)
 if(!token)return setupRooms(code)
 game={online:true}
 show(tag('חדר '+code)+runImg+'<h2>חוזרים למסלול…</h2>')
 try{connectRoom(await roomRequest({action:'sync',code,token}),token)}
 catch(err){
  if(err.status===401||err.status===404)tabToken(code,null)
  setupRooms(code)
  $('#err').textContent=err.status?err.message:'החיבור נקטע. אפשר להצטרף שוב.'
 }
}
let searching=null
actions.joinCode=()=>setupRooms('',true)
actions.seek=()=>{
 if(net||searching||pendingJoin)return
 if(!onlineName)return editAlias(true)
 history.replaceState(null,'','/')
 const ticket=searching={token:crypto.randomUUID(),at:Date.now(),fruit:soloFruit,look:soloLook,profile:playerKey(),nickname:onlineName}
 game={online:true}
 show('<section id="seeking">'+tag('ראש בראש · 7 שאלות')+'<div class="versus">'+actor(ticket.fruit,'run','vs-fruit',0,ticket.look)+'<strong>VS</strong><div class="unknown">?</div></div><h1 role="status">מחפשים יריב…</h1><div class="pulse-search"></div><div id="pool-size" role="status"></div><div class="search-time" dir="ltr">00:00</div>'+
  '<div id="search-options" hidden><p>ממשיכים לחפש עד שתבחרו. המשחק מול המחשב ידידותי ולא נכנס לטבלה.</p>'+
  btn('שחקו מול המחשב','seekComputer','play')+btn('לחידה היומית','seekDaily','','btn alt')+'</div>'+
  '<p class="search-privacy">הכינוי שלך · '+labelName(onlineName)+'<br>היריב יראה את הדמות, הניקוד והתשובות שננעלו.</p>'+btn('ביטול החיפוש','cancelSeek','x','btn alt')+'</section>','#bcaaff')
 ticket.clock=setInterval(()=>{
  const t=Math.floor((Date.now()-ticket.at)/1000)
  const clock=$('.search-time')
  if(clock)clock.textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
 },1000)
 pollMatch(ticket)
}
function searchStatus(ticket,title,options=false){
 clearTimeout(ticket.offerTimer)
 const heading=$('#seeking h1')
 if(heading.textContent!==title)heading.textContent=title
 $('#search-options').hidden=!options
}
function waitForMatch(ticket,answer){
 if(ticket.computer)return
 const delay=answer.computerAt-answer.now
 const offer=()=>{
  if(searching===ticket&&!document.hidden&&!ticket.computer)searchStatus(ticket,'אין כרגע יריב פנוי',true)
 }
 if(delay<=0)return offer()
 searchStatus(ticket,'מחפשים יריב…')
 if(Number.isFinite(delay))ticket.offerTimer=setTimeout(offer,delay)
}
actions.seekComputer=()=>{
 const ticket=searching
 if(!ticket||$('#search-options').hidden)return
 ticket.computer=true
 searchStatus(ticket,'מתחברים למשחק…')
 pollMatch(ticket)
}
actions.seekDaily=()=>{
 if(!searching||$('#search-options').hidden)return
 // Stop local polling immediately, even if a stale find is still in flight.
 actions.cancelSeek()
 actions.spark()
}
function stopSearch(ticket){
 clearTimeout(ticket.timer);clearTimeout(ticket.offerTimer);clearInterval(ticket.clock)
 searching=null
}
actions.cancelSeek=async()=>{
 const ticket=searching
 if(!ticket)return
 stopSearch(ticket);home()
 try{
  const {code}=await roomRequest({action:'cancelSearch',token:ticket.token})
  if(code)await roomRequest({action:'leave',code,token:ticket.token})
 }catch{} // disconnected tickets expire without another pulse
 if($('#hall'))refreshHall()
}
async function pollMatch(ticket){
 if(searching!==ticket||ticket.busy)return
 clearTimeout(ticket.timer)
 if(document.hidden){
  $('#pool-size').textContent=''
  searchStatus(ticket,'החיפוש מושהה')
  return
 }
 ticket.busy=true
 const {token,fruit,computer}=ticket
 try{
  const answer=await roomRequest({action:computer?'computer':'find',token,fruit,profile:ticket.profile,nickname:ticket.nickname,look:ticket.look,population:!ticket.updated||Date.now()-ticket.updated>=12000})
  if(searching!==ticket)return
  if(Number.isInteger(answer.online)){
   ticket.updated=Date.now()
   $('#pool-size').textContent=populationLabel(answer.online)+' · '+(answer.waitingCount>1?'עוד '+(answer.waitingCount-1)+' בחיפוש':'מחכים לשחקן נוסף')
  }
  if(answer.anotherTab){
   stopSearch(ticket);home()
   return flagNotice('כבר מחפשים יריב בלשונית אחרת')
  }
  if(answer.cancelled){stopSearch(ticket);return actions.seek()}
  if(answer.code){
   searchStatus(ticket,ticket.computer?'מתחברים למשחק…':'מצאנו יריב! מתחברים…')
   const state=await roomRequest({action:'sync',token,code:answer.code,...raceHistory()})
   if(searching!==ticket)return
   stopSearch(ticket)
   return connectRoom(state,token)
  }
  waitForMatch(ticket,answer)
 }catch(err){
  if(searching!==ticket)return
  if(err.status===400){stopSearch(ticket);game=null;editAlias(true);$('#err').textContent=err.message;return}
  if([401,403,404].includes(err.status)){stopSearch(ticket);return actions.seek()}
  $('#pool-size').textContent='';ticket.updated=0
  searchStatus(ticket,'מנסים להתחבר מחדש…')
 }finally{
  ticket.busy=false
  if(searching===ticket)ticket.timer=setTimeout(()=>pollMatch(ticket),ticket.computer&&!computer?0:1450+rand(250))
 }
}
function resumeSearch(){
 if(!searching||document.hidden)return
 searching.updated=0
 pollMatch(searching)
}
document.addEventListener('visibilitychange',resumeSearch)
window.addEventListener('online',resumeSearch)
const displayHash=location.hash.match(/^#screen=([a-f0-9-]{36})$/)
if(displayHash&&/^\d{6}$/.test(codeFromURL()))openDisplay(codeFromURL(),displayHash[1])
else if(/^\d{6}$/.test(codeFromURL()))resumeRoom()
else if(location.hash==='#leaders')openBoard()
else if($('#hall')){
 startHall()
 if(location.hash==='#daily'&&!codeFromURL())actions.spark()
}
window.addEventListener('hashchange',()=>{
 if(location.hash==='#daily'&&!codeFromURL()&&$('#hall')&&!dialog.open)actions.spark()
})
