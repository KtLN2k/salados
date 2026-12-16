const ZApp=(()=>{
 const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),{icon,runner}=art
 const esc=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const grades='אבגדהו',labels=['','עשרות ויחידות עד 100','חיבור וחיסור עד 100 וכפל','עד 1,000, כפל וחילוק','עד 10,000, סדר פעולות וחלק מכמות','עד 100,000 ושברים שווים','עד מיליון, אחוזים וממוצעים']
 const store=(key,v)=>{try{localStorage.setItem('ziko-'+key,JSON.stringify(v))}catch{}}
 const read=(key,v)=>{try{return JSON.parse(localStorage.getItem('ziko-'+key))??v}catch{return v}}
 const prefs=read('settings',{})
 const config={grade:[1,2,3,4,5,6].includes(prefs.grade)?prefs.grade:2,subject:Object.hasOwn(Ziko.subjects,prefs.subject)?prefs.subject:'mix',runner:[0,1,2,3].includes(prefs.runner)?prefs.runner:0}
 let muted=!!read('mute',false),audio,game=null,clock=null
 const button=(text,act,cls='primary')=>'<button type="button" class="'+cls+'" data-act="'+act+'">'+text+'</button>'
 const opt=(title,type,key,cls)=>'<button class="'+cls+'" data-act="'+type+'" data-value="'+key+'" aria-pressed="'+(config[type]===key)+'">'+title+'</button>'
 const label=s=>'<div class="top-label">'+s+'</div>'
 const say=(msg,bad=false)=>{const el=$('.msg');if(el){el.classList.toggle('note',bad);el.textContent=msg}}
 const gradeText=g=>'כיתה '+grades[g-1]+'׳'
 const num=x=>x.toLocaleString('en-US')
 const bestKey=()=>'best-'+config.grade+'-'+config.subject
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
 function ping(notes){
  if(muted)return
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)()
   if(audio.state==='suspended')audio.resume().catch(()=>{})
   notes.forEach((f,i)=>{
    const s=audio.currentTime+i*.084,tone=audio.createOscillator(),gain=audio.createGain()
    tone.frequency.value=f;tone.type='triangle';tone.connect(gain);gain.connect(audio.destination)
    gain.gain.setValueAtTime(.0001,s);gain.gain.exponentialRampToValueAtTime(.092,s+.015);gain.gain.exponentialRampToValueAtTime(.0001,s+.255);tone.start(s);tone.stop(s+.26)
   })
  }catch{}
 }
 function stopVoice(){if('speechSynthesis' in window)speechSynthesis.cancel()}
 function speak(){
  const q=game?.q
  if(!q)return
  if(!('speechSynthesis' in window))return say('הקראה בעברית אינה זמינה בדפדפן הזה.')
  stopVoice()
  const voices=speechSynthesis.getVoices(),voice=voices.find(v=>/^he|^iw/i.test(v.lang))
  if(voices.length&&!voice)return say('אין במכשיר קול עברי זמין. אפשר להמשיך לקרוא מהמסך.')
  const content=(q.kind==='missing'?'השלימו את המילה. ':'')+q.prompt+' '+(q.kind==='number'?q.display||'':'')
  const spoken=content+(q.choices?' . האפשרויות הן '+q.choices.join(' . '):'')
  const s=new SpeechSynthesisUtterance(spoken.replaceAll('□',' מספר חסר ').replaceAll('−',' פחות ').replaceAll('×',' כפול ').replaceAll('÷',' חלקי ').replaceAll('=',' שווה ').replaceAll('+',' ועוד ').replaceAll('/',' חלקי ').replaceAll('•',' , '))
  if(voice)s.voice=voice
  s.lang='he-IL';s.rate=.88
  s.onerror=e=>{if(game?.q===q&&clock&&!['canceled','interrupted'].includes(e.error))say('ההקראה אינה זמינה במכשיר הזה.')}
  speechSynthesis.speak(s)
 }
 function header(screen){
  $('header').innerHTML='<div>'+(screen==='home'?button(icon('help')+'איך משחקים?','help','help'):button(icon('back')+(game||ZNet.connected()?'יציאה':'חזרה'),'return','back'))+'</div><div>'+
  (screen==='home'?'<a href="/" aria-label="חזרה לסלאדוס"><span>מבית</span><img src="/brand.svg" alt="SALADOS"></a>':'<img class="mini-z" alt="זיקו" width="76" src="/ziko-logo.svg">')+
  '<button type="button" class="sound" data-act="mute" aria-label="'+(muted?'הפעלת צלילים':'השתקה')+'">'+icon(muted?'mute':'volume')+'</button></div>'
 }
 function stop(){cancelAnimationFrame(clock?.frame);clock=null;stopVoice()}
 function sizeToKeyboard(){
  const v=window.visualViewport
  const open=!!v&&v.scale===1&&window.innerHeight-v.height>105
  document.body.classList.toggle('typing',open)
  if(open)document.body.style.setProperty('--play-height',v.height+'px')
  else document.body.style.removeProperty('--play-height')
 }
 window.visualViewport?.addEventListener('resize',sizeToKeyboard)
 sizeToKeyboard()
 function show(screen,html){
  stop();if(dialog.open)dialog.close()
  document.body.dataset.screen=screen;header(screen)
  main.innerHTML=html
  window.scrollTo(0,0)
 }
 function modal(title,body,act='close',cta='הבנתי'){
  dialog.innerHTML='<h2 id="modal-title">'+title+'</h2>'+body+button(cta,act)+(act==='close'?'':button('חזרה','close','link'))
  if(!dialog.open)dialog.showModal()
 }
 function home(){
  game=null
  show('home','<section class="homepage"><div class="hero-art" aria-hidden="true">'+
  '<svg class="streaks" viewBox="0 0 600 540" fill="none"><g transform="rotate(-12 300 280)" stroke-linecap="round"><path d="M38 249H370M7 282H325M115 320H302" stroke="#fffcef" stroke-width="25"/><path d="M75 218H290M56 262H260M30 303H220" stroke="#152343" stroke-width="6"/></g><path d="M462 66L482 17L487 48L535 31L514 66L550 79L488 92" fill="#fffdf1" stroke="#152343" stroke-width="6"/><g stroke="#152343" stroke-linejoin="round" stroke-width="5" fill="#ffce34"><path d="M217 52L225 22L235 50L264 59L236 68L225 99L217 68L185 59Z"/><path d="M540 226L547 201L556 226L580 235L555 242L547 265L540 241L521 235Z"/><path d="M255 455L264 425L277 456L304 465L275 476L265 502L254 474L229 465Z"/></g></svg>'+
  runner(2,'run','last')+runner(3,'run','tail')+runner(1,'run','side')+runner(0,'run')+'</div><div class="copy"><img class="biglogo" src="/ziko-logo.svg" alt="זיקו"><h1>מֵרוֹץ הַמּוֹחוֹת</h1><p>7 אתגרים · 30 שניות לשאלה · כיתות א׳–ו׳</p>'+
  button('יוצאים לדרך '+icon('left'),'setup')+button(icon('group')+'<span>יש לי קוד חדר</span>','join','join')+'</div></section>')
 }
 function setup(focus=''){
  game=null
  const body='<h1>בְּאֵיזוֹ כִּתָּה אַתֶּם?</h1><div class="grades" role="group" aria-label="בחירת כיתה">'+[...grades].map((s,i)=>opt(s+'׳','grade',i+1,'key')).join('')+'</div>'+
   '<h2>מה מתרגלים?</h2><div class="subjects" role="group" aria-label="בחירת מסלול">'+Object.entries(Ziko.subjects).map(([k,v])=>opt(v,'subject',k,'chip')).join('')+'</div>'+
   '<p class="fine" style="margin-top:14px" aria-live="polite">'+(config.subject==='math'?labels[config.grade]:config.subject==='words'?'השלמת מילים, אות ותחום והבנת הנקרא':config.subject==='mix'?'שאלות מכל ארבעת המסלולים':config.subject==='nature'?'חידות על בעלי חיים, חומרים ותופעות':'מסע בין מקומות וסיפורים בארץ')+'</p>'+
   '<h2>עם מי רצים?</h2><div class="cast" role="group" aria-label="בחירת דמות">'+Ziko.runners.map((s,i)=>opt(runner(i,config.runner===i?'run':'idle')+s+'<small>'+['הנועז','המצחיקה','הסקרן','החולמת'][i]+'</small>','runner',i,'tile c'+i)).join('')+'</div>'+
   '<div class="inline">'+button('משחק יחיד '+icon('left'),'start')+button(icon('group')+'פתיחת חדר','create','primary dark')+'</div>'+
   '<div class="fine" style="margin-top:17px">שיא אישי במסלול הזה · '+num(read(bestKey(),0))+' נק׳</div>'
  const html='<section class="panel setup">'+body+'</section>'
  if(focus){$('.setup').innerHTML=body;$('.setup [data-act="'+focus+'"][aria-pressed=true]')?.focus({preventScroll:true})}
  else show('setup',html)
 }
 function begin(retry){
  const recent=read('recent-'+config.grade,[])
  const history=Array.isArray(recent)?recent:[]
  const rows=retry||Ziko.deck(config.grade,config.subject,history)
  game={rows,index:0,total:0,streak:0,log:[],history:history.slice(-200),count:rows.length,practice:!!retry}
  question(rows[0])
 }
 function lane(index,hit=game?.log||[]){
  const pct=Math.min(100,100*index/(game?.count||7))
  return '<div class="lane" aria-hidden="true" style="--p:'+pct+'%"><div class="ground">'+Array.from({length:(game?.count||7)-1},(_,i)=>'<i class="'+(hit[i]?.score?'on':'')+'" style="left:calc('+((i+1)*100/(game?.count||7))+'% - 12px)"></i>').join('')+'</div><div class="flag"></div>'+runner(config.runner,'idle')+'</div>'
 }
 function title(q){
  const sub=q.kind==='missing'?'השלימו את המילה':q.kind==='letter'?'אות ותחום':Ziko.subjects[q.subject]
  return label((game.index===6?'נקודות כפולות · ':'')+sub)+'<h1>'+esc(q.prompt)+'</h1>'+(q.display?'<div class="formula '+(q.kind==='missing'?'fill':q.display.length>16?'long':'')+'">'+esc(q.display)+'</div>':'')
 }
 function question(q,end=Date.now()+Ziko.ms){
  game.q=q;game.misses=0;game.locked=false
  if(!game.online&&!game.practice){
   game.history.push(q.id)
   store('recent-'+config.grade,game.history.slice(-200))
  }
  const k=q.kind,math=k==='number'
  const entry=q.choices?'<div class="answers '+(q.choices.length===3?'three ':'')+(math?'nums':'')+'">'+q.choices.map((c,i)=>'<button class="answer '+(math?'digit':'')+'" data-act="pick" data-value="'+i+'">'+esc(c)+'</button>').join('')+'</div>':
   '<form id="answer-form" autocomplete="off"><input aria-label="התשובה שלי" enterkeyhint="send" autocorrect="off" autocapitalize="off" spellcheck="false" dir="'+(math?'ltr':'rtl')+'" inputmode="'+(math?'numeric':'text')+'" placeholder="'+(math?'מספר':k==='missing'?'השלמה או מילה מלאה':'מילה באות '+q.letter+'׳')+'" maxlength="50"><button aria-label="שליחה" class="primary">'+icon('yes')+'שליחה</button></form>'
  show('play','<section class="game"><div class="bar"><button class="close-mini" data-act="return" aria-label="עזיבת המשחק">'+icon('close')+'</button><span>שאלה '+(game.index+1)+' מתוך '+game.count+'</span><span>'+num(game.total)+' נק׳</span><b class="time" dir="ltr">30.0</b></div><div class="meter"><i></i></div><div class="panel">'+title(q)+entry+
   '<div class="actions">'+button(icon('hint')+'רמז','hint','')+button(icon('volume')+'הקראה','read','')+'</div><div class="msg" role="status">'+(k==='letter'||q.valid||q.multiple?'יש כמה תשובות נכונות. בחרו אחת.':'אפשר לנסות שוב עד שנגמר הזמן.')+'</div></div>'+lane(game.index)+'</section>')
  const field=$('main input')
  if(field){
   field.addEventListener('keydown',event=>{if(event.isComposing&&event.key==='Enter')event.preventDefault()})
   field.oncompositionstart=()=>game.composing=true
   field.oncompositionend=()=>game.composing=false
   game.composing=false
   if(!matchMedia('(pointer:coarse)').matches)field.focus({preventScroll:true})
  }
  clock={end}
  const c=clock,el=$('.time'),i=$('.meter i')
  const tick=()=>{
   if(c!==clock)return
   const left=Math.min(Ziko.ms,Math.max(0,c.end-Date.now()))
   el.textContent=(Math.ceil(left/100)/10).toFixed(1)
   i.style.transform='scaleX('+(left/Ziko.ms)+')'
   if(left<=5000&&!c.hot){c.hot=true;$('.game').classList.add('hurry')}
   if(!left){
    stop()
    if(game.online){freeze();ZNet.sync();return}
    result(null,0)
   }else c.frame=requestAnimationFrame(tick)
  }
  tick()
 }
 function freeze(pending=false){
  game.locked=true
  main.querySelectorAll('.answer,form button').forEach(x=>x.disabled=true)
  if(!pending&&$('main input'))$('main input').disabled=true
 }
 function retry(msg){
  if(!game||!clock)return
  game.misses++
  ping([255,219])
  const fig=$('.lane .buddy')
  if(fig)fig.outerHTML=runner(config.runner,'oops')
  say(game.misses>=2?game.q.hint:msg,true)
  $('main input')?.select()
 }
 function submit(value,b){
  if(!clock||!game||game.locked||game.composing)return
  if(!value.trim())return say('כתבו תשובה כדי לשלוח.')
  const left=clock.end-Date.now()
  if(left<=0)return
  if(game.online){freeze(true);return ZNet.answer(value,b)}
  const q=game.q,hit=Ziko.check(q,value)
  if(!hit){
   if(b){b.classList.add('miss');b.disabled=true}
   const msg=q.kind==='letter'?'נסו מילה אחרת באות '+q.letter+'׳.':q.kind==='missing'?'בדקו שוב את האותיות שחסרות.':'כמעט! ננסה שוב?'
   return retry(msg)
  }
  stop()
  result(hit,left)
 }
 function burst(n){
  if(reduced())return
  for(let j=0;j<n;j++){
   const el=document.createElement('i')
   el.className='burst';el.style.background=art.colors[j%4];el.style.setProperty('--x',Math.random()*98-49+'vw');el.style.setProperty('--y',Math.random()*100-50+'vh')
   el.style.animationDelay=Math.random()*.2+'s';document.body.append(el);setTimeout(()=>el.remove(),1400)
  }
 }
 function result(hit,left,remote){
  const q=game.q,score=remote?remote.mine.score:Ziko.award(hit,config.grade,left,game.streak,game.index,game.misses)
  game.streak=remote?remote.streak:score?game.streak+1:0
  game.total=remote?remote.total:game.total+score
  game.log.push({q,word:hit?.word||'',score})
  const final=game.index+1===game.count,nextName=final?'לתוצאות':'השאלה הבאה'
  const titleText=score?(game.index===6?'כפול ומכופל!':hit.rare>=4?'איזו מילה נדירה!':game.streak>=3?'אי אפשר לעצור אתכם!':game.misses?'הצלחתם בניסיון נוסף!':'בול בפוני!'):'הזמן נגמר. ממשיכים ללמוד!'
  const medals=[!game.misses?'ניסיון ראשון':'',game.streak>1?'רצף של '+game.streak:'',hit?.rare>0?'מילה מיוחדת':'',game.index===6?'ניקוד כפול':''].filter(Boolean)
  const info=score?'<div class="reward">+'+num(score)+'</div>'+(medals.length?'<div class="fine">'+medals.join(' · ')+'</div>':''):''
  const actions=remote?'<div id="next-host"></div>':button(nextName+' '+icon('left'),'next')
  show('result','<section class="game"><div class="panel">'+label('שאלה '+(game.index+1)+' מתוך '+game.count+' · '+num(game.total)+' נקודות')+'<h1>'+titleText+'</h1>'+info+
   '<div class="learn">'+(score?'התשובה שלך':'תשובה אפשרית')+' · <bdi>'+esc(hit?.word||q.answer)+'</bdi></div><div class="explain" dir="auto">'+esc(q.why)+'</div>'+(remote?remote.board:'')+'<div class="inline">'+actions+'</div></div>'+lane(game.index)+'</section>')
  ping(score?[392,493.88,587,784]:[330,294])
  if(score)burst(game.index===6?40:17)
  const sprite=$('.lane .buddy')
  sprite.outerHTML=runner(config.runner,score?'run':'idle')
  const el=$('.lane'),fig=$('.lane .buddy')
  fig.style.transitionDuration=(reduced()?0:Math.min(1.7,.35+score/980))+'s'
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.setProperty('--p',((game.index+1)*100/game.count)+'%')))
  setTimeout(()=>{if(fig.isConnected)fig.outerHTML=runner(config.runner,score?'happy':'idle')},reduced()?1:Math.min(1750,350+score))
 }
 function finish(board=''){
  const n=game.log.filter(x=>x.score).length
  const record=!game.practice&&!game.online&&game.total>read(bestKey(),0)
  if(record)store(bestKey(),game.total)
  const again=game.log.filter(x=>!x.score)
  const review='<div class="recap">'+game.log.map(({q,score,word})=>'<details><summary>'+(score?'✓ ':'☆ ')+esc(q.prompt)+' <bdi>'+esc(q.display||'')+'</bdi></summary><p><bdi>'+esc(word||q.answer)+'</bdi> · '+esc(q.why)+'</p></details>').join('')+'</div>'
  show('finish','<section class="panel">'+runner(config.runner,'win','champion')+'<h1>'+(record?'שיא אישי חדש!':'הגעתם לקו הסיום!')+'</h1><div class="reward">'+num(game.total)+'</div><p>'+(game.online?'סיימתם את המרוץ יחד':n+' תשובות נכונות מתוך '+game.log.length)+'</p>'+board+
   '<div class="inline">'+button('עוד מרוץ','again')+(!game.online&&again.length?button('מתרגלים שוב','train','primary dark'):'')+button('בחירת מסלול','new','link')+'</div>'+review+'</section>')
  burst(40);ping([392,494,587,784,988,1175])
 }
 const actions={
  setup:()=>setup(),mute(){muted=!muted;store('mute',muted);if(muted)stopVoice();else ping([440,660]);header(document.body.dataset.screen)},
  help:()=>modal('איך משחקים בזיקו?','<p>בוחרים כיתה, מסלול ורץ. בכל מרוץ 7 שאלות, ולכל שאלה 30 שניות.</p><p>תשובה נכונה ננעלת ומזכה ב־500 נקודות לפחות. טעיתם? נסו שוב או בקשו רמז. יש בונוס לרצף הצלחות, לפתרון בניסיון הראשון ולמילים נדירות. מכיתה ג׳ יש גם בונוס מהירות קטן.</p><p>השאלה האחרונה שווה כפליים. בחדר גם תשובות זהות זוכות בנקודות. לכל הדמויות אותם סיכויים.</p>'),
  close:()=>dialog.close(),hint:()=>say(game.q.hint),read:speak,
  start:()=>begin(),next:()=>{if(++game.index<game.count)question(game.rows[game.index]);else finish()},
  return:()=>{
   if(document.body.dataset.screen==='finish'){ZNet.leave();home();return}
   if(game||ZNet.connected())modal('לצאת מהמרוץ?',clock?'<p>השעון ממשיך לרוץ בזמן ההתלבטות.</p>':'<p>תחזרו למסך הכניסה של זיקו.</p>','quit','יציאה')
   else home()
  },
  quit:()=>{ZNet.leave();home()},new:()=>{ZNet.leave();setup()},
  again:()=>{if(game.online){ZNet.leave();setup()}else begin()},
  train:()=>begin(game.log.filter(x=>!x.score).map(x=>x.q)),
  pick:b=>submit(game.q.choices[+b.dataset.value],b),
  join:()=>ZNet.joinForm(),create:()=>ZNet.create(),netStart:()=>ZNet.start(),netNext:()=>ZNet.next(),share:()=>ZNet.share()
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]')
  if(!b||b.disabled)return
  const k=b.dataset.act
  if(['grade','subject','runner'].includes(k)){
   config[k]=k==='subject'?b.dataset.value:Number(b.dataset.value)
   store('settings',config);ping([440+config.runner*50]);setup(k)
  }else {
   if(!['mute','read','pick'].includes(k))ping([440])
   actions[k]?.(b)
  }
 })
 document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='answer-form')submit(e.target.querySelector('input').value)
  if(e.target.id==='join-form')ZNet.join(e.target.querySelector('input').value)
 })
 return {home,setup,retry,config,show,button,gradeText,label,say,esc,modal,num,question,result,finish,stop,freeze,clock:()=>clock,game:()=>game,setGame:v=>game=v}
})()
