const cleanName=s=>String(s??'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,'').trim().replace(/\s+/gu,' ').slice(0,14)
const nameKey=s=>cleanName(s).normalize('NFKC').toLowerCase().replace(/[\u0591-\u05c7]/gu,'')
const nicknames=['מנגו טורבו','קיווי זריז','תות בר','ליים חצוף','דובדבן אש','אננס קראנץ׳','אבטיח על','טיל תפוז','אפרסק פראי','בננה בום','שזיף ברק','קוקוס על חלל','רימון בזק','לימון חמוץ','פיטאיה פופ','אגס קופץ','פומלה אש','ענב זהב','מלון סילון','נקטרינה נינג׳ה']
const validFruit=v=>Number.isInteger(v)&&v>=0&&v<8?v:0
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
