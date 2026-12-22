// Server clock, validation, deduplication and totals are authoritative.
// Each room update compares the revision it read before committing to D1.
const TTL=3*60*60*1000, STALE=40000
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const problem=(error,status=400)=>reply({error},status)
const alive=r=>r.players.filter(p=>!p.out)
const numericCode=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
// History masks address the append-only ID index, independent of editorial
// selection. Old tabs can only display topics they previously downloaded.
const priorQuestions=catalog.filter(t=>indexedQuestion(t)||t.redirect).slice(0,1095)
const priorPositions=priorQuestions.map(t=>historyQuestions.indexOf(t.redirect?questionIndex.get(t.redirect):t))
const idsThrough=n=>new Set(historyQuestions.slice(0,n).filter(playable).map(t=>t.id))
const legacyIDs=idsThrough(1094),editionIDs=idsThrough(1200),v8IDs=idsThrough(3023)
const readRaceHistory=mask=>mask?.length===Math.ceil(priorQuestions.length/6)
 ?readHistory(mask,priorQuestions.length).map(i=>priorPositions[i])
 :readHistory(mask,mask?.length===200?1200:mask?.length===504?3023:historyQuestions.length)
function noteRaceHistory(r,b){
 const recent=Array.isArray(b.recent)?b.recent.slice(-14).filter(id=>typeof id==='string'&&playable(questionIndex.get(id))):[]
 const seen=readRaceHistory(b.raceSeen).filter(i=>playable(historyQuestions[i]))
 // Old tabs validate locally before sending. Keep their matches playable.
 if(b.raceSeen?.length===Math.ceil(priorQuestions.length/6))r.legacyRace=true
 if(b.raceSeen?.length===200)r.editionRace=true
 if(b.raceSeen?.length===504)r.v8Race=true
 // Ignore overfull masks so a player cannot choose the room's opening card.
 if(seen.length<=Math.floor(activeQuestions.length/2)){
  r.raceSeen=packHistory([...readRaceHistory(r.raceSeen),...seen],historyQuestions.length)
 }
 if(recent.length)r.avoid=[...new Set([...(r.avoid||[]),...recent])]
}
function addPlayer(r,b,now,style={}){
 const name=r.kids?Ziko.runners[b.fruit]+' '+(r.seq+1):cleanName(b.name)
 if(!nameKey(name)||!/[\p{Letter}\p{Number}]/u.test(name))return 'צריך כינוי עם אות או מספר'
 if(r.phase!=='lobby')return 'המשחק כבר התחיל'
 if(r.players.length>=r.limit)return 'החדר מלא'
 if(r.players.some(p=>nameKey(p.name)===nameKey(name)))return 'הכינוי תפוס בחדר. נסו כינוי אחר'
 const available=(r.limit>10?[...tones,19,42,61,91,126,162,193,234,287,346]:tones).filter(t=>!r.players.some(p=>p.tone===t))
 const tone=available.includes(b.tone)?b.tone:available[0]
 const id=++r.seq
 r.players.push({token:b.token,id,name,tone,fruit:r.kids?validFruit(b.fruit):validFruit(style.fruit),look:style.look||0,player:style.player||null,total:0,answers:[],last:now,done:false})
 if(!r.host)r.host=id
 if(r.ball)noteBallHistory(r,b)
 else if(!r.kids)noteRaceHistory(r,b)
}
async function next(r,now,db){
 if(r.kids){
  if(!r.number)r.deck=Ziko.deck(r.kids.grade,r.kids.subject,r.recent)
  r.q=r.deck.shift()
  r.recent=[...r.recent.slice(-199),r.q.id]
  r.number++;r.phase='play';r.turn=crypto.randomUUID()
  r.start=Date.now()+3000;r.end=r.start+Ziko.ms
  for(const p of r.players){p.done=!!p.out;p.answers=[];p.misses=0;delete p.result}
  return
 }
 if(r.bankVersion!==9){
  // Keep the unplayed part of a running room's deck, including rematches.
  // A question already on screen is still resolved by its original ID.
  if(r.bankVersion===6)r.legacyRace=true
  if(r.bankVersion===7)r.editionRace=true
  if(r.bankVersion===8)r.v8Race=true
  if([4,5,6,7,8].includes(r.bankVersion)){
   r.deck=r.deck.filter(id=>playable(questionIndex.get(id)))
  }else{
   r.deck=activeQuestions.filter(t=>t.id!==r.q?.id).map(t=>t.id)
  }
  if(r.raceSeen)r.raceSeen=packHistory(readRaceHistory(r.raceSeen),historyQuestions.length)
  r.bankVersion=9
 }
 if(r.avoid){
  const fresh=r.deck.filter(id=>!r.avoid.includes(id))
  if(fresh.length)r.deck=fresh
  delete r.avoid
 }
 if(!r.deck.length)r.deck=activeQuestions.map(t=>t.id)
 if(r.legacyRace||r.editionRace||r.v8Race){
  const allowed=r.legacyRace?legacyIDs:r.editionRace?editionIDs:v8IDs
  r.deck=r.deck.filter(id=>allowed.has(id))
  if(!r.deck.length)r.deck=Array.from(allowed)
 }
 let pool=r.deck.map(id=>questionIndex.get(id))
 // Questions the players have not seen come first, in every room.
 const seen=new Set(readRaceHistory(r.raceSeen).map(i=>historyQuestions[i]))
 const fresh=pool.filter(t=>!seen.has(t))
 if(fresh.length&&(r.computer||fresh.length>=Math.min(12,pool.length)))pool=fresh
 if(r.computer){
  // Among those, prefer questions with recorded answers, preserving recent
  // exclusions and the seven distinct rounds on a new database with little
  // or no history. A small played set never brings back a seen question.
  if(!r.played){
   const {results}=await db.prepare("SELECT topic FROM question_counts WHERE answer_key='@total' AND uses>0").bind().all()
   const played=new Set(results.map(row=>row.topic))
   r.played=r.deck.filter(id=>played.has(id))
  }
  const played=new Set(r.played),preferred=pool.filter(t=>played.has(t.id))
  if(preferred.length)pool=preferred
 }
 const t=choosePrompt(pool,r.recent,!r.number)
 r.deck.splice(r.deck.indexOf(t.id),1)
 r.recent=[...r.recent.slice(-7),t.id]
 r.number++;r.phase='play';r.turn=crypto.randomUUID()
 r.q={id:t.id,mode:'rare',main:t.main,prompt:t.prompt,rule:''}
 const counts=await questionCounts(db,t)
 r.q.adjust=await calibrate(db,t,counts)
 r.share=answerShare(t,counts)
 delete r.judged
 for(const p of r.players){delete p.judging;delete p.checkResult;delete p.held;delete p.failedChecks}
 r.start=Date.now()+(r.number===1?4000:0);r.end=r.start+ROUND_MS
 if(r.computer){
  const human=r.players.find(p=>!p.computer),bot=r.players.find(p=>p.computer)
  r.computerMove=computerMove({...t,...r.q},counts,r.start,(human?.total||0)-(bot?.total||0))
 }
 for(const p of r.players){p.done=!!p.out;p.answers=[];delete p.result}
}
function settle(r,now){
 if(r.phase!=='play'||now<r.end&&!alive(r).every(p=>p.done))return false
 // Only an already reserved in-time submission can delay the reveal.
 if(alive(r).some(p=>!p.done&&(p.judging?.until>now||p.held?.until>now)))return false
 if(r.kids){
  for(const p of r.players){
   p.result=p.answers[0]||{word:'',score:0,rare:0}
   p.total+=p.result.score
   p.streak=p.result.score?(p.streak||0)+1:0
   p.done=true;p.answers=[]
  }
  r.phase='results';r.revealed=now
  return true
 }
 const sets=r.players.map(p=>p.out?[]:p.answers)
 r.samples=sets.flatMap((set,i)=>set.length&&!r.players[i].computer?[set[0].key]:[])
 const results=r.unique?tally(sets):sets.map(a=>tally([a])[0])
 r.players.forEach((p,i)=>{
  if(!p.answers.length&&!p.out&&(p.checkResult||p.judging||p.held)){
   results[i].word=p.checkResult||'הבדיקה לא הושלמה'
   results[i].checkFailed=true
  }
  if(r.duel&&results[i].score>(p.best?.score||0)){
   const {word,rank,score}=results[i]
   p.best={word,rank,score}
  }
  // Earlier rounds only: this round's answers are counted after the reveal.
  if(r.share&&results[i].score&&results[i].key)results[i].share={of:r.share.total,pct:r.share.keys[results[i].key]||0}
  p.result=results[i];p.xp=(p.xp||0)+10*(results[i].rank+1);p.total+=results[i].score;p.answers=[];p.done=true
 })
 r.phase='results';r.revealed=now
 return true
}
function maintain(r,now){
 let changed=r.ball?tickBall(r,now):settle(r,now)
 const host=alive(r).find(p=>p.id===r.host)
 if(!host||now-host.last>STALE){
  const replacement=alive(r).find(p=>now-p.last<STALE)
  if(replacement&&r.host!==replacement.id){r.host=replacement.id;changed=true}
 }
 if(r.phase==='lobby'){
  const left=r.players.filter(p=>now-p.last<90000)
  if(left.length!==r.players.length){r.players=left;changed=true}
 }
 return changed
}
function reviewState(r,now){
 if(r.kids||r.ball||r.phase!=='results')return {}
 const field=alive(r)
 const last=!!(r.length&&r.number>=r.length||field.length<2||r.teams&&field.length!==r.players.length)
 const paused=!r.duel&&!last&&field.filter(p=>now-p.last<STALE).length<2
 return {last,autoAt:paused?undefined:r.revealed+REVIEW}
}
function snapshot(r,p,rev,now,note){
 const questionOpen=r.phase!=='lobby'&&(r.phase!=='play'||now>=r.start)
 const revealed=['results','final'].includes(r.phase)
 let q=questionOpen?r.q:null
 if(r.ball&&q&&!revealed){const {correct,...prompt}=q;q=prompt}
 if(r.kids&&q&&!revealed){
  const {id,gap,answer,valid,why,group,...prompt}=q
  q={...prompt,multiple:!!valid}
 }
 // The browser has prompts only. Learned shifts name answer keys, so they
 // wait for the reveal together with the ladder of example answers.
 const bank=!r.ball&&!r.kids&&q&&questionIndex.get(q.id)
 let topic=null
 if(bank){
  const {adjust,...prompt}=q
  q={...prompt,main:prompt.main??bank.main,prompt:prompt.prompt??bank.prompt}
  if(revealed){
   topic={...bank,...r.q}
   q.adjust=adjust
   q.ladder=ladderFor(topic)
  }
 }
 const shown=x=>!revealed?undefined:topic&&x.result?.score?{...x.result,listed:listedAnswer(topic,x.result)}:x.result
 return {code:r.code,rev,now,duel:r.duel,computer:r.computer,reason:r.reason,ranked:r.ranked,replay:r.replay,scoreDay:r.phase==='final'?r.scored:undefined,...reviewState(r,now),ball:r.ball&&publicBall(r.ball),kids:r.kids,teams:!!r.teams,displayKey:r.host===p.id?r.displayKey:undefined,me:p.id,host:r.host,limit:r.limit,length:r.length,phase:r.phase,unique:r.unique,
  number:r.number,turn:r.turn,start:r.start,end:r.end,q,note,revealed:revealed?r.revealed:undefined,
  myStreak:r.kids?p.streak||0:undefined,myMisses:r.kids?p.misses||0:undefined,
  myXP:revealed?p.xp||0:undefined,mine:p.answers.length?[{locked:true}]:[],players:r.players.map(x=>({id:x.id,team:x.team,name:x.name,tone:x.tone,fruit:validFruit(x.fruit),look:x.look||0,total:x.total,
   out:!!x.out,knocked:r.ball?!!x.knocked:undefined,online:!x.out&&(!!x.computer||now-x.last<STALE),done:x.done,best:r.duel&&r.phase==='final'?x.best:undefined,result:shown(x)}))}
}
async function rooms(req,db,kids=false,env={}){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return problem('בקשה לא תקינה')
 if((req.headers.get('sec-fetch-site')||'same-origin')==='cross-site')return problem('בקשה לא תקינה',403)
 const raw=await req.text()
 if(raw.length>2800)return problem('בקשה ארוכה מדי')
 let b
 try{b=JSON.parse(raw)}catch{return problem('בקשה לא תקינה')}
 if(!b||typeof b.token!=='string'||!/^[-a-f0-9]{36}$/.test(b.token))return problem('פרטי הכניסה חסרים',401)
 if(kids){
  b.fruit=[0,1,2,3].includes(b.fruit)?b.fruit:0
  b.teams=false;b.unique=false;b.limit=10
 }
 const now=Date.now(),act=b.action
 if(!kids&&['pushInfo','pushOn','pushOff'].includes(act)){
  try{return await reminderRequest(db,b,await boardPlayer(b.token),req,now,env)}
  catch{return problem('לא הצלחנו לעדכן את התזכורת. נסו שוב',503)}
 }
 if(!kids&&['spark','sparkStart','sparkVote','sparkLeave','sparkStatus'].includes(act))return sparkRequest(db,b,await boardPlayer(b.token),now)
 if(!kids&&['pulse','board'].includes(act))return lobbyInfo(db,b,await boardPlayer(b.token),now)
 if(!kids&&['find','cancelSearch','computer'].includes(act))return findDuel(db,b,now,await boardPlayer(b.profile))
 let style
 if(!kids&&(act==='create'||act==='join')){
  const who=await boardPlayer(b.profile)
  style=await dressSeat(db,b,who)
  if(who)await presenceWrite(db,who,now).run()
 }
 if(act==='create'){
  const r={displayKey:crypto.randomUUID(),teams:b.teams===true&&b.limit!==2,host:0,seq:0,phase:'lobby',number:0,players:[],deck:[],recent:[],
   limit:b.limit===2?2:b.limit===20&&b.teams!==true?20:10,length:[0,5,10,20].includes(b.length)?b.length:10,unique:b.unique!==false,turn:crypto.randomUUID()}
  if(kids){
   if(!Number.isInteger(b.grade)||b.grade<1||b.grade>6||typeof b.subject!=='string'||!Object.hasOwn(Ziko.subjects,b.subject))return problem('בחרו כיתה ומסלול')
   r.kids={grade:b.grade,subject:b.subject}
   r.length=Ziko.rounds
   delete r.displayKey
  }
  if(b.ball===true&&!kids){resetBall(r);r.limit=10;r.length=0;r.teams=false;r.unique=false}
  const err=addPlayer(r,b,now,style)
  if(err)return problem(err)
  await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 50)').bind(now).run()
  for(let i=0;i<6;i++){
   r.code=numericCode()
   const insert=await db.prepare('INSERT OR IGNORE INTO rooms (code,rev,body,expires) VALUES (?,1,?,?)').bind(r.code,JSON.stringify(r),now+TTL).run()
   if(insert.meta.changes)return reply(snapshot(r,r.players[0],1,Date.now()))
  }
  return problem('לא הצלחנו לפתוח חדר. נסו שוב',503)
 }
 if(!/^\d{6}$/.test(b.code))return problem('קוד החדר כולל שש ספרות')
 const received=now
 let job
 for(let retry=0;retry<32;retry++){
  const now=Date.now()
  const row=await db.prepare('SELECT body,rev FROM rooms WHERE code=? AND expires>?').bind(b.code,now).first()
  if(!row)return problem('החדר לא נמצא או שהקוד פג',404)
  const r=JSON.parse(row.body)
  if(!!r.kids!==kids)return problem('אין חדר כזה במשחק הזה',404)
  // A presentation link never acquires a seat, renews a room or authorizes a move.
  if(act==='display'){
   if(!r.displayKey||b.token!==r.displayKey)return problem('קישור הצפייה אינו תקף',403)
   return reply(snapshot(r,{id:-1,answers:[]},row.rev,Date.now()))
  }
  if(b.token===r.displayKey)return problem('קישור לצפייה בלבד',403)
  let me=r.players.find(x=>x.token===b.token),dirty=false,note,suggestion,clarify
  if(act==='answers'){
   // A question's answer list opens to its seated players only after the reveal.
   if(!me||me.out)return problem('כבר יצאת מהחדר הזה',401)
   const t=!r.ball&&!r.kids&&['results','final'].includes(r.phase)&&r.q?.id===b.id&&questionIndex.get(r.q.id)
   if(!t)return problem('התשובות נחשפות בסוף השאלה',409)
   return reply(answerSheet(t))
  }
  if(r.duel&&(!me||!['sync','answer','leave',...replayActions].includes(act)))return problem('הדו־קרב שמור לשני המשתתפים',403)
  if(!me&&act==='join'){
   maintain(r,now)
   const err=addPlayer(r,b,now,style)
   if(err)return problem(err)
   me=r.players.at(-1);dirty=true
  }
  if(!me||me.out)return problem('כבר יצאת מהחדר הזה',401)
  // Every attempt is checked here now. A miss refreshes presence like a poll
  // and writes nothing else, so typos don't contend for the room revision.
  const quiet=act==='sync'||act==='answer'&&!r.kids&&!r.ball
  if(!r.duel&&(now-me.last>10500||!quiet)){me.last=Math.max(now,me.last);dirty=true}
  if(job&&(b.turn!==r.turn||r.phase!=='play'||me.judging?.id!==job.id))return problem('הסיבוב התחלף',409)
  const expired=r.duel?await progressDuel(r,me,now,db,b):maintain(r,now)
  if(r.duel&&(r.phase!=='final'||['open','waiting'].includes(r.replay?.state))&&(now-me.last>4000||!quiet)){me.last=Math.max(now,me.last);dirty=true}
  if(expired)dirty=true
  // Any connected player can advance the room on a poll. The revision
  // comparison below guarantees a single new turn across concurrent polls.
  if(act==='sync'&&!r.duel&&r.phase==='results'&&!r.samples){
   const {last,autoAt}=reviewState(r,now)
   if(autoAt&&now>=autoAt){
    if(last){r.phase='final';r.turn=crypto.randomUUID()}
    else await next(r,now,db)
    dirty=true
   }
  }
  if(r.samples&&['next','final'].includes(act))return problem('המתינו לתוצאות',409)
  if(!['join','sync','leave'].includes(act)&&b.turn!==r.turn)return problem('הסיבוב התחלף',409)
  if(['start','next','final','again'].includes(act)&&me.id!==r.host)return problem('רק המארח יכול לבצע את הפעולה',403)
  if(r.ball&&['next','done','final'].includes(act))return problem('הכדור עובר אוטומטית',409)
  if(replayActions.includes(act)){
   if(!r.duel||r.phase!=='final'||r.reason!=='complete'||!r.replay)return problem('אין משחק חוזר זמין',409)
   const error=replayMove(r,me,now,act)
   if(error)return problem(error,409)
   dirty=true
  }else if(act==='start'){
   if(r.phase!=='lobby'||r.players.filter(x=>now-x.last<STALE).length<2)return problem('צריך לפחות שני שחקנים מחוברים')
   r.players=r.players.filter(x=>now-x.last<STALE)
   if(r.teams){
    if(r.players.length<4||r.players.length%2)return problem('צריך מספר זוגי של שחקנים מחוברים, לפחות ארבעה')
    r.players.forEach((p,i)=>p.team=i%2)
   }
   if(r.ball)dealBall(r,now)
   else await next(r,now,db)
  }else if(r.ball&&act==='answer'){
   if(r.phase!=='play'||now<r.start||now>=r.end)return problem('התור סגור לתשובות',409)
   if(me.knocked||r.ball.holder!==me.id)return problem('הכדור אצל שחקן אחר',403)
   if(!Number.isInteger(b.choice)||b.choice<0||b.choice>=r.q.choices.length)return problem('בחרו תשובה')
   finishBall(r,now,b.choice===r.q.correct?'hit':'wrong',b.choice)
  }else if(act==='answer'&&r.phase==='play'){
   if(typeof b.word!=='string'||b.word.length>50||!b.word.trim())return problem('תשובה לא תקינה')
   // A check that failed on our side is sent once more at its original time,
   // also just after the clock. The player loses neither time nor the round.
   // A retry must be the exact input. Dictionary normalization can collapse
   // distinct answers (e.g. שייק and שיק). Keep no failed text in the room.
   const held=me.held
   const resend=job?.resend??(!r.kids&&received<held?.until&&held.input===await judgeHash(b.word))
   if(me.done||me.answers.length||received<r.start||received>=r.end&&!resend||(!job&&me.judging?.until>now))return problem('הסיבוב סגור לתשובות',409)
   // Consume the hold in the same revision as the new reservation. A different
   // in-time answer starts fresh, and the completed job owns its saved time.
   if(held){delete me.held;dirty=true}
   if(r.kids){
    const hit=Ziko.check(r.q,b.word)
    if(hit){
     me.answers=[{...hit,score:Ziko.award(hit,r.kids.grade,r.end-now,me.streak||0,r.number-1,me.misses)}]
     me.done=true
     settle(r,now)
    }else{
     me.misses++
     note='עוד לא. נסו שוב או קחו רמז!'
    }
   }else{
    const t={...questionIndex.get(r.q.id),...r.q}
    const left=job?.left??(resend?held.left:r.end-received),duration=r.end-r.start
    let answer=evaluateAnswer(t,b.word,left,false,false,duration)
    if(me.checkResult){delete me.checkResult;dirty=true}
    // A short word that names part of a longer listed answer is confirmed
    // first. Tabs from before this server check send no confirmed flag.
    if(answer&&b.confirmed===false){
     clarify=clarificationFor(t,b.word,answer)
     if(clarify){note='האם התכוונת ל״'+clarify+'״?';answer=null}
    }
    if(!answer&&!clarify&&judgeTopic(t)&&judgeText(b.word)){
     const digest=await judgeHash(judgeForm(t,b.word))
     let verdict=r.judged?.[digest]
     const exhausted=me.failedChecks?.includes(digest)
     if(!job&&!verdict&&!exhausted&&alive(r).length>=2){
      // Commit the reservation before spending quota. On CAS contention the
      // network call runs only once, and another seat can still finish.
      const until=received+judgeWindow
      if(now<until){
       const id=crypto.randomUUID()
       me.judging={id,until}
       r.judgeWitness??=crypto.randomUUID()
       const held=await db.prepare('UPDATE rooms SET rev=rev+1,body=? WHERE code=? AND rev=?')
        .bind(JSON.stringify(r),r.code,row.rev).run()
       if(!held.meta.changes)continue
       job={id,until,resend,left,verdict:await judgeAsk(db,env,t,b.word,r.judgeWitness,until)}
       continue
      }
     }
     if(job){
      delete me.judging
      if(!verdict&&now<=job.until&&!job.verdict.unavailable){
       verdict=job.verdict
       r.judged??={}
       // Use the same tier for synonymous new concepts within this turn.
       const same=verdict.key&&Object.values(r.judged).find(x=>x.key===verdict.key)
       r.judged[digest]=verdict=same||verdict
      }
     }
     suggestion=verdict?.suggestion
     answer=judgeAward(t,b.word,verdict,left,duration)
     if(answer)answer.judged=true
     if(!answer){
      if(suggestion)note='האם התכוונת ל״'+suggestion+'״?'
      else if(job?.verdict.offline)note='בדיקת מילים חדשות לא זמינה כרגע. נסו תשובה אחרת'
      else if(job?.verdict.limited)note='המכסה היומית נגמרה. נסו מילה מהמילון'
      else if(!verdict&&job&&!resend){
       note='הבדיקה לא הושלמה. שלחו שוב, הזמן נשמר'
       me.held={input:await judgeHash(b.word),left,until:Date.now()+4000}
      }else if(!verdict){
       if(job&&resend)(me.failedChecks??=[]).push(digest)
       note=resend||exhausted?'הבדיקה לא הושלמה. נסו תשובה אחרת':'הבדיקה לא הושלמה. אפשר לנסות שוב'
      }
      else if(verdict.unclear)note='לא ברור למה התכוונתם. נסו ניסוח מדויק יותר'
      else if(verdict.excluded)note='התשובה לא עומדת בתנאי שבשאלה. נסו שוב'
      else note='התשובה לא התקבלה. נסו רעיון אחר'
      if(!me.held&&(now>=r.end||resend||exhausted)){
       me.checkResult=!verdict?'הבדיקה לא הושלמה':verdict.unclear||suggestion?'נדרשה הבהרה':'התשובה לא התקבלה'
       dirty=true
      }
     }
    }
    if(job)dirty=true
    // Only a matching answer takes the seat out of play. The revision guards concurrent submissions.
    if(answer){
     dirty=true
     // Scoring, duplicates and learning share a concept. The label belongs
     // to the player, including after a confirmed clarification.
     const {key,score,rank,speed,ageBonus}=answer
     const word=b.word.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,'').trim().replace(/\s+/gu,' ')
     me.answers=[{key,word,score,rank,speed,ageBonus,judged:!!answer.judged,derived:!!answer.derived,englishCap:answer.englishCap,shift:t.type==='R'?rank-answer.i:0}]
     me.done=true
     settle(r,now)
    }else if(!clarify){
     // Spelling help comes from the server too. The browser has no answer list.
     const guess=correctionFor(t,b.word)
     suggestion??=guess?.word
     note??=retryText(t,b.word,guess)
     if(now>=r.end&&settle(r,now))dirty=true
    }
   }
  }else if(act==='done'&&r.phase==='play'&&now>=r.start){
   if(me.judging?.until>now)return problem('התשובה בבדיקה',409)
   me.done=true;settle(r,now)
  }else if(act==='leave'){
   if(r.duel){
    if(r.phase==='final'&&r.replay){r.replay.state='left';dirty=true}
    if(r.phase==='results'&&r.number===r.length)r.leftAfterFinish=true
    if(r.phase!=='final'&&!(r.phase==='results'&&r.number===r.length)){
     me.out=true;endDuel(r,now,r.phase==='ready'?'unconfirmed':'abandoned')
    }
   }else{
    if(r.phase==='lobby')r.players=r.players.filter(x=>x!==me)
    else{me.out=true;me.done=true;me.answers=[]}
    maintain(r,now)
    if(!r.ball&&r.phase==='play'&&alive(r).length<2){r.end=now;settle(r,now)}
   }
  }else if(act==='next'){
   if(!r.kids)return problem('המרוץ ממשיך אוטומטית',409)
   if(r.phase!=='results'||r.number>=r.length||alive(r).filter(p=>now-p.last<STALE).length<2)return problem('אי אפשר להמשיך לסיבוב נוסף',409)
   await next(r,now,db)
  }else if(act==='final'){
   if(r.phase!=='results')return problem('אפשר לסיים בין שאלות',409)
   r.phase='final';r.turn=crypto.randomUUID()
  }else if(act==='again'){
   if(r.phase!=='final')return problem('המשחק עוד לא הסתיים',409)
   r.phase='lobby';r.number=0;r.turn=crypto.randomUUID();delete r.q;delete r.share
   r.players=alive(r).filter(x=>now-x.last<STALE)
   if(r.ball)resetBall(r)
   for(const x of r.players){delete x.team;delete x.streak;x.total=0;x.xp=0;x.done=false;delete x.result}
  }else if(!['join','sync','answer','done'].includes(act))return problem('פעולה לא תקינה')
  let rev=row.rev
  if(dirty){
   if(r.samples&&!r.kids&&!r.ball)await ensureDailyTables(db)
   const increments=[...countWrites(db,r,rev),...creditProgress(db,r,rev),...awardDuel(db,r,rev)]
   delete r.samples
   const update=alive(r).length?db.prepare('UPDATE rooms SET rev=rev+1,body=?,expires=? WHERE code=? AND rev=?').bind(JSON.stringify(r),now+TTL,r.code,rev):db.prepare('DELETE FROM rooms WHERE code=? AND rev=?').bind(r.code,rev)
   const saved=increments.length?(await db.batch([...increments,update])).at(-1):await update.run()
   if(!saved.meta.changes)continue
   rev++
  }
  if(act==='leave')return reply({left:true})
  const view=snapshot(r,me,rev,Date.now(),note)
  if(act==='answer'&&view.phase==='play'&&!me.done){
   if(clarify)view.clarify=clarify
   else if(suggestion)view.suggestion=suggestion
  }
  if(view.phase==='play'&&view.q&&!r.ball&&!r.kids&&
     judgeTopic({...questionIndex.get(view.q.id),mode:view.q.mode})){
   // Learned terms remain usable when the provider is disabled.
   view.dictionary=true
   view.judge=!!judgeLimit(env)
   if(me.judging?.until>Date.now())view.checking=true
   if(me.held?.until>Date.now())view.retry=true
  }
  return reply(view)
 }
 return problem('החדר מתעדכן, נסו שוב',503)
}
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname
  if(path==='/api/judge/status'&&req.method==='GET')return reply({configured:!!judgeLimit(env)})
  // Only immutable preview hosts can render the viewport switcher.
  if(files===null&&path==='/screens'&&req.method==='GET'&&/^[a-f0-9]{8}-salados\.versus-magazine\.workers\.dev$/.test(new URL(req.url).hostname)){
   return new Response(previewHTML,{headers:{'content-type':'text/html; charset=utf-8','x-robots-tag':'noindex','cache-control':'no-store'}})
  }
  // Asset-first hosting sends unmatched paths to the Worker. This deployment
  // serves only the Salados room API. The combined build also serves Ziko.
  if(files===null&&path!=='/api/room')return new Response('Not found',{status:404})
  if(path==='/api/room'||path==='/api/ziko'){
   try{return await rooms(req,env.DB,path==='/api/ziko',env)}
   catch(e){console.error('room request',e.message);return problem('תקלה בחיבור לחדר. נסו שוב',503)}
  }
  const asset=files[path==='/'?'/index.html':['/ziko','/ziko/'].includes(path)?'/ziko.html':path]
  if(!asset)return new Response('Not found',{status:404})
  const [mime,body]=asset
  return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(body),c=>c.charCodeAt(0)),{headers:{'content-type':mime,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}})
 }
}
