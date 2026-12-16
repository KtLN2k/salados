// A throw has three stages: travel (question hidden), one choice, shared reveal.
// Survivors stay in arena order. Only the shuffled private queue determines turns.
function resetBall(r){
 r.ball={round:0,queue:[],holder:0,from:0}
 for(const p of r.players)delete p.knocked
}
const contenders=r=>alive(r).filter(p=>!p.knocked)
function drawBallCard(r){
 if(!r.deck.length)r.deck=shuffle(ballCards.map((_,i)=>i))
 const ix=r.deck.findIndex(i=>ballCards[i].topic!==r.q?.topic)
 const id=r.deck.splice(ix<0?0:ix,1)[0]
 const {topic,prompt,answers,display}=ballCards[id]
 const choices=shuffle(answers)
 return {topic,prompt,display,choices,correct:choices.indexOf(answers[0])}
}
function dealBall(r,now){
 const b=r.ball,ids=contenders(r).map(x=>x.id)
 b.queue=b.queue.filter(id=>ids.includes(id))
 if(!b.queue.length){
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
 r.start=now+1500;r.end=r.start+Math.max(5,11-b.round)*1000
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
function publicBall({holder,from,round,outcome,picked,winner}){
 return {holder,from,round,outcome,picked,winner}
}
