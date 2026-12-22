const dailySpark=(()=>{
 const bulb=`<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" fill="none" aria-hidden="true">
  <path class="glass" d="M10 22c0-5-5-5-5-11a9 9 0 1 1 18 0c0 6-5 6-5 11Z"/>
  <path d="M10 26h8m-7 3.5h6M14 22v-7l-4-4m4 4 4-4"/>
  <path class="glint" fill="#fffdf1" stroke-width="1.7" d="M25 1l1.6 4.3L31 7l-4.4 1.6L25 13l-1.7-4.4L19 7l4.3-1.7Z"/>
  <g class="solved"><circle cx="24" cy="9" r="7" fill="#c0fa34"/><path d="m20.5 9 2.5 2.5 4.5-5"/></g>
 </svg>`
 const localStamp=()=>new Date(localDay()*86400000).toISOString().slice(0,10)
 const lampLabel=played=>played?'החידה היומית · לתוצאות של היום':'החידה היומית'
 function button(){
  const played=load('spark-done','')===localStamp()
  return '<button type="button" class="spark-lamp'+(played?' played':'')+'" data-act="spark" title="הניצוץ היומי" aria-label="'+lampLabel(played)+'" aria-haspopup="dialog">'+bulb+'<span>החידה היומית</span></button>'
 }
 const percent=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1})
 const pct=(n,t)=>n>0&&n*2000<t?'&lt;0.1%':n<t&&(t-n)*2000<=t?'&gt;99.9%':percent.format(n/t)
 const number=n=>n.toLocaleString('en-US')
 const stamp=day=>new Date(day+'T12:00:00Z').toLocaleDateString('he-IL',{day:'numeric',month:'long',timeZone:'Asia/Jerusalem'})
 function figure(a){
  if(!a)return ''
  if(a.text)return '<strong>'+esc(a.text)+'</strong>'
  if(a.digits)return '<b dir="ltr">'+esc(a.digits)+'</b>'
  if(a.chests)return a.chests.map((label,i)=>'<div class="spark-chest"><svg aria-hidden="true" viewBox="0 0 54 44" stroke="#141311" stroke-linejoin="round" stroke-width="2.6"><path fill="'+['#c0fa34','#ffda54','#ff94a5'][i]+'" d="M3 16Q3 4 14 4H40Q51 4 51 16V40H3Z"/><path d="M3 18H51M11 5V39M43 5V39" fill="none"/><rect x="17" y="11" width="20" height="22" rx="3" fill="#fffdf1"/><text x="27" y="28" font-size="18" font-weight="950" text-anchor="middle" stroke="none">'+'אבג'[i]+'</text></svg><span class="spark-sr">תיבה '+'אבג'[i]+' </span>'+esc(label)+'</div>').join('')
  if(a.lines)return a.lines.map(s=>'<div>'+esc(s)+'</div>').join('')
  if(a.rows){
   const tiles=a.rows.flatMap((row,y)=>Array.from(row,(v,x)=>v==='1'?'<rect x="'+x+'" y="'+y+'" width="1" height="1"/>':''))
   return '<svg class="spark-grid" role="img" aria-label="משבצות לפי שורות משמאל, אפס מציין חור. '+a.rows.join(', ')+'" viewBox="-.1 -.1 '+(a.rows[0].length+.2)+' '+(a.rows.length+.2)+'" fill="#ffda54" stroke="#141311" stroke-width=".075">'+tiles.join('')+'</svg>'
  }
  if(a.rotations)return '<svg viewBox="0 0 320 86" role="img" aria-label="ארבע זוויות עם נקודה">'+
   [0,90,180,270].map((r,i)=>'<g transform="translate('+(40+80*i)+' 43) rotate('+r+')"><path d="M-23 -28H20V-11H-6V28H-23Z" fill="#ffda54" stroke="#141311" stroke-width="3"/><circle cx="'+(i===2?-14:10)+'" cy="'+(i===2?15:-19)+'" r="5"/></g>').join('')+'</svg>'
  return ''
 }
 function ballot(d){
  const field=d.options?'<div class="spark-opts">'+d.options.map((text,i)=>'<button type="button" aria-pressed="false" data-pick="'+i+'">'+(d.art?.chests?'':'<small>'+'אבגד'[i]+'</small>')+esc(text)+'</button>').join('')+'</div>':
   '<input aria-label="התשובה שלך" '+(d.kind==='number'?'inputmode="numeric" maxlength="5" placeholder="מספר שלם"':'maxlength="32" placeholder="התשובה שלך בעברית"')+' autocomplete="off" spellcheck="false" autocorrect="off">'
  return '<form class="spark-live">'+field+'<p class="spark-note">ניסיון אחד · אחרי השליחה אי אפשר לשנות</p><button class="spark-send" disabled>נעילת התשובה</button><div role="alert"></div><button class="spark-leave" type="button">יציאה ופסילה</button>'+(d.art?.chests?'<p class="spark-luck">בהצלחה לכל המשתתפים!</p>':'')+'</form>'
 }
 function stats(r){
  const {matched,total,passed,failed,won,solution,distribution,why}=r
  const bars=distribution.map(a=>'<div class="spark-line '+(a.correct?'right':a.mine?'wrong':'')+'"><i style="width:'+100*a.n/total+'%"></i><b>'+esc(a.label)+(a.mine&&a.label!=='התשובה שלך'?' · שלך':'')+(a.correct?' ✓':'')+'</b><span dir="ltr">'+number(a.n)+' · '+pct(a.n,total)+'</span></div>').join('')
  const lost=r.forfeit==='left'?'יצאתם בלי לענות':'הזמן נגמר'
  return (r.forfeit?'<p class="spark-loss">'+lost+' · הניסיון נפסל</p>':'')+'<h3 class="spark-verdict">' +(won?'בול! ':'הפתרון הוא ')+esc(solution)+'</h3><p class="spark-why">'+esc(why)+'</p>'+
   '<div class="spark-mine"><strong dir="ltr">'+pct(matched,total)+'</strong><div>'+(r.forfeit?'נפסלו כמוך':'ענו כמוך')+'<br><small>'+number(matched)+' מתוך '+number(total)+' כולל אותך</small></div></div>'+
   '<div class="spark-split"><span>צדקו '+number(passed)+' ('+pct(passed,total)+')</span><span>טעו '+number(failed)+' ('+pct(failed,total)+')</span></div>'+bars+'<p class="spark-note">הנתונים מתעדכנים · חידה חדשה בחצות בישראל</p>'
 }
 let serial=0
 async function share(r,day,button){
  const url=location.origin+'/#daily'
  const text='💡 הניצוץ היומי של סלאדוס · '+stamp(day)+'\n'+(r.won?'פתרתי את החידה!':'הפעם החידה תפסה אותי…')+' מי יצליח?'
  try{
   if(navigator.share)await navigator.share({text,url})
   else{await navigator.clipboard.writeText(text+'\n'+url);button.textContent='הקישור הועתק!'}
  }catch(err){
   if(err.name==='AbortError')return
   const input=document.createElement('input')
   input.readOnly=true;input.value=url;input.setAttribute('aria-label','קישור להעתקה')
   button.replaceWith(input);input.select()
  }
 }
 const running=()=>!!dialog.querySelector('#spark .spark-live')
 async function open(){
  if(running())return
  const seq=++serial,fromLink=location.hash==='#daily'
  modal('הניצוץ היומי','<section id="spark">טוענים את החידה…</section>')
  const el=$('#spark'),close=dialog.querySelector('.modal-return'),token=playerKey()
  const active=()=>dialog.open&&el.isConnected&&serial===seq
  let d,busy=false,timer,deadline=0,wallEnd=0
  const left=()=>Math.max(0,Math.min(deadline-performance.now(),wallEnd-Date.now()))
  function countdown(){
   clearTimeout(timer)
   if(!active())return
   const remain=left(),time=el.querySelector('[role=timer]')
   if(!time)return
   time.textContent=Math.ceil(remain/1000)+' שניות'
   time.classList.toggle('urgent',remain<=7000)
   if(remain<=0){
    if(busy){timer=setTimeout(countdown,150);return}
    el.querySelector('form')?.remove()
    time.textContent='הזמן נגמר'
    timer=setTimeout(()=>request('spark'),150)
   }else timer=setTimeout(countdown,Math.min(200,remain))
  }
  function render(){
   clearTimeout(timer)
   close.hidden=!!d.ticket
   lobbyNews.syncLamp(d.day,!!d.result)
   const day='<div class="spark-day">'+stamp(d.day)+'</div>'
   const clock='<strong role="timer" dir="rtl"></strong>'
   dialog.scrollTop=0
   if(d.locked){
    el.innerHTML=day+'<h3 class="spark-q">הניסיון כבר התחיל</h3><p>אפשר לענות רק בחלון המקורי. אי אפשר להתחיל שוב היום.</p>'+clock
    countdown()
    return
   }
   if(!d.result&&!d.ticket){
    el.innerHTML=day+'<div class="spark-ready">'+bulb+'<h3>יש לכם 30 שניות</h3><p>ניסיון אחד ביום. השעון מתחיל כשתחשפו את החידה. אם תצאו, תרעננו או לא תנעלו תשובה בזמן, הניסיון ייפסל.</p><button class="spark-send" type="button">מתחילים · 30 שניות</button></div>'
    const start=el.querySelector('button')
    start.onclick=()=>{start.disabled=true;request('sparkStart')}
    start.focus({preventScroll:true})
    return
   }
   el.innerHTML='<div class="spark-meta">'+day+(d.result?'התוצאות של היום':clock)+'</div><h3 class="spark-q">'+esc(d.prompt)+'</h3>'+
    (d.art?'<div class="spark-art">'+figure(d.art)+'</div>':'')+(d.result?'<div class="spark-stats">'+stats(d.result)+'</div><button type="button" class="spark-send spark-share">אתגרו חברים בלי לגלות את הפתרון</button>':ballot(d))
   if(d.result){
    el.insertAdjacentHTML('beforeend','<div class="reminder-slot"></div>')
    dailyAlerts.mount(el.querySelector('.reminder-slot'))
    el.querySelector('.spark-share').onclick=e=>share(d.result,d.day,e.currentTarget)
    return
   }
   const form=el.querySelector('form'),send=form.querySelector('.spark-send'),field=form.querySelector('input')
   let answer,composing=false
   if(field){
    field.oninput=()=>{answer=field.value.trim();send.disabled=!answer||busy}
    field.oncompositionstart=()=>{composing=true}
    field.oncompositionend=()=>{composing=false}
   }
   for(const btn of form.querySelectorAll('[data-pick]'))btn.onclick=()=>{
    if(busy||!left())return
    answer=Number(btn.dataset.pick)
    for(const option of form.querySelectorAll('[data-pick]'))option.setAttribute('aria-pressed',String(btn===option))
    send.disabled=false
   }
   form.onsubmit=e=>{
    e.preventDefault()
    if(busy||composing||send.disabled||e.isComposing||!left())return
    send.disabled=true;send.textContent='שולחים…'
    if(field)field.readOnly=true
    request('sparkVote',answer)
   }
   form.querySelector('.spark-leave').onclick=()=>request('sparkLeave')
   countdown()
  }
  async function request(action='spark',answer){
   if(busy||!active())return
   busy=true
   const started=performance.now()
   if(action==='sparkStart')close.hidden=true
   try{
    const next=await roomRequest({action,token,day:d?.day,ticket:d?.ticket,answer})
    if(!active())return
    if(next.end){
     const remaining=next.end-next.now-Math.min(500,(performance.now()-started)/2)
     deadline=performance.now()+remaining
     wallEnd=Date.now()+remaining
    }
    if(d?.result&&next.result&&d.day===next.day){
     if(d.result.total!==next.result.total)el.querySelector('.spark-stats').innerHTML=stats(next.result)
     d=next
     el.querySelector('.spark-error')?.remove()
    }else{
     d=next;render()
     if(action==='sparkVote'&&d.result)play(d.result.won?[440,660,880]:[330,245],.09,'clicks')
    }
   }catch(e){
    if(!active())return
    const form=el.querySelector('form')
    if(form&&action==='sparkVote'&&left()){
     form.querySelector('[role=alert]').textContent=e.status===400?e.message:'אין אישור לשליחה. נסו שוב לפני סוף הזמן.'
     if(form.querySelector('input'))form.querySelector('input').readOnly=false
     const send=form.querySelector('.spark-send')
     send.disabled=false;send.textContent='נעילת התשובה'
    }else{
     close.hidden=false
     const error='<div class="spark-error" role="alert">'+(e.status===409?esc(e.message):'לא הצלחנו לעדכן את הנתונים')+' <button type="button">רענון</button></div>'
     if(d?.result){if(!el.querySelector('.spark-error'))el.insertAdjacentHTML('beforeend',error)}
     else {d=null;el.innerHTML=error}
     el.querySelector('.spark-error button').onclick=()=>request()
    }
   }finally{
    busy=false
    if(active()&&d?.result){clearTimeout(timer);timer=setTimeout(resume,20000)}
   }
  }
  function resume(){
   if(!active()||document.hidden)return
   if(d?.ticket||d?.locked)countdown()
   else request()
  }
  function abandon(){
   if(!d?.ticket)return
   // This is best effort. Even if delivery fails, the server never releases
   // another card and an abandoned ticket expires on its original deadline.
   if(!busy)navigator.sendBeacon?.('/api/room',new Blob([JSON.stringify({action:'sparkLeave',day:d.day,token,ticket:d.ticket})],{type:'application/json'}))
   d=null
   el.replaceChildren()
  }
  function closed(){
   if(active())return
   abandon()
   dialog.removeEventListener('close',closed)
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',resume)
   window.removeEventListener('pagehide',abandon)
   window.removeEventListener('pageshow',resume)
   if(fromLink&&seq===serial&&location.hash==='#daily')history.replaceState(null,'',location.pathname+location.search)
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pagehide',abandon)
  window.addEventListener('pageshow',resume)
  dialog.addEventListener('close',closed)
  await request()
 }
 return {button,open,lampLabel,running}
})()
