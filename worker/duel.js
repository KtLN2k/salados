// Claim two per-tab tickets and create a single room in the same transaction.
// A computer seat is opt-in only. Claim the same queue ticket as a human
// pairing so a simultaneous match, cancellation or retry cannot fork a room.
const COMPUTER_WAIT=10000
const WAIT_LEASE=8500,PAIR_GRACE=11500,REVIEW=5000,DUEL_STALE=22000
async function findDuel(db,b,now,who){
 const token=b.token,computer=b.action==='computer'
 if(b.action==='cancelSearch'){
  // Cover a cancelled fetch arriving out of order, or a race with a match.
  await db.prepare("INSERT INTO duel_queue(token,fruit,joined,heartbeat,code,expires) VALUES (?,0,0,0,'',?) ON CONFLICT(token) DO UPDATE SET code='',expires=excluded.expires WHERE code IS NULL").bind(token,now+60000).run()
  const ticket=await db.prepare('SELECT code FROM duel_queue WHERE token=?').bind(token).first()
  return reply({cancelled:true,code:ticket?.code||null})
 }
 if(b.profile!==undefined&&(!who||!validAlias(b.nickname)))return problem('בחרו כינוי בן 2 עד 14 תווים, בלי פרטים אישיים')
 // Revalidate only on enqueue. The stored ticket owns its original appearance.
 const existing=await db.prepare('SELECT player,code,expires,heartbeat,fruit,look FROM duel_queue WHERE token=?').bind(token).first()
 if(existing?.code)return reply({code:existing.code,now:Date.now()})
 if(existing?.code==='')return reply({cancelled:true})
 if(existing&&existing.player!==who)return problem('יש לרענן את החיפוש',400)
 if(computer&&(!who||!existing||existing.expires<=now))return reply({cancelled:true})
 if(!computer&&(!existing||existing.heartbeat<now-2900)){
  const style=existing??await dressSeat(db,b,who)
  const cleanup=db.prepare('DELETE FROM duel_queue WHERE token IN (SELECT token FROM duel_queue WHERE expires<? LIMIT 40)').bind(now)
  // One active queue position per browser, even when two tabs race.
  const enqueue=db.prepare(`INSERT INTO duel_queue(token,fruit,joined,heartbeat,expires,player,nickname,look)
   SELECT ?,?,?,?,?,?,?,? WHERE ? IS NULL OR NOT EXISTS
    (SELECT 1 FROM duel_queue WHERE player=? AND code IS NULL AND expires>? AND token<>?)
   ON CONFLICT(token) DO UPDATE SET heartbeat=excluded.heartbeat,expires=excluded.expires,
    joined=CASE WHEN duel_queue.expires<=excluded.heartbeat THEN excluded.joined ELSE duel_queue.joined END
    WHERE code IS NULL AND heartbeat<?`)
   .bind(token,style.fruit,now,now,now+WAIT_LEASE,who,who?b.nickname:null,style.look,who,who,now,token,now-2900)
  await db.batch([cleanup,enqueue,...(who?[presenceWrite(db,who,now)]:[])])
 }
 for(let i=0;i<4;i++){
  const ticket=await db.prepare('SELECT * FROM duel_queue WHERE token=?').bind(token).first()
  if(ticket?.code)return reply({code:ticket.code,now:Date.now()})
  if(ticket?.code==='')return reply({cancelled:true})
  if(!ticket||ticket.expires<=now){
   if(who&&await db.prepare('SELECT 1 FROM duel_queue WHERE player=? AND token<>? AND code IS NULL AND expires>? LIMIT 1').bind(who,token,now).first())
    return reply({waiting:true,anotherTab:true,...await population(db,now)})
   return reply({cancelled:true})
  }
  const computerAt=ticket.joined+COMPUTER_WAIT
  if(computer&&now<computerAt)return reply({waiting:true,now:Date.now(),computerAt})
  const other=computer?{token:crypto.randomUUID(),fruit:(ticket.fruit+1+rand(unlockAt[0].length-1))%unlockAt[0].length,nickname:'המחשב'}:await db.prepare('SELECT token,fruit,player,nickname,look FROM duel_queue WHERE code IS NULL AND token<>? AND expires>? AND ((player IS NULL AND ? IS NULL) OR (player IS NOT NULL AND player<>?)) ORDER BY joined,token LIMIT 1').bind(token,now,ticket.player,ticket.player).first()
  if(!other)return reply({waiting:true,now:Date.now(),computerAt,...(!existing||b.population?await population(db,now):{})})
  const code=numericCode(),names=shuffle(nicknames)
  const r={code,host:0,seq:0,phase:'lobby',number:0,players:[],deck:[],recent:[],limit:2,length:7,unique:false,teams:false,turn:crypto.randomUUID()}
  for(const seat of [other,ticket]){
   let name=seat.nickname||names.pop()
   if(r.players.length&&nameKey(r.players[0].name)===nameKey(name))name=cleanName(name.slice(0,11))+' ·2'
   if(addPlayer(r,{name,token:seat.token},now,seat))return problem('צריך לבחור כינוי אחר')
   r.players.at(-1).alias=seat.nickname
  }
  r.ranked=!!(ticket.player&&other.player)
  r.duel=true;r.host=0;r.phase='ready';r.readyUntil=now+PAIR_GRACE
  if(computer){
   r.computer=true
   r.players[0].ready=true
   r.players[0].computer=true
  }
  const body=JSON.stringify(r)
  // The computer has no queue row or public identity.
  const second=computer?token:other.token
  const created=db.prepare('INSERT OR IGNORE INTO rooms(code,rev,body,expires) SELECT ?,1,?,? WHERE (SELECT count(*) FROM duel_queue WHERE token IN (?,?) AND code IS NULL AND expires>?)=?')
   .bind(code,body,now+TTL,token,second,now,computer?1:2)
  const assign=db.prepare('UPDATE duel_queue SET code=?,expires=? WHERE token IN (?,?) AND code IS NULL AND EXISTS (SELECT 1 FROM rooms WHERE code=? AND rev=1 AND body=?)')
   .bind(code,now+120000,token,second,code,body)
  const [made]=await db.batch([created,assign,db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 30)').bind(now)])
  if(made.meta.changes)return reply({code,now:Date.now()})
 }
 return reply({waiting:true,now:Date.now()})
}
function endDuel(r,now,reason){
 r.phase='final';r.turn=crypto.randomUUID()
 r.reason=reason;r.revealed=now
 if(reason==='complete'&&!r.computer)r.replay={state:r.leftAfterFinish?'left':'open',until:now+90000}
 if(reason==='abandoned'||reason==='unconfirmed'){
  r.q=null;delete r.samples;delete r.avoid;delete r.share
  for(const p of r.players){p.answers=[];delete p.result}
 }
}
async function progressDuel(r,me,now,db,b){
 if(r.phase==='final'){
  if(r.replay&&['open','waiting'].includes(r.replay.state)&&now>=r.replay.until){
   r.replay.state='expired'
   return true
  }
  return false
 }
 if(r.phase==='ready'){
  if(now>=r.readyUntil){endDuel(r,now,'unconfirmed');return true}
  if(me.ready||b.action==='leave')return false
  me.ready=true
  // Merge both players' history without exposing it in snapshots.
  noteRaceHistory(r,b)
  if(r.players.every(p=>p.ready))await next(r,now,db)
  return true
 }
 if(r.phase==='results'&&r.number===r.length&&now>=r.revealed+REVIEW){
  endDuel(r,now,'complete');return true
 }
 const gone=r.players.find(p=>!p.computer&&(p.out||now-p.last>=DUEL_STALE))
 if(gone&&!(r.phase==='results'&&r.number===r.length)){
  gone.out=true;endDuel(r,now,'abandoned');return true
 }
 if(r.phase==='results'&&now>=r.revealed+REVIEW){
  await next(r,now,db);return true
 }
 // The move is fixed before the human can submit and uses its scheduled
 // timestamp even if a late poll delivers it after the clock runs out.
 if(r.phase==='play'&&r.computerMove&&now>=r.computerMove.at){
  const seat=r.players.find(p=>p.computer)
  seat.answers=[r.computerMove.answer]
  seat.done=true
  delete r.computerMove
  settle(r,now)
  return true
 }
 return settle(r,now)
}

// Sample anonymous player choices in proportion to their frequency. Only
// display curated labels, never raw player text, profile data or custom phrases.
// Sparse counts are blended with the editorial bands, so one earlier player's
// word does not become the computer's habit. The level follows the score gap
// at the start of the question: a trailing player meets commoner, slower
// answers, and a leading player meets rarer, faster ones. Neither changes how
// the player's own answer is scored.
function computerMove(topic,counts,start,lead=0){
 const entries=topic.entries.filter(e=>!e.derived)
 const total=entries.reduce((n,e)=>n+(counts.get(e.key)||0),0)
 const basic=entries.filter(e=>e.i<=2)
 const pick=()=>{
  if(total&&rand(total+20)<total){
   let draw=rand(total)
   const previous=entries.find(e=>(draw-=counts.get(e.key)||0)<0)
   if(previous)return previous
  }
  return basic[rand(basic.length)]
 }
 const level=computerLevel(lead)
 let entry=pick()
 if(level){
  const other=pick()
  if(level*(effectiveRank(topic,other)-effectiveRank(topic,entry))>0)entry=other
 }
 const delay=level<0?6000+rand(12001):level>0?2500+rand(6501):3500+rand(9501)
 const {word,key,score,rank,speed,ageBonus}=evaluateAnswer(topic,entry.word,ROUND_MS-delay,false,false)
 return {at:start+delay,level,answer:{word,key,score,rank,speed,ageBonus,shift:rank-entry.i}}
}
function computerLevel(lead){
 return lead<-150?-1:lead>150?1:0
}

const replayActions=['offer','accept','decline','withdraw']
function replayMove(r,me,now,act){
 const offer=r.replay,peer=r.players.find(p=>p.id!==me.id)
 if(now>=offer.until||r.leftAfterFinish)return 'ההזמנה כבר לא זמינה'
 if(act==='offer'){
  if(offer.state!=='open'||now-peer.last>=DUEL_STALE)return 'אין יריב זמין למשחק חוזר'
  r.replay={state:'waiting',by:me.id,until:now+25000}
  return
 }
 if(offer.state!=='waiting'||(act==='withdraw')!==(offer.by===me.id))return 'ההזמנה השתנתה'
 if(act!=='accept'){offer.state=act==='decline'?'declined':'withdrawn';return}
 if(now-peer.last>=DUEL_STALE)return 'היריב התנתק'
 // Keep the two original seats and question deck. No third player can claim the match.
 r.phase='ready';r.number=0;r.ranked=false;r.turn=crypto.randomUUID()
 r.readyUntil=now+PAIR_GRACE
 for(const key of ['replay','reason','q','revealed','start','end','scored'])delete r[key]
 for(const p of r.players){
  p.total=0;p.xp=0;p.answers=[];p.done=false;p.ready=p===me
  delete p.result;delete p.best
 }
}
