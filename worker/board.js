const ONLINE_MS=50000
const scoreCalendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'})
function scoreDay(now){
 const parts=scoreCalendar.formatToParts(now)
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-')
}
// Never use a room ticket or a display name to merge public scores.
// A standalone Worker has no upstream account provider. Only use the
// installation's anonymous identifier, never a client-supplied user header.
async function boardPlayer(profile){
 if(typeof profile!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(profile))return null
 const key='guest/'+profile
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('salados/v1/'+key))
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
}
async function lobbyInfo(db,b,who,now){
 if(!who)return problem('יש לרענן את העמוד',400)
 const pulse=presenceWrite(db,who,now)
 const expired=db.prepare('DELETE FROM online_players WHERE player IN (SELECT player FROM online_players WHERE seen<=? LIMIT 64)').bind(now-ONLINE_MS)
 await db.batch([pulse,expired])
 if(b.action==='pulse')return reply({ok:true})
 // The lobby and wardrobe need the local score, not every racer's profile.
 if(b.mode==='lobby'){
  const [{online},points,crew]=await Promise.all([population(db,now),racerPoints(db,who),b.crews===true?crewStatus(db,who,now):undefined])
  return reply({online,points,crew})
 }
 const day=scoreDay(now),mode=['today','total','record'].includes(b.mode)?b.mode:'today'
 const period=mode==='record'?'all':day
 const metric=mode==='total'?'total':'best'
 const columns='nickname,fruit,look,'+metric+' AS score,player=? AS mine'
 const [presence,points,top,mine]=await Promise.all([
  population(db,now),racerPoints(db,who),
  db.prepare('SELECT '+columns+' FROM duel_scores WHERE period=? ORDER BY '+metric+' DESC,player LIMIT 20').bind(who,period).all(),
  db.prepare('SELECT '+columns+',1+(SELECT count(*) FROM duel_scores t WHERE t.period=s.period AND t.'+metric+'>s.'+metric+') AS place FROM duel_scores s WHERE s.period=? AND s.player=?').bind(who,period,who).first()
 ])
 const rows=top.results.map(row=>({...row,place:1+top.results.findIndex(v=>v.score===row.score)}))
 return reply({mode,day,...presence,points,rows,mine:mine||null})
}
// Same revision guard and D1 transaction as the seventh reveal. Polling,
// retries and rematches cannot add another copy of an already credited race.
function awardDuel(db,r,rev){
 if(!r.duel||!r.ranked||r.scored||r.phase!=='results'||r.number!==7||r.length!==7||r.players.length!==2||r.players.some(p=>p.out||!p.player))return []
 const day=scoreDay(r.revealed),ops=[]
 r.scored=day
 for(const p of r.players){
  if(!p.total)continue
  for(const period of [day,'all']){
   ops.push(db.prepare(`INSERT INTO duel_scores(period,player,nickname,fruit,best,total,games,look)
    SELECT ?,?,?,?,?,?,1,? WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND rev=?)
    ON CONFLICT(period,player) DO UPDATE SET
     best=max(duel_scores.best,excluded.best),total=duel_scores.total+excluded.total,
     games=duel_scores.games+1,nickname=excluded.nickname,fruit=excluded.fruit,look=excluded.look`)
    .bind(period,p.player,p.alias||p.name,p.fruit,p.total,p.total,p.look||0,r.code,rev))
  }
 }
 ops.push(db.prepare("DELETE FROM duel_scores WHERE rowid IN (SELECT rowid FROM duel_scores WHERE period<>'all' AND period<? LIMIT 64)").bind(day))
 return ops
}

// Private races credit each revealed round, including endless rooms. Ranked
// duels credit the same final score as the leaderboard. Neither repeated syncs
// nor two seats from the same installation can double-credit a round.
function creditProgress(db,r,rev){
 if(!r.samples||r.phase!=='results'||r.ball||r.kids)return []
 if(r.ranked&&(r.number!==7||r.scored||r.players.some(p=>p.out)))return []
 const credits=new Map()
 for(const p of r.players){
  const n=r.ranked?p.total:p.result?.score
  if(p.player&&!p.out&&n>0)credits.set(p.player,Math.max(credits.get(p.player)||0,n))
 }
 const day=scoreDay(r.revealed)
 return [...credits].flatMap(([player,n])=>[db.prepare(
  'INSERT INTO racer_progress(player,points) SELECT ?,? WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND rev=?) ON CONFLICT(player) DO UPDATE SET points=points+excluded.points'
 ).bind(player,n,r.code,rev),crewCredit(db,day,player,n,r.code,rev)])
}
async function racerPoints(db,player){
 if(!player)return 0
 const row=await db.prepare('SELECT points FROM racer_progress WHERE player=?').bind(player).first()
 return row?.points||0
}
async function dressSeat(db,b,player){
 const [score,wins]=await Promise.all([racerPoints(db,player),player&&b.look>=1000?crewWins(db,player,scoreDay(Date.now())):0])
 return {...allowedLook(b.fruit,b.look,score,wins),player}
}
function presenceWrite(db,who,now){
 return db.prepare('INSERT INTO online_players(player,seen) VALUES (?,?) ON CONFLICT(player) DO UPDATE SET seen=excluded.seen WHERE seen<excluded.seen-8000').bind(who,now)
}
async function population(db,now){
 // Union covers a new search made before the lobby heartbeat and counts each
 // profile once, including when it has several tabs open.
 const status=await db.prepare(`WITH waiting AS
  (SELECT DISTINCT player FROM duel_queue WHERE player IS NOT NULL AND code IS NULL AND expires>?)
  SELECT count(*) AS online,(SELECT count(*) FROM waiting) AS waiting
  FROM (SELECT player FROM online_players WHERE seen>? UNION SELECT player FROM waiting)`).bind(now,now-ONLINE_MS).first()
 return {online:status.online,waitingCount:status.waiting}
}
