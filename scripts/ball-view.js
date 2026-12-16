// Development only: local layout fixture. No seats, room credentials or server writes.
{
 const names=['בן','מאיה','שירה','תות בר','ליים חצוף','יוסי','יאיר','לילי','אגס ירוק','דורון']
 const players=names.map((name,i)=>({name,id:i+1,fruit:i%8,tone:tones[i],knocked:[1,6].includes(i)}))
 const r={me:3,host:2,phase:'play',number:15,turn:'demo',players,start:Date.now(),end:Date.now()+10000,
  ball:{holder:3,from:10,round:2},q:{topic:'ביטויים',prompt:'מה פירוש ״העלה חרס בידו״?',choices:['מצא אוצר','נכשל','גילה טעות']}}
 const view=new URLSearchParams(location.search).get('view')
 if(view==='stage-screens'){
  r.ball={...r.ball,level:3,round:3,newStage:true}
  r.q=null;r.start=Date.now()+2900;r.end=r.start+8000
  const style=document.createElement('style')
  style.textContent='.stage-flash,.stage-lockup{animation-play-state:paused!important;animation-delay:-550ms!important}'
  document.head.append(style)
 }
 if(view==='puzzle-screens'){
  r.q={topic:'עין חדה',prompt:'כמה זוגות של סימנים זהים צמודים זה לזה?',display:'● ● ◆ ■ ■ ◆ ●',choices:['3','2','1']}
 }
 scheduleSync=()=>{}
 actions.throwPick=()=>{}
 net={state:r}
 renderRoom(r)
}
