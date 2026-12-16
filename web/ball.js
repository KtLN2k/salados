const lastBallClient=(()=>{
// Server seats remain in the same place for a full game, including spectators.
const ballArt='<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#141311" stroke-width="4"><circle cx="32" cy="32" r="29" fill="#ff753a"/><path d="M9 48Q50 46 57 18Q64 47 37 59Q21 63 9 48" fill="#ee4530" stroke="none"/><path d="M8 15Q37 24 56 49M47 7Q35 43 17 57M28 4Q34 28 4 35M60 29Q31 29 38 60"/><path d="M13 24Q20 9 32 10" stroke="white" stroke-width="6" stroke-linecap="round"/></svg>'
function ballSeats(players){
 const n=players.length,a=Math.ceil(n/2)
 return players.map((p,i)=>{
  if(n===2)return {x:i?76:24,y:54}
  const upper=i<a,j=upper?i:i-a,len=upper?a:n-a
  const x=50+(j-(len-1)/2)*Math.min(42,100/len)
  return {x,y:(upper?28:76)+Math.abs(x-50)*(upper ? .065 : -.065)}
 })
}
function ballCourt(r){
 const b=r.ball,pts=ballSeats(r.players)
 const players=r.players.map((p,i)=>{
  const hot=b.holder===p.id,won=b.winner===p.id,off=p.knocked||p.out
  const pose=won?'ultimate':hot&&b.outcome==='hit'?'win':hot&&off&&r.phase==='results'?'wrong':off?'loss':hot&&!r.q?'run':'idle'
  const classes='pitch-seat'+(off?' off':'')+(won?' champ':hot?' hot':'')+(p.id===r.me?' self':'')
  const name=labelName(p.name)
  return '<div class="'+classes+'" style="left:'+pts[i].x+'%;top:'+pts[i].y+'%"><span class="pitch-name'+(p.name.length>6?' lengthy':'')+'" title="'+esc(p.name)+'">'+name+'</span>'+
   actor(p.fruit,pose,'pitch-fruit',p.tone,p.look)+(off?'<i class="cross" aria-label="'+(p.out?'יצא':'הודח')+'">×</i>':'')+'</div>'
 }).join('')
 const ribbons=r.phase==='final'?'<div class="pitch-paper" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="left:'+((i*41)%99)+'%;animation-delay:-'+(i%13)*.19+'s"></i>').join('')+'</div>':''
 return '<div class="ball-court" data-count="'+r.players.length+'"><div class="pitch-lines"><i></i></div>'+players+
 '<div class="ball-shadow"></div><div class="flying-ball">'+ballArt+'</div>'+ribbons+'</div>'
}
const levelNames=['חימום','ערנות','אתגר','קשה','מומחים']
function stageIntro(b,remaining,seconds){
 if(!b.newStage||remaining<=1500)return ''
 const level=b.level||Math.min(5,b.round)
 const bars=Array.from({length:5},(_,i)=>'<i'+(i<level?' class="lit"':'')+'></i>').join('')
 return '<div role="status" class="stage-flash" data-level="'+level+'" style="--stage-left:'+Math.min(1400,remaining-1500)+'ms">'+
  '<div class="stage-lockup"><div class="stage-name">שלב <b>'+b.round+'</b></div>'+
  '<div class="stage-difficulty"><span aria-hidden="true">'+bars+'</span>'+levelNames[level-1]+' · '+seconds+' שניות</div></div></div>'
}
function passBall(r){
 const field=$('.ball-court'),orb=$('.flying-ball'),shade=$('.ball-shadow')
 const pts=ballSeats(r.players),b=r.ball
 const spot=id=>{
  const p=pts[r.players.findIndex(x=>x.id===id)]
  if(!p)return {x:50,y:51}
  return {x:p.x+(p.x>=50?-1:1)*(r.players.length===2?12:6),y:p.y+8}
 }
 const from=spot(b.from),to=spot(b.winner||b.holder)
 const remaining=r.start-Date.now()-offset,limit=Math.min(1500,remaining)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const frames=[],shadows=[],h=field.clientHeight,w=field.clientWidth
 const initial=b.from?from:{x:50,y:50}
 const arc=Math.min(.33*h,Math.min(initial.y,to.y)*h/100-18,Math.hypot((initial.x-to.x)*w/100,(initial.y-to.y)*h/100)*.42+12)
 for(let i=0;i<=40;i++){
  const t=i/40,air=4*t*(1-t),y=initial.y+(to.y-initial.y)*t,x=initial.x+(to.x-initial.x)*t
  const left=x+'%',top=y+'%'
  frames.push({left,top:'calc('+top+' - '+air*arc+'px)',transform:'translate(-50%,-50%) rotate('+(initial.x>to.x?-1:1)*720*t+'deg) scale('+(1+.42*air)+')'})
  shadows.push({left,top,opacity:.35-.24*air,transform:'translate(-50%,80%) scale('+(1-.45*air)+')'})
 }
 for(const [el,path] of [[orb,frames],[shade,shadows]]){
  Object.assign(el.style,path.at(-1))
  if(!reduced&&!r.q&&limit>60&&el.animate)el.animate(path,{delay:Math.max(0,remaining-1500),fill:'backwards',duration:Math.min(1050,limit),easing:'linear'})
 }
 if(!reduced&&r.phase==='play'&&r.q)orb.animate?.([{scale:'1.28 .74'},{scale:'.9 1.18'},{scale:'1'}],{duration:305})
}
function throwPanel(r){
 const b=r.ball,me=mySeat(r),name=id=>labelName(r.players.find(p=>p.id===id)?.name)
 const q=r.q,live=r.phase==='play',mine=r.me===b.holder,final=r.phase==='final'
 const holder=name(b.holder),won=b.winner===r.me
 const title=final?(won?'ניצחת!':'הניצחון של '+name(b.winner)):
  !live?({hit:'תשובה נכונה של '+holder+'!',wrong:'טעות! '+holder+' מחוץ למשחק',timeout:'נגמר הזמן של '+holder,left:holder+' מחוץ לחדר'})[b.outcome]:
  !q?'בדרך אל '+holder:mine?'הכדור אצלך!':'הכדור אצל '+holder
 let html='<h2 class="pitch-title" role="status">'+title+'</h2>'
 if(final){
  const answer=b.outcome==='left'||b.outcome==='hit'?'המשחק נגמר בפרישה':(b.outcome==='timeout'?'נגמר הזמן. ':'')+'התשובה הנכונה · '+esc(q.choices[q.correct])
  return html+'<div class="last-win">'+icon('trophy')+'<b>'+name(b.winner)+'</b><span>האחרון במגרש · שלב '+b.round+'</span></div><p class="pitch-result">'+answer+'</p><div class="ball-replay">'+(hosting(r)?btn('עוד משחק בחדר','netAgain','play'):'<b>מחכים למשחק הבא</b>')+btn(net.display?'סיום צפייה':'יציאה מהחדר',net.display?'exit':'netLeave','','link')+'</div>'
 }
 if(!q||b.outcome==='left')return html+'<div class="pass-caption"><div aria-hidden="true"><i></i><i></i><i></i></div><b>'+(b.outcome==='left'?'ממשיכים לשחק':mine?'מוכנים? יש לך '+((r.end-r.start)/1000)+' שניות':'עוד רגע השאלה נפתחת')+'</b></div>'
 const can=live&&mine&&!net.pick&&onlineRemaining()>0
 const opt=q.choices.map((text,i)=>{
  const state=!live&&q.correct===i?' right':!live&&b.picked===i?' miss':net.pick?.choice===i?' committed':''
  return '<button type="button" class="ball-option'+state+'" data-act="throwPick:'+i+'" '+(can?'':'disabled')+'><b aria-hidden="true">'+(state===' right'?'✓':state===' miss'?'×':'אבג'[i])+'</b><bdi>'+esc(text)+'</bdi></button>'
 }).join('')
 const note=me?.knocked?'הודחת · אפשר להמשיך לצפות':mine?'בחירה אחת בלבד':net.display?'עונים מהטלפון בלבד':'רק מי שמחזיק בכדור יכול לענות'
 return html+'<div class="ball-quiz"><span>'+esc(q.topic)+'</span><h1>'+esc(q.prompt)+'</h1>'+(q.display?'<strong dir="ltr">'+esc(q.display)+'</strong>':'')+'</div><div class="ball-answers">'+opt+'</div><div class="pitch-note">'+(live?note:'התשובה הנכונה · '+esc(q.choices[q.correct]))+'</div>'
}
function renderBall(r,old,action){
 const b=r.ball,live=r.phase==='play'
 const key=[r.turn,r.phase,!!r.q,r.host,r.players.map(x=>+x.out).join('')].join('/')
 if(netKey===key){
  if(action==='sync'&&net.pick&&!net.pick.sending)sendBallChoice(net)
  return
 }
 netKey=key;clearInterval(beat)
 if(dialog.open&&old?.phase==='lobby')dialog.close()
 netGame(r)
 const left=r.players.filter(x=>!x.knocked&&!x.out).length
 const seconds=(r.end-r.start)/1000
 const board='<div class="pitch-top"><b>'+ballArt+' כדור אחרון</b><span>שלב '+b.round+'</span><span>במשחק '+left+'/'+r.players.length+'</span><strong dir="ltr">'+(live?seconds:'✓')+'</strong></div>'
 const intro=live&&!r.q?stageIntro(b,r.start-Date.now()-offset,seconds):''
 const html='<div class="pitch-wrap'+(live&&r.me===b.holder&&r.q?' my-pass':'')+'"><div class="pitch-board">'+board+'<div class="throw-clock"><i></i></div>'+ballCourt(r)+intro+'</div><section class="pitch-panel">'+throwPanel(r)+'</section></div>'
 show(html,'#bcaaff')
 if(net.display)document.body.classList.add('projected')
 document.body.classList.add('throwing')
 scorePlayer.scene(true)
 passBall(r)
 if(intro&&old?.turn!==r.turn)play([330,440,554,660,880].slice(0,2+Math.min(3,b.level-1)),.085,'effects')
 if(live&&r.q){
  const bar=$('.throw-clock i'),num=$('.pitch-top strong')
  const tick=()=>{
   const remain=onlineRemaining()
   num.textContent=Math.ceil(remain/1000)
   bar.style.transform='scaleX('+Math.min(1,remain/(1000*seconds))+')'
   bar.classList.toggle('urgent',remain<3000)
   if(!remain)document.querySelectorAll('.ball-option').forEach(x=>x.disabled=true)
  }
  tick();beat=setInterval(tick,70)
 }
 if(r.phase==='final'&&old?.phase!=='final')play([440,554,659,880],.14)
 if(old&&old.host!==r.host&&hosting(r))flagNotice('ניהול החדר עבר אליך')
 scheduleSync()
}
actions.throwPick=i=>{
 const r=net?.state
 if(!r?.ball||net.display||r.phase!=='play'||!r.q||r.ball.holder!==r.me||net.pick||onlineRemaining()<=0)return
 net.pick={turn:r.turn,choice:i}
 document.querySelectorAll('.ball-option').forEach((el,j)=>{el.disabled=true;el.classList.toggle('committed',j===i)})
 sendBallChoice(net)
}
async function sendBallChoice(session){
 const pick=session.pick
 if(!pick||pick.sending||session.state.turn!==pick.turn||onlineRemaining()<=0)return
 pick.sending=true
 await command('answer',{turn:pick.turn,choice:pick.choice})
 pick.sending=false
 if(session===net&&session.pick===pick)scheduleSync(200)
}
return {ballArt,renderBall}
})()
