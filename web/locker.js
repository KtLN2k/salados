// Selections stay in this browser. The server awards points and verifies
// unlocks independently of this cached display on every new race.
const kitTabs=['דמות','צבע','אביזר','לבוש']
const kitTitles=[
 ['תפוח','בננה','אבטיח','תות','אננס','קיווי','לימון','אבוקדו'],
 ['מקורי','דובדבן','קרח','מסטיק','מנטה','ענבים','מנגו','פנינה','אפרסק','לילה'],
 ['בלי אביזר','סרט ראש','כובע מצחייה','אוזניות','כתר','כובע ניאון','כובע צמר','אוזני חתול','קסדת מרוץ','כובע קסם'],
 ['בלי לבוש','צעיף','גופיית מרוץ','קפוצ׳ון','אלוף הזהב','פפיון','חולצת פסים','ג׳ינס','ז׳קט נבחרת','גלימה']
]
const kitLock='<svg class="kit-lock" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M2 9H16V19H2Z M5 9V6a4 4 0 0 1 8 0V9"/></svg>'
const fmtPoints=n=>n.toLocaleString('en-US')
const prizes=unlockAt.flatMap((group,k)=>group.map((at,i)=>({at,title:kitTitles[k][i],k,i}))).filter(p=>p.at).sort((a,b)=>a.at-b.at)
let studio=null
function renderKitButton(){
 const box=$('.open-kit')
 if(!box)return
 box.innerHTML=portrait(soloFruit,'',soloLook)+'<span>הדמות שלי<small>'+(onlineName?labelName(onlineName)+' · ':'')+fmtPoints(kitPoints)+' נק׳</small></span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 21L4 15 17 2 22 7 9 20Z M14 5L19 10M4 15L9 20"/></svg>'
}
function updateCareer(n){
 if(!Number.isSafeInteger(n)||n<0)return
 const changed=n!==kitPoints
 kitPoints=n
 save('career',n)
 const safe=allowedLook(soloFruit,soloLook,n)
 soloFruit=safe.fruit;soloLook=safe.look
 if(changed&&$('#locker'))renderLocker()
 if(changed&&$('.pick-fruit'))refreshFruit()
 const seen=load('career-seen',null)
 if($('.open-kit')){
  const won=prizes.filter(p=>p.at>seen&&p.at<=n)
  if(seen!==null&&won.length)flagNotice('נפתח עכשיו · '+won.slice(0,3).map(p=>p.title).join(' · ')+(won.length>3?' ועוד '+(won.length-3):''))
  save('career-seen',n)
  renderKitButton()
 }
}
function openLocker(){
 if(game||pendingJoin)return
 studio={parts:unpackLook(soloFruit,soloLook),tab:0,pose:0}
 show('<section id="locker"><div class="kit-title"><h1>הדמות שלי</h1><span id="kit-collection"></span></div>'+
 '<div class="kit-work"><div class="kit-stage"><div id="kit-model"></div><div class="kit-poses" role="group" aria-label="תצוגת הדמות">'+['עמידה','ריצה','מהגב','ניצחון'].map((s,i)=>'<button data-act="kitPose:'+i+'">'+s+'</button>').join('')+'</div></div>'+
 '<div class="kit-rack"><div id="kit-progress"></div><div class="kit-tabs" role="group" aria-label="אפשרויות עריכה">'+kitTabs.map((s,i)=>'<button data-act="kitTab:'+i+'">'+s+'</button>').join('')+'</div><div id="kit-items"></div><div id="kit-info" aria-live="polite"></div>'+
 '<div class="kit-name"><label for="kit-alias">כינוי</label><input id="kit-alias" class="player" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="14" enterkeyhint="done" placeholder="בחרו כינוי" value="'+esc(onlineName)+'"><button data-act="nick:0" aria-label="הגרלת כינוי">'+dice+'</button></div>'+
 '<p class="kit-privacy">הכינוי יוצג ליריב ובטבלת המובילים. הימנעו מפרטים אישיים.</p><div id="err" class="err" role="alert"></div>'+
 '<div class="kit-footer">'+btn('שמירה','saveKit','check')+'<button data-act="resetKit">ביטול שינויים</button></div></div></div>'+
 '<details><summary>איך פותחים עוד פריטים?</summary><p>נקודות ממרוצי מילים מצטברות גם במשחק עם חברים ובמשחק חוזר. בראש בראש מדורג צריך להשלים את כל שבע השאלות. בכדור אחרון אין נקודות מרחק. הפתיחות נשארות כשמתחלף היום, והניקוד לא יורד כשמחליפים פריט.</p><p>ההתקדמות מקושרת לדפדפן הזה. ניקוי נתוני האתר ינתק את הגישה אליה. כל הדמויות שוות במהירות ובניקוד.</p></details></section>')
 renderLocker()
 refreshHall()
}
function previewKit(){
 const [id]=studio.parts,look=packLook(studio.parts),pose=studio.pose
 const art=pose===2?rearArt.render({id:1,fruit:id,look,tone:0,result:{score:0,rank:-1}}):actor(id,['idle','run',null,'win'][pose],'kit-actor',0,look)
 $('#kit-model').innerHTML='<div class="kit-top"><b>'+kitTitles[0][id]+'</b><span>'+cast[id][1]+'</span></div><div class="kit-runner">'+art+'</div>'
 document.querySelectorAll('.kit-poses button').forEach((b,i)=>b.setAttribute('aria-pressed',i===pose))
}
function renderLocker(){
 const {parts,tab}=studio
 const next=prizes.find(p=>p.at>kitPoints)
 const pct=next?100*kitPoints/next.at:100
 const onShelf=prizes.filter(p=>p.at<=kitPoints).length
 const total=unlockAt.flat().length-2
 $('#kit-collection').textContent=(total-prizes.length+onShelf)+' מתוך '+total+' באוסף'
 $('#kit-progress').innerHTML='<div><strong>'+fmtPoints(kitPoints)+' נק׳</strong><span>'+(next?'<button data-act="nextPrize">הבא · '+next.title+' ב־'+fmtPoints(next.at)+'</button>':'כל הפריטים פתוחים!')+'</span></div><div class="kit-meter"><i style="width:'+pct+'%"></i></div>'
 previewKit()
 document.querySelectorAll('.kit-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
 const {activeElement}=document
 const focused=activeElement.closest('#kit-items')?activeElement.dataset.act:null
 // Keep saved IDs stable while placing available and lower-cost items first.
 const order=kitTitles[tab].map((_,i)=>i).sort((a,b)=>unlockAt[tab][a]-unlockAt[tab][b])
 $('#kit-items').className=tab?'shelf-ten':''
 $('#kit-items').innerHTML=order.map(i=>{
  const name=kitTitles[tab][i]
  const option=parts.slice();option[tab]=i
  const cost=unlockAt[tab][i],locked=cost>kitPoints
  const pic=tab===1?'<i class="kit-swatch" style="--pigment:'+(i?racePaint[i][0]:cast[parts[0]][2])+'"></i>':portrait(option[0],'',tab===0?0:packLook(option))
  return '<button aria-pressed="'+(parts[tab]===i)+'" aria-label="'+name+(locked?' · נפתח ב־'+cost+' נקודות':'')+'" data-act="kitItem:'+i+'" class="'+(locked?'locked-item':'')+'">'+pic+'<span>'+name+'</span>'+(locked?'<small>'+kitLock+fmtPoints(cost)+'</small>':'')+'</button>'
 }).join('')
 if(focused)$('#kit-items [data-act="'+focused+'"]')?.focus({preventScroll:true})
 const need=parts.map((v,k)=>unlockAt[k][v])
 const required=Math.max(...need)
 const pending=required>kitPoints
 const k=need[tab]>kitPoints?tab:need.indexOf(required)
 $('#kit-info').innerHTML=pending?kitLock+'<b>'+kitTitles[k][parts[k]]+'</b> · חסרות '+fmtPoints(need[k]-kitPoints)+' נק׳ <button data-act="skipLocked">הסרת נעולים</button>':'<b>'+kitTitles[tab][parts[tab]]+'</b> · זמין לשימוש'
 const submit=$('#locker [data-act=saveKit]')
 submit.disabled=pending
 submit.querySelector('b').innerHTML=pending?kitLock+'תצוגה מקדימה':icon('check')+'שמירה'
}
actions.nextPrize=()=>{
 const reward=prizes.find(p=>p.at>kitPoints)
 if(!reward)return
 studio.tab=reward.k
 studio.parts[reward.k]=reward.i
 renderLocker()
}
actions.kitPose=i=>{studio.pose=i;previewKit()}
actions.kitTab=i=>{studio.tab=i;renderLocker()}
actions.kitItem=i=>{studio.parts[studio.tab]=i;renderLocker()}
actions.skipLocked=()=>{
 const old=unpackLook(soloFruit,soloLook)
 studio.parts=studio.parts.map((id,k)=>unlockAt[k][id]>kitPoints?old[k]:id)
 renderLocker()
}
actions.resetKit=()=>{
 studio.parts=unpackLook(soloFruit,soloLook)
 $('#kit-alias').value=onlineName
 $('#err').textContent=''
 renderLocker()
}
actions.saveKit=()=>{
 if(!$('#locker')||studio.parts.some((v,k)=>unlockAt[k][v]>kitPoints))return
 const field=$('#kit-alias'),name=cleanName(field.value)
 if(name&&!validAlias(name)){
  $('#err').textContent='בחרו 2 עד 14 תווים, כולל אות ועד 4 ספרות'
  field.setAttribute('aria-invalid','true');field.focus();return
 }
 soloFruit=draftFruit=studio.parts[0];soloLook=packLook(studio.parts)
 onlineName=name
 save('public-name',name);save('fruit',soloFruit);save('look',soloLook)
 studio=null;home();flagNotice('הדמות נשמרה')
}
