// A day is settled on the first visit after midnight, including missed days.
// Each browser can earn at most one win per day. There is no claim endpoint.
const settledThrough=new WeakMap()
async function settleCrews(db,day){
 await ensureDailyTables(db)
 if(settledThrough.get(db)===day)return
 await db.prepare(`INSERT OR IGNORE INTO crew_results(day,red,blue)
  SELECT day,sum(CASE WHEN side=0 THEN points ELSE 0 END),sum(CASE WHEN side=1 THEN points ELSE 0 END)
  FROM crew_scores WHERE day>coalesce((SELECT max(day) FROM crew_results),'') AND day<? GROUP BY day`).bind(day).run()
 settledThrough.set(db,day)
}
async function crewWins(db,player,day){
 await settleCrews(db,day)
 const {wins}=await db.prepare(`SELECT count(*) AS wins FROM crew_scores s JOIN crew_results r ON r.day=s.day
  WHERE s.player=? AND s.points>0 AND ((s.side=0 AND red>blue) OR (s.side=1 AND blue>red))`).bind(player).first()
 return wins
}
// The count and insert run in the same SQL statement. Concurrent joins cannot
// claim an extra seat, and a repeated visit cannot change sides.
const crewInsert=`INSERT INTO crew_scores(day,player,side,points)
 SELECT ?,?,coalesce((SELECT side FROM crew_scores WHERE day=? AND player=?),
 (SELECT count(*)%2 FROM crew_scores WHERE day=?)),?
 WHERE NOT EXISTS(SELECT 1 FROM crew_results WHERE day=?)`
function crewCredit(db,day,player,n,code,rev){
 return db.prepare(crewInsert+` AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND rev=?)
  ON CONFLICT(day,player) DO UPDATE SET points=points+excluded.points`).bind(day,player,day,player,day,n,day,code,rev)
}
async function crewStatus(db,player,now){
 const day=scoreDay(now)
 const wins=await crewWins(db,player,day)
 const mine=db.prepare('SELECT side,points FROM crew_scores WHERE day=? AND player=?').bind(day,player)
 if(!await mine.first())await db.prepare(crewInsert+' ON CONFLICT(day,player) DO NOTHING').bind(day,player,day,player,day,0,day).run()
 const totals=await db.prepare(`SELECT side,sum(points) AS score,sum(CASE WHEN points>0 THEN 1 ELSE 0 END) AS racers,
  max(CASE WHEN player=? THEN points END) AS mine FROM crew_scores WHERE day=? GROUP BY side`).bind(player,day).all()
 const last=await db.prepare(`SELECT s.day,side,points,red,blue FROM crew_scores s JOIN crew_results r ON s.day=r.day
  WHERE s.player=? AND points>0 ORDER BY s.day DESC LIMIT 1`).bind(player).first()
 const self=totals.results.find(r=>r.mine!==null)
 const teams=[0,1].map(i=>{
  const row=totals.results.find(r=>r.side===i)
  return {score:row?.score||0,racers:row?.racers||0}
 })
 return {day,side:self.side,points:self.mine,wins,teams,last:last||null}
}
