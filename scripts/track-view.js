// Local geometry fixture. No room, network, or stored game results.
// The browser has no answer lists, so the sample words live here.
{
 const names=['קיווי זריז','בן','תות בר','מנגו טורבו','ליים חצוף','ארז','יאיר','שירה','אגס ירוק','דורון','אריאל','אבוקדו','אורי','מאיה','גלית','איתי','רוני','דן','שני','תפוז קופץ']
 const opts=new URLSearchParams(location.search)
 const count=Number(opts.get('n'))||20
 const samples=[['קפה','קפה הפוך'],['מים עם לימון','שוקו חם'],['מוקה','צ׳אי'],['קפה וינאי','קפה אירי'],['חליטת לואיזה','קפה פלנג׳ר'],['קפה ברולה','קפה דלגונה']]
 const question={id:'coffee',mode:'rare',main:'משקה בבית קפה',prompt:'משקה בבית קפה',rows:samples,ladder:samples.map(examples=>({examples,size:examples.length}))}
 const players=names.slice(0,count).map((name,i)=>{
  const rank=[3,5,4,2,1,0][i%6],score=rank*100+136
  return {name,online:true,id:i+1,fruit:i%8,tone:tones[i%10],total:1722+(i*73%180)+score*.5,result:{word:question.rows[rank][0],rank,score,speed:36,listed:true,cancelled:[]}}
 })
 const r={me:2,host:2,phase:'results',number:5,length:10,turn:'demo',players,start:Date.now()-23000,end:Date.now(),revealed:Date.now()+500,now:Date.now(),q:{id:question.id,mode:'rare',main:question.main,prompt:question.prompt,ladder:question.ladder}}
 scheduleSync=()=>{}

 // Dev-only frozen pose for side-by-side checks at a known race instant.
 if(opts.has('pose')){
  const t=Math.min(1,Math.max(0,Number(opts.get('pose'))||0))
  for(const p of players)p.total=2400+Math.round((1-raceEase(t))*p.result.score)
  const realNow=performance.now(),time=Date.now()
  r.revealed=time-350-2600*t
  Date.now=()=>time
  performance.now=()=>realNow
  window.requestAnimationFrame=()=>0
 }
 r.autoAt=r.revealed+5000
 if(opts.has('entry')){
  r.phase='play';r.end=Date.now()+25000;r.start=r.end-25000
  const long=activeQuestions.filter(t=>t.type==='R').sort((a,b)=>b.prompt.length-a.prompt.length)[0]
  r.q={id:long.id,mode:'rare',main:long.main||long.prompt,prompt:long.prompt}
 }
 if(opts.has('prize')){
  r.revealed=Date.now()-2900;r.autoAt=r.revealed+5000
  const k=Number(opts.get('prize'))
  Object.assign(players[1].result,{rank:k,score:136+k*100,word:question.rows[k][0]})
 }
 net={state:r}
 renderRoom(r)
}
