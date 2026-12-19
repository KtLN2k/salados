const cleanName=s=>String(s??'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,'').trim().replace(/\s+/gu,' ').slice(0,14)
const nameKey=s=>cleanName(s).normalize('NFKC').toLowerCase().replace(/[\u0591-\u05c7]/gu,'')
const nicknames=['מנגו טורבו','קיווי זריז','תות בר','ליים חצוף','דובדבן אש','אננס קראנץ׳','אבטיח על','טיל תפוז','אפרסק פראי','בננה בום','שזיף ברק','קוקוס על חלל','רימון בזק','לימון חמוץ','פיטאיה פופ','אגס קופץ','פומלה אש','ענב זהב','מלון סילון','נקטרינה נינג׳ה']
const validFruit=v=>Number.isInteger(v)&&v>=0&&v<unlockAt[0].length?v:0
const tones=[0,145,267,72,211,327,29,179,242,300]
const validTone=v=>Number.isInteger(v)&&v>=0&&v<360?v:0
function changeTone(list,index,step=1){
 const old=list[index],next=tones[(tones.indexOf(old)+step)%tones.length]
 const other=list.indexOf(next)
 if(other!==-1)list[other]=old
 list[index]=next
 return list
}
function namesForRace(values){
 const names=values.map((v,i)=>cleanName(v)||'שחקן '+(i+1))
 const keys=names.map(nameKey)
 return {names,invalid:keys.findIndex((k,i)=>!k||keys.indexOf(k)!==i)}
}
function bestFor(name,n){
 if(!name)return Number(load('record'+n,0))||0
 const data=load('best'+n,[])
 return data.find(p=>nameKey(p.name)===nameKey(name))?.score||0
}
function setBest(name,n,score,tone,fruit=0){
 if(score<=bestFor(name,n))return false
 if(!name){save('record'+n,score);save('recordFruit'+n,validFruit(fruit))}
 else{
  const rows=load('best'+n,[]).filter(p=>nameKey(p.name)!==nameKey(name))
  rows.push({name:cleanName(name),score,tone:validTone(tone),fruit:validFruit(fruit)})
  save('best'+n,rows.sort((a,b)=>b.score-a.score))
 }
 return true
}
function leadersFor(n){
 const rows=load('best'+n,[]),guest=bestFor('',n)
 if(guest)rows.push({name:'אורח',score:guest,tone:0,fruit:validFruit(load('recordFruit'+n,0)),guest:true})
 return rows.sort((a,b)=>b.score-a.score).slice(0,10)
}
function rankedPlayers(names,totals){
 const rows=names.map((p,i)=>({p,i,total:totals[i]})).sort((a,b)=>b.total-a.total)
 return rows.map(r=>({...r,place:rows.findIndex(other=>other.total===r.total)+1}))
}

// Public aliases are separate from private-room names and account information.
function validAlias(name){
 if(typeof name!=='string'||name!==cleanName(name)||name.length<2)return false
 return /^[\p{Letter}\p{Number} '\u05F3_-]+$/u.test(name)&&/\p{Letter}/u.test(name)&&name.replace(/[^\p{Number}]/gu,'').length<=4
}

// Non-negative costs are career points. Negative costs require team wins.
const unlockAt=[
 [0,600,1500,2800,4500,6500,9000,12000,0,0,0,0],
 [0,0,0,350,1800,3700,7600,13500,2250,18000,-1,-4],
 [0,0,900,3200,7000,15000,0,2300,5600,19500,-2,-5,0,4800],
 [0,0,1200,5000,10000,0,2050,4200,8400,21000,-3,-6,0,3900]
]
const unlocked=(cost,points,wins=0)=>cost<0?wins>=-cost:points>=cost
// Keep the 1,000 legacy decimal IDs byte-for-byte. Extended looks reserve
// four bits per part, keeping the room, leaderboard and saved look numeric.
const packLook=([,c,h,s])=>Math.max(c,h,s)<10?c+10*h+100*s:1000+c+16*h+256*s
function unpackLook(fruit,look){
 const n=Number.isSafeInteger(look)&&look>=0&&look<5096?look:0
 const radix=n<1000?10:16,code=n<1000?n:n-1000
 const parts=[validFruit(fruit),code%radix,Math.floor(code/radix)%radix,Math.floor(code/(radix*radix))]
 return parts.map((v,k)=>v<unlockAt[k].length?v:0)
}
function allowedLook(fruit,look,points,wins=0){
 const parts=unpackLook(fruit,look).map((v,k)=>unlocked(unlockAt[k][v],points,wins)?v:0)
 return {fruit:parts[0],look:packLook(parts)}
}

// One stored metre is one point, including historical scores and unlocks.
function racePoints(metres){
 return '\u2066'+String(Math.round(metres))+'\u2069'
}
