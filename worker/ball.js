// A throw has three stages: travel (question hidden), one choice, shared reveal.
// Survivors stay in arena order. Only the shuffled private queue determines turns.
function resetBall(r){
 r.ball={round:0,queue:[],holder:0,from:0}
 for(const p of r.players)delete p.knocked
}
const contenders=r=>alive(r).filter(p=>!p.knocked)
// A hard per-room cycle survives replays. Browser history is a soft preference
// so overlapping histories never make the game stall or expose private queues.
const ballLevels=Array.from({length:5},()=>[])
// Clock, calendar and arithmetic packs have many independent families.
// Space them like a single kind of task even when their titles differ.
const ballStyles=ballCards.map(({family,level},i)=>{
 ballLevels[level-1].push(i)
 if(/^(ticks-|days-|scene-clock-)/.test(family))return 'calendar'
 if(family.startsWith('scene-story-'))return 'story'
 if(/^(compass-|distance-)/.test(family))return 'map'
 return family.split('-')[0]
})
function noteBallHistory(r,b){
 // Original v3 clients pack six flags per character for 3000 positions.
 const seen=readHistory(b.ballSeen,b.ballSeen?.length===500?3000:b.ballSeen?.length===584?3500:ballCards.length)
 if(seen.length&&seen.length<=2800){
  const avoid=r.ballAvoid??=[]
  for(const i of seen)avoid[i>>>5]|=1<<(i&31)
 }
 if(Array.isArray(b.lastBall)){
  const ids=b.lastBall.slice(-12).filter(n=>Number.isInteger(n)&&n>=0&&n<ballCards.length)
  r.ballLast=[...new Set([...(r.ballLast||[]),...ids])].slice(-120)
 }
}
function drawBallCard(r){
 if(r.ballDeckVersion!==3){
  r.deck=[];r.recent=[];r.ballUsed=0;r.ballDeckVersion=3
 }
 if(r.ballUsed===ballCards.length){
  r.deck=[];r.ballUsed=0;delete r.ballAvoid;delete r.ballLast
 }
 const goal=Math.min(r.ball.round,5)
 const recent=r.recent.map(i=>ballCards[i])
 const families=new Set(recent.map(c=>c.family)),topics=new Set(recent.slice(-3).map(c=>c.topic))
 const answers=new Set(recent.slice(-5).map(c=>c.answers[0]))
 const lastStyles=new Set(r.recent.slice(-2).map(i=>ballStyles[i]))
 const latest=new Set(r.ballLast)
 if(r.recent.length<12)for(const i of latest)families.add(ballCards[i].family)
 // Keep everyone in a rotation at the same level while stock lasts. Prefer
 // harder unused levels on exhaustion, then finish the remaining cards.
 const levels=[1,2,3,4,5].sort((a,b)=>Math.abs(a-goal)-Math.abs(b-goal)||b-a)
 const pool=[]
 let best=Infinity
 for(const level of levels){
  for(const i of ballLevels[level-1]){
   const flag=1<<(i&31)
   if(r.deck[i>>>5]&flag)continue
   const c=ballCards[i]
   const cost=(r.recent.includes(i)?512:0)+(latest.has(i)?256:0)
    +(r.ballAvoid?.[i>>>5]&flag?128:0)+(c.family===recent.at(-1)?.family?64:0)
    +(c.topic===r.q?.topic?32:0)+(families.has(c.family)?16:0)
    +(topics.has(c.topic)?8:0)+(answers.has(c.answers[0])?4:0)
    +(lastStyles.has(ballStyles[i])?2:0)
   if(cost>best)continue
   if(cost<best){best=cost;pool.length=0}
   pool.push(i)
  }
  if(pool.length)break
 }
 // Rotate everyday situations in among trivia. Group by family before
 // choosing, so a long series of number variants never crowds out short sets.
 const story=i=>ballCards[i].family.startsWith('scene-')
 const last=r.recent.slice(-2)
 const wantStory=last.length? !last.some(story):rand(2)===0
 const filtered=pool.filter(i=>story(i)===wantStory)
 const baskets=new Map()
 for(const i of filtered.length?filtered:pool){
  const key=ballCards[i].family
  if(!baskets.has(key))baskets.set(key,[])
  baskets.get(key).push(i)
 }
 const group=Array.from(baskets.values())[rand(baskets.size)]
 const card=group[rand(group.length)]
 r.deck[card>>>5]|=1<<(card&31);r.ballUsed++
 r.recent=[...r.recent.slice(-23),card]
 const {topic,prompt,answers:options,display,level}=ballCards[card]
 const choices=shuffle(options)
 return {card,level,topic,prompt,display,choices,correct:choices.indexOf(options[0])}
}
function dealBall(r,now){
 const b=r.ball,ids=contenders(r).map(x=>x.id)
 b.queue=b.queue.filter(id=>ids.includes(id))
 b.newStage=!b.queue.length
 if(b.newStage){
  b.queue=shuffle(ids)
  if(b.queue[0]===b.holder&&ids.length>1){
   const i=1+rand(ids.length-1)
   ;[b.queue[0],b.queue[i]]=[b.queue[i],b.queue[0]]
  }
  b.round++
 }
 b.from=b.holder;b.holder=b.queue.shift()
 delete b.outcome;delete b.picked;delete r.revealed
 r.q=drawBallCard(r)
 r.number++;r.turn=crypto.randomUUID();r.phase='play'
 // The level splash finishes before the ball lands. No answering time is lost.
 b.level=r.q.level
 r.start=now+(b.newStage?2900:1500);r.end=r.start+Math.max(5,11-b.round)*1000
}
function finishBall(r,now,outcome,choice){
 const b=r.ball
 if(r.phase==='play'){
  const p=r.players.find(x=>x.id===b.holder)
  if(outcome==='wrong'||outcome==='timeout')p.knocked=true
  b.outcome=outcome;b.picked=choice
 }
 const left=contenders(r)
 r.phase=left.length>1?'results':'final'
 if(r.phase==='final')b.winner=left[0]?.id
 r.revealed=now;r.turn=crypto.randomUUID()
}
function tickBall(r,now){
 if(r.phase!=='play'&&r.phase!=='results')return false
 const left=contenders(r)
 if(left.length<2||r.phase==='play'&&!left.some(p=>p.id===r.ball.holder))finishBall(r,now,'left')
 else if(r.phase==='play'&&now>=r.end)finishBall(r,now,'timeout')
 else if(r.phase==='results'&&now>=r.revealed+1700)dealBall(r,now)
 else return false
 return true
}
function publicBall({holder,from,round,newStage,level,outcome,picked,winner}){
 return {holder,from,round,newStage,level,outcome,picked,winner}
}
