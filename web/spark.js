const dailySpark=(()=>{
 const bulb=`<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#141311" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M50 4 60 21 79 9 78 30 97 30 85 48 96 62 76 65 80 86 60 78 50 96 39 78 19 87 23 67 4 62 15 47 4 30 25 30 21 9 41 21Z" fill="#ffda39"/><g transform="rotate(10 50 50)"><path d="M40 61C40 54 31 53 31 40a19 19 0 0 1 38 0c0 13-9 14-9 21Z" fill="#fffdf1"/><path d="M40 61H60V68L55 74H45L40 68Z" fill="#bcaaff"/><path d="M48 60V51L43 46M52 60V51L57 46M41 67H59M38 39Q39 32 45 30" fill="none" stroke-width="3"/></g></svg>`
 const button=()=>'<button type="button" class="spark-lamp" data-act="spark" title="הניצוץ היומי" aria-label="הניצוץ היומי">'+bulb+'</button>'
 const pct=(n,t)=>new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1}).format(n/t)
 const number=n=>n.toLocaleString('en-US')
 const stamp=day=>new Date(day+'T12:00:00Z').toLocaleDateString('he-IL',{day:'numeric',month:'long',timeZone:'Asia/Jerusalem'})
 function figure(a){
  if(!a)return ''
  if(a.text)return '<strong>'+esc(a.text)+'</strong>'
  if(a.digits)return '<b dir="ltr">'+esc(a.digits)+'</b>'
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
  const field=d.options?'<div class="spark-opts">'+d.options.map((text,i)=>'<button type="button" aria-pressed="false" data-pick="'+i+'"><small>'+'אבגד'[i]+'</small>'+esc(text)+'</button>').join('')+'</div>':
   '<input aria-label="התשובה שלך" '+(d.kind==='number'?'inputmode="numeric" maxlength="5" placeholder="מספר שלם"':'maxlength="32" placeholder="התשובה שלך בעברית"')+' autocomplete="off" spellcheck="false" autocorrect="off">'
  return '<form>'+field+'<p class="spark-note">ניסיון אחד · אחרי השליחה אי אפשר לשנות</p><button class="spark-send" disabled>נעילת התשובה</button><div role="alert"></div></form>'
 }
 function stats(r){
  const {matched,total,passed,failed,won,solution,distribution,why}=r
  const bars=distribution.map(a=>'<div class="spark-line '+(a.correct?'right':a.mine?'wrong':'')+'"><i style="width:'+100*a.n/total+'%"></i><b>'+esc(a.label)+(a.mine&&a.label!=='התשובה שלך'?' · שלך':'')+(a.correct?' ✓':'')+'</b><span dir="ltr">'+number(a.n)+' · '+pct(a.n,total)+'</span></div>').join('')
  return '<h3 class="spark-verdict">'+(won?'בול! ':'הפתרון הוא ')+esc(solution)+'</h3><p class="spark-why">'+esc(why)+'</p>'+
   '<div class="spark-mine"><strong dir="ltr">'+pct(matched,total)+'</strong><div>ענו כמוך<br><small>'+number(matched)+' מתוך '+number(total)+' כולל אותך</small></div></div>'+
   '<div class="spark-split"><span>צדקו '+number(passed)+' ('+pct(passed,total)+')</span><span>טעו '+number(failed)+' ('+pct(failed,total)+')</span></div>'+bars+'<p class="spark-note">הנתונים מתעדכנים · חידה חדשה בחצות בישראל</p>'
 }
 let serial=0
 async function open(){
  const seq=++serial
  modal('הניצוץ היומי','<section id="spark" aria-live="polite">טוענים את החידה…</section>')
  const el=$('#spark')
  let d,busy=false,timer
  const active=()=>dialog.open&&el.isConnected&&serial===seq
  function render(){
   el.innerHTML='<div class="spark-day">'+stamp(d.day)+' · '+(d.result?'התוצאות של היום':'שאלה אחת ביום')+'</div><h3 class="spark-q">'+esc(d.prompt)+'</h3>'+
    (d.art?'<div class="spark-art">'+figure(d.art)+'</div>':'')+(d.result?'<div class="spark-stats">'+stats(d.result)+'</div>':ballot(d))
   dialog.scrollTop=0
   if(d.result)return
   const form=el.querySelector('form'),send=form.querySelector('.spark-send'),field=form.querySelector('input')
   let answer
   if(field)field.oninput=()=>{answer=field.value.trim();send.disabled=!answer}
   for(const btn of form.querySelectorAll('[data-pick]'))btn.onclick=()=>{
    if(busy)return
    answer=Number(btn.dataset.pick)
    for(const option of form.querySelectorAll('[data-pick]'))option.setAttribute('aria-pressed',String(btn===option))
    send.disabled=false
   }
   form.onsubmit=e=>{
    e.preventDefault()
    if(busy||send.disabled||e.isComposing)return
    send.disabled=true;send.textContent='שולחים…'
    if(field)field.readOnly=true
    request({answer,day:d.day})
   }
  }
  async function request(vote){
   if(busy||!active())return
   clearTimeout(timer);busy=true
   try{
    const next=await roomRequest({action:vote?'sparkVote':'spark',token:playerKey(),...vote})
    if(!active())return
    if(d?.day===next.day&&d.result&&next.result){
     if(d.result.total!==next.result.total)el.querySelector('.spark-stats').innerHTML=stats(next.result)
    }else if(!d||d.day!==next.day||!!d.result!==!!next.result) {
     d=next;render()
     if(vote&&d.result)play(d.result.won?[440,660,880]:[330,245],.09,'clicks')
    }
    d=next
    el.querySelector('.spark-error')?.remove()
   }catch(e){
    if(!active())return
    if(vote&&e.status===400){
     const form=el.querySelector('form')
     form.querySelector('[role=alert]').textContent=e.message
     if(form.querySelector('input'))form.querySelector('input').readOnly=false
     const send=form.querySelector('.spark-send')
     send.disabled=false;send.textContent='נעילת התשובה'
    }else{
     const error='<div class="spark-error" role="alert">'+(e.status===409?'החידה התחלפה בחצות':'לא הצלחנו לעדכן את הנתונים')+' <button type="button">רענון</button></div>'
     if(d?.result){if(!el.querySelector('.spark-error'))el.insertAdjacentHTML('beforeend',error)}
     else {d=null;el.innerHTML=error}
     el.querySelector('.spark-error button').onclick=()=>request()
    }
   }finally{
    busy=false
    if(active()&&d)timer=setTimeout(tick,20000)
   }
  }
  function tick(){
   if(!active())return
   if(!document.hidden&&(d?.result||scoreDate()!==d?.day))request()
   else timer=setTimeout(tick,15000)
  }
  function scoreDate(){return new Date(localDay()*86400000).toISOString().slice(0,10)}
  function resume(){if(!document.hidden)request()}
  document.addEventListener('visibilitychange',resume)
  dialog.addEventListener('close',()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',resume)},{once:true})
  await request()
 }
 return {button,open}
})()
