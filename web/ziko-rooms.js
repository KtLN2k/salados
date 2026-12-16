const ZNet=(()=>{
 const A=ZApp,$=s=>document.querySelector(s),{button,label,esc,num}=A
 let room=null,timer,opening=false
 const codePattern=/^\d{6}$/
 const url=code=>location.origin+'/ziko'+(code?'?room='+code:'')
 const stored=code=>{try{return sessionStorage.getItem('ziko-room-'+code)}catch{return null}}
 function save(code,token){
  try{
   const key='ziko-room-'+code
   if(token)sessionStorage.setItem(key,token)
   else sessionStorage.removeItem(key)
  }catch{}
 }
 const connected=()=>!!room
 function roster(s,rank=false){
  const players=s.players.filter(p=>!p.out).sort((a,b)=>b.total-a.total||a.id-b.id)
  return '<div class="scoregrid">'+players.map(p=>'<div class="seat">'+art.runner(p.fruit,p.done&&p.result?.score?'happy':'idle')+'<span>'+esc(p.name)+(s.me===p.id?' (אני)':'')+'</span>'+
    (rank?'<b>'+num(p.total)+'</b>':p.id===s.host?'<small>מארח</small>':!p.online?'<small>מנותק</small>':'')+'</div>').join('')+'</div>'
 }
 function joinForm(code=''){
  const dialog=$('dialog')
  dialog.innerHTML='<h2 id="modal-title">מצטרפים לחדר</h2><p>בוחרים דמות ומקלידים את הקוד שקיבלתם</p><form id="join-form"><div class="cast">'+Ziko.runners.map((name,i)=>'<button type="button" class="tile c'+i+'" data-join="'+i+'" aria-pressed="'+(A.config.runner===i)+'">'+art.runner(i)+name+'</button>').join('')+'</div><input inputmode="numeric" dir="ltr" maxlength="6" pattern="[0-9]{6}" aria-label="קוד חדר" placeholder="000000" value="'+(codePattern.test(code)?code:'')+'" required autocomplete="off"><button class="primary">הצטרפות</button></form><div class="msg" role="alert"></div>'+button('חזרה','close','link')
  dialog.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>{
   A.config.runner=Number(b.dataset.join)
   for(const btn of dialog.querySelectorAll('[data-join]'))btn.setAttribute('aria-pressed',String(btn===b))
  })
  if(!dialog.open)dialog.showModal()
 }
 async function post(r,action,extra={}){
  const ctl=new AbortController(),id=setTimeout(()=>ctl.abort(),8500)
  try{
   const res=await fetch('/api/ziko',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
    body:JSON.stringify({action,token:r.token,code:r.code,turn:r.s?.turn,...extra})})
   const payload=await res.json()
   if(!res.ok)throw Object.assign(new Error(payload.error),{status:res.status})
   return payload
  }finally{clearTimeout(id)}
 }
 function leave(send=true){
  const prev=room
  room=null
  clearTimeout(timer)
  if(!prev)return
  save(prev.code,null)
  history.replaceState(null,'',url())
  if(send)post(prev,'leave').catch(()=>{})
 }
 async function enter(code,restore=false){
  if(opening||room)return
  opening=true
  const r={token:code&&stored(code)||crypto.randomUUID(),code,s:null}
  const screen=document.body.dataset.screen,dialog=$('dialog'),joining=dialog.open
  const control=$(code?'#join-form .primary':'[data-act=create]')
  if(control)control.disabled=true
  try{
   const s=await post(r,code?restore?'sync':'join':'create',{grade:A.config.grade,subject:A.config.subject,fruit:A.config.runner})
   if(!restore&&(document.body.dataset.screen!==screen||joining&&!dialog.open)){
    post({...r,code:s.code},'leave').catch(()=>{})
    return
   }
   r.code=s.code;room=r
   save(r.code,r.token)
   history.replaceState(null,'',url(r.code))
   apply(r,s)
   schedule(r)
  }catch(e){
   const msg=e.status?e.message:'אין כרגע חיבור לחדר. נסו שוב.'
   if(restore){if(e.status===401||e.status===404)save(code,null);joinForm(code)}
   if(dialog.open)A.say(msg,true)
   else if(screen===document.body.dataset.screen)A.modal('עוד רגע מתחילים','<p>'+esc(msg)+'</p>')
  }finally{if(control)control.disabled=false;opening=false}
 }
 function apply(r,s){
  if(r!==room||r.s&&(s.rev<r.s.rev||s.rev===r.s.rev&&s.now<r.s.now))return
  r.s=s
  const me=s.players.find(p=>p.id===s.me),host=s.me===s.host
  const {grade,subject}=s.kids
  Object.assign(A.config,{grade,subject,runner:me.fruit})
  const key=[s.phase,s.turn,!!s.q,me.done].join('-')
  const changed=r.key!==key
  r.key=key
  const available=s.players.filter(p=>!p.out)
  if(s.phase==='lobby'){
   if(changed){
    A.setGame(null)
    A.show('lobby','<section class="panel">'+label(A.gradeText(grade)+' · '+Ziko.subjects[subject])+'<h1>קוד החדר</h1><div class="code">'+s.code+'</div>'+button('העתקת קישור להזמנה','share','join')+'<div id="roster"></div><div id="launch"></div><div class="msg" role="status"></div></section>')
   }
   const mark=s.players.map(p=>p.id+'-'+p.online).join()+s.host
   if(mark!==r.roster){
    r.roster=mark
    $('#roster').innerHTML=roster(s)
    $('#launch').innerHTML=host?(s.players.filter(p=>p.online).length>=2?button('מתחילים!','netStart'):'מחכים לעוד שחקן · עד 10 בחדר'):'מחכים שהמארח יתחיל'
   }
   return
  }
  if(!A.game())A.setGame({online:true,log:[],streak:0,count:s.length,index:0,total:0})
  const game=A.game()
  game.index=s.number-1;game.total=me.total
  if(s.phase==='play'){
   if(!s.q){
    if(changed)A.show('ready','<section class="panel">'+label('שאלה '+s.number+' מתוך '+s.length)+art.runner(me.fruit,'run','champion')+'<h1>מוכנים?</h1><div class="reward" id="countdown"></div><div class="msg"></div></section>')
    $('#countdown').textContent=Math.max(1,Math.ceil((s.start-s.now)/1000))
   }else if(me.done){
    if(changed)A.show('wait','<section class="panel">'+art.runner(me.fruit,'happy','champion')+'<h1>התשובה ננעלה!</h1><p id="waiting"></p><div class="msg"></div></section>')
    $('#waiting').textContent='מחכים לשאר החברים · '+available.filter(p=>p.done).length+' מתוך '+available.length+' סיימו'
   }else if(changed){
    A.question(s.q,Date.now()+s.end-s.now)
   }
  }else if(s.phase==='results'){
   if(changed){
    game.q=s.q;game.misses=s.myMisses
    A.result(me.result.score?me.result:null,0,{mine:me.result,total:me.total,streak:s.myStreak,board:roster(s,true)})
   }
   const last=s.number===s.length||available.length<2
   const action=host?button(last?'לתוצאות':'השאלה הבאה','netNext'):'מחכים למארח'
   if(r.action!==action||changed){$('#next-host').innerHTML=action;r.action=action}
  }else if(s.phase==='final'&&changed){
   const best=Math.max(...available.map(p=>p.total))
   const names=available.filter(p=>p.total===best).map(p=>esc(p.name))
   const lead=best?'<div class="winners">'+(names.length>1?'תיקו במקום הראשון · ':'במקום הראשון · ')+names.join(' · ')+'</div>':''
   A.finish(lead+roster(s,true))
  }
 }
 function schedule(r){
  if(r!==room)return
  clearTimeout(timer)
  const s=r.s
  if(s.phase==='final')return
  let delay=1150
  if(s.phase==='play')delay=!s.q?Math.max(60,Math.min(1000,s.start-s.now+5)):Math.max(100,Math.min(meDone(s)?740:2200,s.end-s.now+10))
  timer=setTimeout(sync,delay)
 }
 const meDone=s=>s.players.some(p=>p.id===s.me&&p.done)
 function resume(b,feedback){
  const game=A.game()
  if(!game||!A.clock())return
  if(b){b.classList.add('miss');b.disabled=true}
  game.locked=false
  document.querySelectorAll('main .answer:not(.miss),main form input,main form button').forEach(x=>x.disabled=false)
  if(feedback)A.retry(feedback)
 }
 async function call(action,extra={},b){
  const r=room
  if(!r||r.busy&&action!=='sync'||action==='sync'&&r.poll)return
  const field=action==='sync'?'poll':'busy'
  r[field]=true
  const key=r.key
  try{
   const s=await post(r,action,extra)
   if(r!==room)return
   apply(r,s)
   if(action==='answer'&&key===r.key&&s.note)resume(b,s.note)
  }catch(e){
   if(r!==room)return
   if(e.status===401||e.status===404){
    leave(false);A.home()
    A.modal('החדר נסגר','<p>אפשר לפתוח חדר חדש עם החברים.</p>')
   }else if(key===r.key){
    if(action==='answer')resume()
    A.say(e.status?e.message:'מנסים להתחבר שוב…',true)
   }
  }finally{r[field]=false;schedule(r)}
 }
 function sync(){return call('sync')}
 async function share(){
  const link=url(room.code)
  try{await navigator.clipboard.writeText(link);A.say('הקישור הועתק. שולחים רק לחברים שרוצים להזמין.')}
  catch{A.modal('קישור להזמנה','<p>אפשר להעתיק את הקישור או למסור את קוד החדר.</p><input aria-label="קישור" dir="ltr" readonly value="'+esc(link)+'">');$('dialog input').select()}
 }
 function next(){
  const s=room.s
  return call(s.number>=s.length||s.players.filter(p=>!p.out).length<2?'final':'next')
 }
 function init(){
  A.home()
  const code=new URL(location.href).searchParams.get('room')
  if(!codePattern.test(code))return
  if(stored(code))enter(code,true)
  else joinForm(code)
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)sync()})
 return {connected,init,leave,create:()=>enter(),joinForm,join:code=>enter(code),start:()=>call('start'),next,share,sync,answer:(word,b)=>call('answer',{word},b)}
})()
ZNet.init()
