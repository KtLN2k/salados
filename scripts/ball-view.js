// Development only: local layout fixture. No seats, room credentials or server writes.
{
 const names=['בן','מאיה','שירה','תות בר','ליים חצוף','יוסי','יאיר','לילי','אגס ירוק','דורון']
 const players=names.map((name,i)=>({name,id:i+1,fruit:i%8,tone:tones[i],knocked:[1,6].includes(i)}))
 const r={me:3,host:2,phase:'play',number:15,turn:'demo',players,start:Date.now(),end:Date.now()+10000,
  ball:{holder:3,from:10,round:2},q:{topic:'ביטויים',prompt:'איזהו חכם? הלומד מכל…',choices:['ספר','אדם','טעות']}}
 scheduleSync=()=>{}
 actions.throwPick=()=>{}
 net={state:r}
 renderRoom(r)
}
