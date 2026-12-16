// Keep legacy snapshots readable. Live games can only be created by the server.
function localDay(now=Date.now()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
 const get=k=>Number(parts.find(p=>p.type===k).value)
 return Date.UTC(get('year'),get('month')-1,get('day'))/86400000
}
function dailyDeck(day){
 // Keep the seven IDs from v11 until Israel midnight on the rollout day.
 // A resumed run stores answers by position, including the timed-out ones.
 if(day===Date.UTC(2026,11,15)/86400000)return [
  'meals','trades','lex573d5c4bbe9c','capitalsasia','qbe1b0f52b6f8','clocks','link7e423ba160b0'
 ].map(id=>({...questionIndex.get(id),mode:id==='clocks'?'new':'rare'}))
 let seed=(day*123457+57)>>>0
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pool=activeQuestions.slice(),out=[]
 for(let i=0;i<7;i++){
  const eligible=pool.filter(t=>!out.some(q=>q.domain===t.domain||familyOf(q)===familyOf(t))&&(
   i===2?!!t.lex:i===5?t.domain==='time':!t.lex&&t.domain!=='time'&&(i>0||t.edited&&!t.prefix&&!t.broad&&['food','life','child','local'].includes(t.domain))))
  const t=eligible[Math.floor(random()*eligible.length)]
  if(!t)throw Error('Not enough distinct daily domains')
  out.push({...t,mode:t.type==='T'?(random()>.5?'new':'old'):t.type==='H'?'history':'rare'})
 }
 return out
}
// Picks saved through v12 had a 20-second budget and no duration field.
// Only a question already in progress keeps that original deadline.
function dailyDuration(d){
 return d.durationMs===ROUND_MS?ROUND_MS:20000
}
function replayDailyAnswer(topic,pick){
 if(typeof pick?.word!=='string')return null
 const duration=dailyDuration(pick)
 const left=Math.max(0,Math.min(duration,Number(pick.left)||0))
 return evaluateAnswer(topic,pick.word,left,false,false,duration)
}
function todayRun(day=localDay()){
 const d=load('daily-v1',null)
 if(d?.day!==day||!Array.isArray(d.picks)||d.picks.length>7)return {day,picks:[],until:0}
 return d
}
function recordXP(name,id,xp,total,day){
 const key='xp-v1-'+nameKey(name)
 const current=load(key,{xp:0,games:0,meters:0,recent:[],streak:0,day:null})
 if(!id||current.recent.includes(id)||day!=null&&current.day===day)return current
 if(day!=null&&day!==current.day){
  current.streak=day===current.day+1?current.streak+1:1
  current.day=day
 }
 current.recent=[...current.recent.slice(-24),id]
 current.xp+=xp;current.games++;current.meters+=total
 save(key,current)
 return current
}
function recordStrip(name,id,xp=0,total=0,day=null){
 const v=recordXP(name,id,xp,total,day),level=1+Math.floor(v.xp/500)
 const streak=v.day!==null&&v.day>=localDay()-1?v.streak:0
 return '<div class="experience"><div><strong>רמה '+level+'</strong><span dir="ltr">'+v.xp%500+' / 500 XP</span></div><div class="xp-line"><i style="width:'+(v.xp%500/5)+'%"></i></div><small>'+v.games+' משחקים · '+v.meters.toLocaleString('en-US')+' מטרים'+(streak?' · רצף יומי '+streak:'')+(xp?' · <bdi>+'+xp+' XP</bdi>':'')+'</small></div>'
}
