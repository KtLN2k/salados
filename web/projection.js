const teamNames=['ליים','ענבים']
const teamMark=i=>'<span class="team team'+i+'">'+teamNames[i]+'</span>'
function teamScores(r){
 const sums=[0,0]
 if(r.teams)for(const p of r.players)if(p.team===0||p.team===1)sums[p.team]+=p.total
 return sums
}
function teamTotals(r){
 if(!r.teams)return ''
 const totals=teamScores(r)
 return '<div class="team-score">'+totals.map((v,i)=>'<div class="team team'+i+'">'+teamNames[i]+' <b dir="ltr">'+racePoints(v)+'</b></div>').join('')+'</div>'+(r.players.some(p=>p.out)?'<p>שחקן עזב. המשחק נעצר בסוף הסיבוב כדי לשמור על קבוצות שוות.</p>':'')
}
actions.project=()=>{
 const r=net?.state
 if(!r?.displayKey)return
 const url=inviteURL(r)+'#screen='+r.displayKey
 modal('סלאדוס על מסך גדול','<p>פתחו את קישור הצפייה במחשב שמחובר למסך. כולם רואים את המשחק. עונים בטלפונים בלבד.</p><a class="btn project-open" rel="noopener noreferrer" target="_blank" href="'+esc(url)+'"><b>פתיחה במסך חדש</b></a><br>'+btn('העתקת קישור צפייה','copyScreen','','link')+'<div id="screen-status" role="status"></div>'+btn('חזרה לחדר','close'))
}
actions.copyScreen=async()=>{
 const url=$('.project-open')?.href
 if(!url)return
 const out=$('#screen-status')
 try{await navigator.clipboard.writeText(url);out.textContent='קישור הצפייה הועתק'}
 catch{out.innerHTML='<input class="copy-room" aria-label="קישור צפייה" readonly value="'+esc(url)+'">';out.querySelector('input').select()}
}
async function openDisplay(code,token){
 game={online:true}
 show(tag('צפייה בחדר '+code)+runImg+'<h2>מתחברים למסך…</h2>')
 const session=net={display:true,token,code,state:null,pick:null,offline:false}
 try{
  const data=await roomRequest({action:'display',code,token})
  if(session!==net)return
  netKey='';renderRoom(data);scheduleSync()
 }catch(e){if(session===net){stopRoom();flagNotice(e.status?e.message:'לא הצלחנו להתחבר למסך')}}
}
function showDisplay(r,changed){
 if(changed){
  const t=questionIndex.get(r.q.id)
  show('<section class="display-room">'+tag('שאלה '+r.number+' · '+modeName[r.q.mode])+'<div class="board-clock" dir="ltr"></div><h1>'+esc(t.main)+(t.rule?'<small class="prompt-note">'+esc(t.rule)+'</small>':'')+'</h1><div class="gallery"></div></section>','#fffdf1')
  const draw=()=>{
   const el=$('.board-clock')
   if(el)el.textContent=Math.ceil(onlineRemaining()/1000)
  }
  draw();beat=setInterval(draw,160)
 }
 const gallery=$('.gallery'),state=r.players.map(p=>p.out?'x':Number(p.done)).join('')
 if(gallery.dataset.key!==state){
  gallery.innerHTML=shownPlayers(r).map(p=>'<div class="screen-player '+(p.done?'ready':'')+'">'+actor(p.fruit,p.done?'idle':'run','spectator-fruit',p.tone,p.look)+labelName(p.name)+(r.teams?teamMark(p.team):'')+(p.done?icon('check'):'')+'</div>').join('')
  gallery.dataset.key=state
 }
}
