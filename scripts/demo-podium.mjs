// Two opt-in local tabs exercise the actual end-game and replay protocol.
// dev.mjs is never part of dist/server. No seeded scores or credentials ship.
export function localPodium(DB){
 let demo
 return (seat,html)=>{
  if(!demo||seat===0){
   const now=Date.now()
   const players=['מנגו טורבו','ליים חצוף'].map((name,i)=>({
    name,id:i+1,fruit:i?5:3,tone:i?72:145,total:i?2080:2470,token:crypto.randomUUID(),last:now,
    best:{word:i?'חליטת נענע':'קפה וייטנאמי',score:i?430:620,rank:i?3:5},
    result:{word:'קפה',rank:1,score:222},xp:i?220:260,done:true,answers:[]
   }))
   demo={players,duel:true,ranked:true,scored:'demo',number:7,length:7,limit:2,recent:['coffee'],deck:[],bankVersion:5,
    phase:'results',revealed:now-9020,end:now-8900,host:0,turn:crypto.randomUUID(),q:{id:'coffee',mode:'rare'},code:'900017'}
   DB.prepare('INSERT OR REPLACE INTO rooms(code,rev,body,expires) VALUES (?,1,?,?)').bind(demo.code,JSON.stringify(demo),now+600000).run()
  }
  const script='<script>sessionStorage.setItem("race-'+demo.code+'","'+demo.players[seat].token+'");history.replaceState(null,"","/?room='+demo.code+'")</script>'
  return html.replace('<body>','<body>'+script)
 }
}
