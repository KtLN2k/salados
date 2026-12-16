// Shared by the local race and the room worker. No client supplied score is used.
const Ziko=(()=>{
 const data=zikoData,ms=30000,rounds=7
 const subjects={mix:'הכול מהכול',math:'חשבון',words:'עברית',land:'ארץ ישראל',nature:'מדע וטבע'}
 const runners=['זיקו','פופי','מינט','לונה']
 const caps=[0,100,100,1000,10000,100000,1000000]
 const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1))
 const pick=xs=>xs[rand(0,xs.length-1)]
 const shuffle=xs=>{
  const a=xs.slice()
  for(let i=a.length-1;i>0;i--){const j=rand(0,i);[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 const clean=s=>s.normalize('NFKD').replace(/[\u0591-\u05bd\u05bf-\u05c7'׳״"’]/g,'').replace(/[־ -]+/g,' ').trim()
 const wordKey=s=>clean(s).replaceAll(' ','').replace(/יי/g,'י').replace(/וו/g,'ו')
 const letters='אבגדהוזחטיכלמנסעפצקרשת'
 const groups=new Map(data.groups.map(g=>[g.id,g]))
 const puzzles=data.groups.flatMap(g=>[...letters].flatMap(letter=>{
  const rows=g.rows.map(([tier,...list])=>[tier,...list.filter(w=>clean(w).startsWith(letter))]).filter(r=>r.length>1)
  if(rows.length<3)return []
  return [{id:'letter'+g.id+letter,group:g.id,min:g.min,letter,easy:rows.filter(r=>r[0]<=2).length>=2,example:rows[0][1],other:rows[1][1]}]
 }))
 function typedMath(g,type,challenge){
  const cap=caps[g],limit=g===1?10:cap
  let a=rand(Math.ceil(limit*.15),Math.floor(limit*.6)),b=rand(1,limit-a)
  if(g===1){
   if(challenge||Math.random()<.65){a*=10;b*=10}
   else {a=rand(3,12);b=rand(1,20-a)}
  }
  const q={subject:'math',kind:'number',answer:0,challenge}
  const fill=(prompt,display,answer,hint,why)=>{
   Object.assign(q,{prompt,display,answer:String(answer),hint,why})
  }
  if(type==='story'&&g>=4){a=rand(12,95)*10;b=rand(1,80)*10}
  const sum=a+b,plus=a+' + '+b+' = '+sum,minus=sum+' − '+a+' = '+b
  if(type==='add')fill(g===1?'כַּמָּה יַחַד?':'מה הסכום?',a+' + '+b+' = ?',sum,'אפשר לחבר קודם את העשרות ואחר כך את היחידות.',plus)
  if(type==='sub')fill(g===1?'כַּמָּה נִשְׁאַר?':'מה ההפרש?',sum+' − '+a+' = ?',b,'איזה מספר צריך להוסיף למספר הקטן כדי להגיע לגדול?',plus)
  if(type==='gap'){
   if(g===1||rand(0,1))fill('איזה מספר חסר?',a+' + □ = '+sum,b,'נסו ללכת מהתוצאה אחורה.',minus)
   else fill('מה מסתתר בריבוע?', '□ − '+a+' = '+b,sum,'חיבור מחזיר את מה שהורדנו.',plus)
  }
  if(type==='story'){
   const [unit,part]=pick([['מדבקות','מדבקות'],['גולות','גולות'],['נקודות','נקודות'],['כוכבים','כוכבים']])
   fill('ללונה היו '+sum+' '+unit+'. היא נתנה לזיקו '+a+' '+part+'. כמה נשארו לה?', '',b,'הכמות קטנה כשנותנים חלק ממנה.',minus)
  }
  if(type==='steps'){
   const step=g===1?pick([1,2,5,10]):pick(g===2?[2,3,4,5,10]:g===3?[4,6,8,9,10,20,25]:[7,9,11,12,15,25,50,75,125])
   const first=rand(0,Math.floor((cap-4*step)/step))*step
   const seq=Array.from({length:5},(_,i)=>first+i*step)
   if(g>=2&&rand(0,1))seq.reverse()
   const full=seq.join('   •   '),index=g>=4?rand(1,3):4,ans=seq[index];seq[index]='?'
   fill('מה חסר בסדרה?',seq.join('  •  '),ans,'בדקו בכמה קופצים בכל פעם.',full)
  }
  if(type==='place'){
   const base=g===1?rand(1,9)*10+rand(0,9):rand(11,cap-1)
   const slot=rand(0,Math.min(String(base).length-1,g===1?1:g-1))
   const unit=['האחדות','העשרות','המאות','האלפים','עשרות האלפים','מאות האלפים'][slot]
   fill('מהי ספרת '+unit+' במספר?',String(base),Math.floor(base/(10**slot))%10,'ספרו מהקצה הימני. מתחילים באחדות.', 'ספרת '+unit+' נמצאת במקום ה־'+(slot+1)+' מימין.')
  }
  if(type==='multiply'||type==='divide'||type==='groups'){
   const x=rand(2,g<=3?10:g===4?25:95),y=rand(2,g===2?5:g<=4?10:15)
   if(type==='multiply')fill('מה המכפלה?',x+' × '+y+' = ?',x*y,'חשבו על '+y+' קבוצות שוות של '+x+'.',x+' × '+y+' = '+x*y)
   if(type==='divide')fill('כמה בכל קבוצה?',x*y+' ÷ '+y+' = ?',x,'איזה מספר כפול '+y+' ייתן '+x*y+'?',x+' × '+y+' = '+x*y)
   if(type==='groups')fill('יש '+y+' קופסאות ובכל אחת '+x+' עפרונות. כמה עפרונות יש בסך הכול?','',x*y,'אותה כמות חוזרת כמה פעמים.',x+' × '+y+' = '+x*y)
  }
  if(type==='multiple'||type==='both'){
   const a=pick(g<=3?[2,3,4,5]:[3,4,5,6,7,8,9]),b=type==='both'?pick([2,3,4,5,6,7].filter(x=>a%x&&x%a)):1
   const start=rand(1,g<4?25:120),end=start+(g<=3?30:a*b*3)
   const vals=Array.from({length:end-start-1},(_,i)=>start+1+i).filter(x=>!(x%a)&&!(x%b))
   fill('כתבו מספר גדול מ־'+start+' וקטן מ־'+end+' שמתחלק ב־'+a+(b>1?' וגם ב־'+b:'')+' בלי שארית.','',vals[0],'יש כמה תשובות. נסו לקפוץ בכפולות של '+a+'.','דוגמאות מתאימות הן '+vals.slice(0,3).join(', ')+'.')
   q.valid=vals.map(String)
  }
  if(type==='fraction'){
   const d=pick([2,3,4,5,6,8,10]),n=rand(1,d-1),factor=rand(2,g<5?6:13)
   fill('השלימו שברים שווים',n+'/'+d+' = □/'+d*factor,n*factor,'פי כמה גדל המכנה? הכפילו גם את המונה באותו מספר.','כפלנו את המונה ואת המכנה ב־'+factor+' ושמרנו על ערך השבר.')
  }
  if(type==='part'){
   const d=pick([2,3,4,5,6,8,10]),n=g===4?1:rand(1,d-1),x=rand(3,g===4?9:23)
   fill('כמה הם '+n+'/'+d+' מתוך '+x*d+'?','',x*n,'חלקו קודם ב־'+d+' ואז הכפילו ב־'+n+'.',x*d+' ÷ '+d+' × '+n+' = '+x*n)
  }
  if(type==='percent'){
   const x=rand(2,30)*20,p=pick([5,10,15,20,25,30,40,50,75,90])
   fill('כמה הם '+p+'% מתוך '+x+'?','',p*x/100,'אחוז אחד הוא מאית מהכמות.',x+' × '+p+' ÷ 100 = '+p*x/100)
  }
  if(type==='order'){
   const x=rand(2,12),y=rand(2,9),z=rand(7,90)
   fill('מה התוצאה לפי סדר הפעולות?',z+' + '+x+' × '+y+' = ?',z+x*y,'כפל קודם לחיבור.',z+' + '+x*y+' = '+(z+x*y))
  }
  if(type==='average'){
   const x=rand(10,90),y=rand(2,8),z=rand(1,6)
   fill('מה הממוצע של שלושת המספרים?',(x-y)+'   •   '+(x+z)+'   •   '+(x+y-z),x,'חברו את שלושתם וחלקו בשלוש.',x*3+' ÷ 3 = '+x)
  }
  if(type==='coins'){
   const cost=pick(g===1?[10,20,30,40,50,60,70,80,90]:[17,26,35,42,49,52,69,72,88,93])
   fill('למינט יש 100 שקלים. הוא קונה ספר ב־'+cost+' שקלים. כמה כסף נשאר לו?','',100-cost,'חשבו כמה צריך להוסיף למחיר כדי להשלים למאה.','100 − '+cost+' = '+(100-cost))
  }
  if(type==='code'){
   const digit=rand(1,8),diff=rand(1,9-digit)
   fill('בקוד שתי ספרות. ספרת העשרות היא '+digit+' וספרת האחדות גדולה ממנה ב־'+diff+'. מה הקוד?','',11*digit+diff,'מצאו קודם את הספרה הימנית.','ספרת האחדות היא '+(digit+diff)+'. משמאלה כותבים את הספרה '+digit+'.')
  }
  if(type==='rectangle'){
   const wide=rand(3,14),long=wide+rand(1,9),per=2*(wide+long)
   fill('היקף מלבן הוא '+per+' ס״מ. אורך צלע אחת '+wide+' ס״מ. מה האורך בס״מ של הצלע הסמוכה?','',long,'חצי היקף שווה לאורך ועוד רוחב.',per+' ÷ 2 − '+wide+' = '+long)
  }
  if(type==='digits'){
   const total=rand(6,12),parity=rand(0,1)
   const vals=Array.from({length:90},(_,i)=>i+10).filter(n=>n%2===parity&&Math.floor(n/10)+n%10===total)
   fill('כתבו מספר דו־ספרתי '+(parity?'אי־זוגי':'זוגי')+' שסכום הספרות שלו '+total+'.','',vals[0],'בחרו קודם ספרת אחדות '+(parity?'אי־זוגית':'זוגית')+' והשלימו לסכום.','למשל '+vals.slice(0,3).join(', ')+'. בכולם סכום הספרות הוא '+total+'.')
   q.valid=vals.map(String)
  }
  if(type==='elapsed'){
   const hr=rand(9,16),minute=pick([10,15,20,25,30,35,40,45,50]),end=pick([5,10,15,20,25,30])
   fill('טיול התחיל בשעה '+hr+':'+minute+' והסתיים בשעה '+(hr+1)+':'+String(end).padStart(2,'0')+'. כמה דקות ארך הטיול?','',60-minute+end,'חלקו את הזמן לשני חלקים סביב השעה העגולה.','עד השעה העגולה עברו '+(60-minute)+' דקות ואחריה עוד '+end+' דקות.')
  }
  if(type==='change'){
   const x=rand(3,14)*5,p=pick([10,20,25,50])
   fill('מחיר משחק הוא '+x*4+' שקלים. יש הנחה של '+p+'%. כמה משלמים?','',x*4*(100-p)/100,'אחרי ההנחה משלמים '+(100-p)+' אחוזים מהמחיר.',x*4+' × '+(100-p)+' ÷ 100 = '+x*4*(100-p)/100)
  }
  if(!q.prompt)throw Error('Unknown math family '+type)
  q.id='math:'+type+':'+q.prompt+'|'+q.display
  if(g===1||g===2&&!challenge&&type!=='multiple'){
   const values=new Set([q.answer])
   while(values.size<4){
    const v=Number(q.answer)+pick(type==='place'?[1,-1,2,-2,3,-3,4,-4]:[-10,-5,-2,-1,1,2,5,10])
    if(v>=0&&v<=(type==='place'?9:100))values.add(String(v))
   }
   q.choices=shuffle([...values])
  }
  return q
 }
 const families=[[],['add','sub','gap','story','steps','place','coins'],['multiply','groups','code'],['divide','multiple','elapsed'],['order','part','both','rectangle'],['fraction','digits'],['average','percent','change']]
 function mathSet(g){return families.slice(1,g+1).flat()}
 function mathPlan(g,count,hard){
  if(!count)return []
  const all=mathSet(g)
  const level=g===1?['gap','steps','story','coins']:families[g]
  // Reserve the final challenge first, then deal without replacement.
  const last=hard?pick(level):null
  if(count===1&&last)return [last]
  const options=(g===1?all:level).filter(t=>t!==last)
  const first=pick(options.length?options:all.filter(t=>t!==last))
  const rest=shuffle(all.filter(t=>t!==first&&t!==last))
  const plan=[first,...rest.slice(0,count-1-(hard?1:0))]
  return hard?[...plan,last]:plan
 }
 function getMath(g,family,seen,hard){
  const order=[...seen]
  let oldest,at=Infinity
  for(let n=0;n<32;n++){
   const q=typedMath(g,family,hard)
   if(!seen.has(q.id))return q
   const pos=order.indexOf(q.id)
   if(pos<at){oldest=q;at=pos}
  }
  return oldest
 }
 function choose(items,min,seen,used,grade,hard){
  const pool=items.filter(x=>x.min<=grade&&!used.has(x.id))
  const fresh=pool.filter(x=>!seen.has(x.id))
  // Once a pool is exhausted, prefer the least recently seen questions.
  const order=[...seen]
  const candidates=fresh.length?fresh:pool.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id)).slice(0,3)
  const near=candidates.filter(x=>x.min>=Math.max(min,grade-(hard?1:2)))
  const high=candidates.filter(x=>x.min===grade)
  return pick(hard&&high.length?high:near.length?near:candidates)
 }
 const packs=Object.fromEntries(['nature','land','words','hebrew'].map(subject=>[subject,data[subject].map(([min,...args],i)=>({id:subject+i,min,args}))]))
 function quiz(subject,g,seen,used,hard){
  const {id,args:[prompt,answer,wrong,hint,why]}=choose(packs[subject],1,seen,used,g,hard)
  return {subject:subject==='hebrew'?'words':subject,id,kind:'quiz',prompt:prompt.includes('?')?prompt:prompt.replace(/[.]$/,'')+'?',answer,hint:hint+(/[.?!]$/.test(hint)?'':/^(מה|מי|האם|איך|איז|איל|כמה|למה|מדוע|במה|לאן|היכן)/.test(hint)?'?':'.'),why,choices:shuffle([answer,...shuffle(wrong.split(',')).slice(0,g===1?2:3)])}
 }
 function missing(g,seen,used,hard){
  const {id,args:[answer,clue]}=choose(packs.words,1,seen,used,g,hard)
  const count=g>=5&&answer.length>=5?2:1,start=rand(0,answer.length-count),gap=answer.slice(start,start+count)
  const display=answer.slice(0,start)+'□'.repeat(count)+answer.slice(start+count)
  const q={id,subject:'words',kind:'missing',answer,display,gap,prompt:clue,hint:'המילה מתחילה באות '+answer[0]+' ונגמרת באות '+answer.at(-1)+'.',why:'כך כותבים את המילה '+answer+'.'}
  if(g<=3){
   const choices=new Set([gap])
   const end=start===answer.length-1
   while(choices.size<4)choices.add(pick(end?'אבגדהוזחטיךלםןסעףץקרשת':letters))
   q.choices=shuffle([...choices])
  }
  return q
 }
 function category(g,seen,used,hard){
  const candidates=puzzles.filter(p=>g>2||p.easy)
  const {id,group,letter,example,other}=choose(candidates,1,seen,used,g,hard)
  const t=groups.get(group)
  const prompt='מצאו '+t.title+' באות '+letter+'׳'
  const q={id,subject:'words',kind:'letter',group,letter,prompt,answer:example,hint:'חפשו מילה שמתחילה ב־'+letter+' ומסתיימת ב־'+example.at(-1)+'.',why:'שתי אפשרויות הן '+example+' ו'+other+'.'}
  if(g<=2){
   const distractors=shuffle(t.rows.filter(r=>!clean(r[1]).startsWith(letter)&&r[0]<=3)).slice(0,g===1?2:3)
   q.choices=shuffle([example,...distractors.map(r=>r[1])])
  }
  return q
 }
 function deck(grade,subject,history=[]){
  if(!Number.isInteger(grade)||grade<1||grade>6||!Object.hasOwn(subjects,subject))throw Error('Invalid lesson')
  const seen=new Set([...new Set(history.slice().reverse())].reverse()),used=new Set(),out=[]
  let pattern=subject==='mix'?shuffle(['math','words','land','nature']):Array(7).fill(subject)
  if(subject==='mix'){
   const tail=shuffle(['math','words',pick(['land','nature'])])
   if(pattern.at(-1)===tail[0])tail.reverse()
   pattern.push(...tail)
  }
  const math=mathPlan(grade,pattern.filter(t=>t==='math').length,pattern.at(-1)==='math')
  const hebrew=shuffle(['category','missing','quiz'])
  // A mixed race always includes an open word or a spelling puzzle.
  let first=0
  for(const [i,s] of pattern.entries()){
   const hard=i===rounds-1
   let q
   if(s==='math')q=getMath(grade,math.shift(),seen,hard)
   else if(s==='words'){
    const mode=hebrew[first++%hebrew.length]
    q=mode==='category'?category(grade,seen,used,hard):mode==='missing'?missing(grade,seen,used,hard):quiz('hebrew',grade,seen,used,hard)
   }
   else q=quiz(s,grade,seen,used,hard)
   out.push(q);seen.add(q.id);used.add(q.id)
  }
  return out
 }
 function check(q,input){
  if(typeof input!=='string'||input.length>50||!input.trim())return null
  const raw=input.trim(),v=clean(raw)
  if(q.choices&&!q.choices.includes(raw))return null
  if(q.kind==='letter'){
   if(!/^[א-ת ]+$/.test(v)||!v.startsWith(q.letter))return null
   const k=wordKey(v)
   const row=groups.get(q.group).rows.find(r=>r.slice(1).some(w=>wordKey(w)===k&&clean(w).startsWith(q.letter)))
   if(!row)return null
   const word=row.slice(1).find(w=>wordKey(w)===k)
   return {word,key:row[1],rare:q.choices?0:row[0]}
  }
  if(q.kind==='missing'){
   if(v!==clean(q.answer)&&v!==clean(q.gap))return null
  }else if(q.kind==='number'){
   if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw))return null
   const val=String(Number(raw.replaceAll(',','')))
   if(!(q.valid||[q.answer]).includes(val))return null
   return {word:val,key:val,rare:0}
  }else if(q.answer!==raw)return null
  return {word:q.answer,key:q.answer,rare:0}
 }
 function award(hit,g,left,streak,index,misses){
  if(!hit||left<=0)return 0
  const speed=g<=2?0:Math.ceil(30*Math.min(1,left/ms))
  const bonus=Math.min(5,streak)*40+hit.rare*40+(misses?0:70)+speed
  return (500+bonus)*(index===rounds-1?2:1)
 }
 return {deck,check,award,ms,rounds,subjects,runners,caps,mathSet,typedMath,puzzles}
})()
