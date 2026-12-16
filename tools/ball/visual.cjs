// Finite, deterministic puzzles. Every display is part of the question.
// Solutions are computed from the displayed string, never from the option order.
const cards=module.exports=[],used=new Set()
let seed=27339
function pick(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const symbols=['●','▲','■','◆']
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const mix=a=>{
 a=a.slice()
 for(let i=a.length-1;i;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const close=(k,lo=0,hi=99)=>[k,...mix([k-1,k+1,k+2,k-2].filter(n=>n>=lo&&n<=hi)).slice(0,2)]
function puzzle(family,level,topic,prompt,make,n=12){
 let tries=0
 const seenSets=new Set()
 for(let i=0;i<n;){
  if(++tries>2500)throw Error(family)
  const row=make(i)
  if(!row)continue
  const [raw,...options]=row,display=Array.isArray(raw)?raw.join(' '):raw
  const answers=options.map(String)
  if(used.has(display)||new Set(answers).size!==3||answers.length!==3)continue
  if(!display||prompt.length>=48||answers.some(x=>!x||x.length>21))throw Error(prompt)
  if(['big','small','even','mid','fraction','minus','near','goal','corner','weight','odd'].includes(family)){
   const key=display.split(/ +/).sort().join('|')
   if(seenSets.has(key))continue
   seenSets.add(key)
  }
  used.add(display)
  cards.push({family:'eye-'+family,level,topic,prompt,display,answers})
  i++
 }
}
const count=(a,k)=>a.filter(x=>x===k).length
const tally=(a,list=symbols)=>list.map(k=>[k,count(a,k)]).sort((a,b)=>b[1]-a[1])
const stream=(n=8,k=3)=>range(n,()=>symbols[pick(k)])
const sharp='עין חדה',codes='פיצוח קוד',track='על הלוח',compare='מה גדול יותר'
puzzle('most',1,sharp,'איזו צורה מופיעה הכי הרבה פעמים?',()=>{
 const a=stream(7),m=tally(a)
 if(m[0][1]!==m[1][1]&&m[2][1])return [a,...m.slice(0,3).map(x=>x[0])]
})
puzzle('once',1,sharp,'איזו צורה מופיעה רק פעם אחת?',()=>{
 const [a,b,c]=mix(symbols)
 return [mix([a,b,b,c,c,c]),a,b,c]
})
puzzle('kinds',1,sharp,'כמה צורות שונות יש בשורה?',i=>{
 const a=stream(7,2+i%3)
 if(new Set(a).size===2+i%3)return [a,2+i%3,...[2,3,4].filter(x=>x!==2+i%3)]
})
puzzle('missing',1,sharp,'כל צורה צריכה להופיע פעמיים. מה חסר?',()=>{
 const [a,b,c,d]=mix(symbols)
 return [mix([a,b,b,c,c,d,d,'?']),a,b,d]
})
puzzle('twice',2,sharp,'איזו צורה מופיעה בדיוק פעמיים?',()=>{
 const [a,b,c,d]=mix(symbols)
 return [mix([a,a,b,b,b,c,d]),a,b,d]
})
puzzle('next',2,sharp,'מה צמוד לכוכב מצד שמאל?',()=>{
 const a=stream(7,4),i=1+pick(5)
 if(a[i-1]===a[i+1])return
 a[i]='★'
 return [a,a[i-1],a[i+1],a[0]]
})
puzzle('between',2,sharp,'כמה צורות מפרידות בין שני הכוכבים?',()=>{
 const a=stream(8,4),i=pick(4),j=i+2+pick(6-i)
 a[i]=a[j]='★'
 return [a,...close(j-i-1,0,6)]
})
puzzle('pairs',3,sharp,'כמה זוגות של צורות זהות צמודים בשורה?',()=>{
 const a=stream(8,4)
 if(a.some((x,i)=>x===a[i-1]&&x===a[i-2]))return
 return [a,...close(a.filter((x,i)=>x===a[i-1]).length,0,4)]
})
puzzle('neither',3,sharp,'כמה צורות אינן עיגול ואינן משולש?',()=>{
 const a=stream(8,4)
 if(new Set(a).size===4)return [a,...close(a.length-count(a,'●')-count(a,'▲'),1,7)]
})
puzzle('far',3,sharp,'איזה סימן הכי רחוק מהכוכב בשורה?',()=>{
 const a=Array(7).fill('●'),i=1+pick(5)
 if(i===3)return
 a[i]='★'
 const far=i<3?6:0
 const [x,y,z]=mix(symbols.slice(1))
 a[far]=x
 // Use three singleton symbols, avoiding ambiguous occurrences.
 a[6-far]=y;a[3]=z
 return [a,x,y,z]
})
puzzle('runs',4,sharp,'כמה פעמים מתחלפת הצורה משמאל לימין?',()=>{
 const a=stream(8)
 return [a,...close(a.filter((x,i)=>i&&x!==a[i-1]).length,0,7)]
})
puzzle('isolated',4,sharp,'לכמה עיגולים אין עיגול צמוד?',()=>{
 const a=stream(9,2)
 if(count(a,'●')<3)return
 return [a,...close(a.filter((x,i)=>x==='●'&&a[i-1]!==x&&a[i+1]!==x).length,0,5)]
})
puzzle('mirror',4,sharp,'איזו צורה תשלים סימטריה סביב הקו?',()=>{
 const a=stream(4,4),i=pick(4),b=a.slice().reverse(),k=b[i]
 b[i]='?'
 if(new Set(a).size>=3)return [[...a,'|',...b],k,...[...new Set(a)].filter(x=>x!==k).slice(0,2)]
})
puzzle('delete',5,sharp,'מוחקים את כל הריבועים. מה יישאר באמצע?',()=>{
 const a=stream(9,4),b=a.filter(x=>x!=='■')
 if(b.length===7&&b[3]!==a[4])return [a,b[3],a[4],b[2]]
})
puzzle('corner',5,sharp,'כמה פינות יש לכל הצורות יחד?',()=>{
 const a=stream(4+pick(3))
 if(new Set(a).size===3)return [a,...close(count(a,'▲')*3+count(a,'■')*4)]
})
puzzle('flip',3,codes,'איזה קוד מתקבל בקריאה מימין לשמאל?',()=>{
 const [a,b,c,d]=mix([1,2,3,4,5,6,7,8,9])
 return [''+a+b+c+d,''+d+c+b+a,''+d+b+c+a,''+d+c+a+b]
})
puzzle('firstlast',2,codes,'מחליפים רק את ספרות הקצה. מה הקוד?',()=>{
 const [a,b,c,d]=mix([1,2,3,4,5,6,7,8,9])
 return [''+a+b+c+d,''+d+b+c+a,''+d+c+b+a,''+a+c+b+d]
})
puzzle('big',2,codes,'מה המספר הגדול ביותר מכל הספרות האלה?',()=>{
 const a=mix([1,2,3,4,5,6,7,8,9]).slice(0,4),[x,y,z,t]=a.slice().sort((a,b)=>b-a)
 return [a,''+x+y+z+t,''+x+z+y+t,''+x+y+t+z]
})
puzzle('small',3,codes,'מה המספר הקטן ביותר בן 4 ספרות מכולן?',()=>{
 const a=mix([0,...mix([1,2,3,4,5,6,7,8,9]).slice(0,3)]),[,x,y,z]=a.slice().sort()
 return [a,''+x+0+y+z,''+x+y+0+z,''+x+0+z+y]
})
puzzle('repeat',4,codes,'איזו ספרה חוזרת ראשונה משמאל?',()=>{
 const [a,b,c,d]=mix([1,2,3,4,5,6,7,8,9]),x=mix([b,a]),y=mix([b,c,a])
 const row=[...x,c,d,...y]
 return [row,y[0],y[1],y[2]]
})
puzzle('even',4,codes,'מה סכום הספרות הזוגיות בלבד?',()=>{
 const a=mix([1,2,3,4,5,6,7,8,9]).slice(0,5),ev=a.filter(x=>x%2===0)
 if(ev.length===2)return [a,...close(ev[0]+ev[1]).map((v,i)=>i?2*v-ev[0]-ev[1]:v)]
})
puzzle('balance',4,codes,'מה חסר כדי שסכומי הצדדים יהיו שווים?',()=>{
 const [a,b,c]=mix([1,2,3,4,5,6,7,8,9]),k=a+b-c
 if(k>0&&k<10)return [[a,b,'|',c,'?'],...close(k,0,9)]
})
puzzle('walk',5,codes,'כל פלוס מוסיף 2 וכל מינוס מוריד 1. כמה יצא?',()=>{
 const a=range(6,()=>pick(2)?'+':'−')
 if(count(a,'+')>=2)return [a,...close(count(a,'+')*3-6)]
})
puzzle('bin',5,codes,'איזה מספר עשרוני מיוצג כאן בבסיס 2?',i=>{
 const n=5+i
 return [n.toString(2),n,n+2,n-1]
})
puzzle('higher',1,compare,'איזה מספר הוא הגדול ביותר בשורה?',i=>{
 const a=10+i*3,b=2+pick(7),v=[a+'.'+b,a+'.'+(b-1)+'9',a+'.0'+b]
 return [mix(v).join('   '),...v]
})
puzzle('mid',2,compare,'איזה מספר נמצא באמצע מבחינת הגודל?',()=>{
 const a=mix([1,2,3,4,5,6,7,8,9]).slice(0,3),[l,m,h]=a.slice().sort()
 return [a.map(x=>'0.'+x).join('   '),'0.'+m,'0.'+l,'0.'+h]
})
puzzle('fraction',3,compare,'איזה שבר הוא הקטן ביותר?',()=>{
 const a=mix([2,3,4,5,6,7,8,9]).slice(0,3),[l,m,h]=a.slice().sort(),t=1+pick(l-1)
 return [a.map(x=>t+'/'+x).join('   '),t+'/'+h,t+'/'+l,t+'/'+m]
})
puzzle('minus',3,compare,'איזה מספר הכי קרוב לאפס?',()=>{
 const [a,b,c]=mix([1,2,3,4,5,6,7,8,9]).slice(0,3)
 const row=['−'+a,b+'','−'+c]
 return [mix(row).join('   '),...row.sort((x,y)=>Number(x.replace('−',''))-Number(y.replace('−','')))]
})
puzzle('percent',4,compare,'איזה ערך הוא הגדול ביותר?',i=>{
 const a=25+5*i,format=[n=>n+'%',n=>(n/100).toFixed(2),n=>n+'/100']
 const v=mix(format).map((f,j)=>f(a+1-j))
 return [mix(v).join('   '),...v]
})
puzzle('near',5,compare,'מה הכי קרוב לחצי?',()=>{
 const d=pick(8)+1,x=pick(2)?1:-1
 const v=mix([n=>n+'%',n=>(n/100).toFixed(2),n=>n+'/100']).map((f,j)=>f(50+(d+j)*x*(j===1?-1:1)))
 return [mix(v).join('   '),...v]
})
puzzle('goal',1,track,'בכמה שערים ניצחה הקבוצה המובילה?',()=>{
 const a=1+pick(7),b=pick(6)
 if(a!==b)return [a+' : '+b,...close(Math.abs(a-b),1)]
})
puzzle('roundtrip',2,track,'שני משחקים. כמה שערים הבקיעה קבוצת שמאל?',()=>{
 const [a,b,c,d]=range(4,()=>pick(5))
 return [a+':'+b+'   |   '+c+':'+d,a+c,b+d,a+d]
})
puzzle('gap',3,track,'בכמה גדל הפער בין הלוחות משמאל לימין?',()=>{
 const a=10+pick(30),b=1+pick(5),c=1+pick(5),d=2+pick(5)
 return [(a+b)+':'+a+'   |   '+(a+b+c+d)+':'+(a+c),d,d+b,c+d]
})
puzzle('scores',4,track,'כל סל שווה 2 או 3. כמה סלים לפחות נדרשו?',i=>{
 const a=13+i
 return [String(a),...close(Math.ceil(a/3))]
})
puzzle('double',5,track,'בכמה ניצח צד ימין בסיכום שני המשחקים?',()=>{
 const [a,b,c,d]=range(4,()=>pick(6)),g=b+d-a-c
 if(g>0&&a>b)return [a+':'+b+'   |   '+c+':'+d,...close(g,1)]
})
puzzle('odd',1,sharp,'איזו ספרה מופיעה מספר אי־זוגי של פעמים?',()=>{
 const [a,b,c]=mix([1,2,3,4,5,6,7,8,9])
 return [mix([a,a,a,b,b,c,c]),a,b,c]
})
puzzle('step',1,codes,'מה חסר כדי לקבל רצף עולה בקפיצות של 2?',i=>{
 const a=range(5,j=>i+2*j),pos=1+pick(3),k=a[pos]
 a[pos]='?'
 return [a,...close(k)]
})
puzzle('product',5,codes,'מה מכפלת שתי הספרות שמשמאל לקו?',()=>{
 const [a,b,c]=mix([2,3,4,5,6,7,8,9])
 return [[a,b,'|',c],a*b,b*c,a*c]
})
puzzle('weight',5,codes,'עיגול שווה 3, משולש שווה 2. מה הסכום?',()=>{
 const a=stream(4+pick(4),2),n=count(a,'●')
 if(n&&n<a.length)return [a,...close(a.length*2+n)]
})
