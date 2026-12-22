// Only the alarm handler can send. A subscription never supplies message
// contents, auth headers, redirect targets, or a callback on an arbitrary host.
const remindersReady=new WeakSet()
async function ensureReminders(db){
 if(remindersReady.has(db))return
 for(const sql of reminderDDL)await db.prepare(sql).bind().run()
 remindersReady.add(db)
}
function pushService(endpoint){
 if(typeof endpoint!=='string'||endpoint.length>2048||!/^[\x21-\x7e]+$/.test(endpoint))return
 let url
 try{url=new URL(endpoint)}catch{return}
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash||url.href!==endpoint)return
 const {hostname:host,pathname:path}=url
 if(host==='fcm.googleapis.com'&&/^\/(fcm\/send|wp)\/[A-Za-z0-9_:-]{16,}$/.test(path)||
    host==='updates.push.services.mozilla.com'&&/^\/wpush\/v[12]\/[\w=-]{16,}$/.test(path)||
    host==='web.push.apple.com'&&/^\/[\w=-]{16,}$/.test(path)||
    /^[a-z0-9-]+\.notify\.windows\.com$/.test(host)&&path==='/w/'&&url.searchParams.has('wns'))return url.origin
}
function push64(bytes){
 return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
const vapidAlg={name:'ECDSA',namedCurve:'P-256'}
async function pushIdentity(db){
 const get=()=>db.prepare('SELECT public_key,private_jwk FROM push_identity WHERE id=1').bind().first()
 const saved=await get()
 if(saved)return saved
 const pair=await crypto.subtle.generateKey(vapidAlg,true,['sign','verify'])
 const pub=push64(await crypto.subtle.exportKey('raw',pair.publicKey))
 const secret=await crypto.subtle.exportKey('jwk',pair.privateKey)
 await db.prepare('INSERT OR IGNORE INTO push_identity(id,public_key,private_jwk) VALUES(1,?,?)').bind(pub,JSON.stringify(secret)).run()
 return get()
}
async function reminderRequest(db,b,who,req,now,env){
 const origin=req.headers.get('origin')
 if(!who||origin&&origin!==new URL(req.url).origin)return problem('בקשה לא תקינה',403)
 if(b.action==='pushOn'&&(!pushService(b.endpoint)||b.optIn!==true))return problem('לא ניתן להפעיל תזכורת במכשיר הזה')
 await ensureReminders(db)
 if(b.action==='pushOff'){
  await db.prepare('DELETE FROM push_devices WHERE player=?').bind(who).run()
  return reply({enabled:false})
 }
 await ensureReminderClock(env)
 const identity=await pushIdentity(db)
 if(b.action==='pushInfo'){
  const saved=await db.prepare('SELECT endpoint,refreshed FROM push_devices WHERE player=?').bind(who).first()
  const enabled=!!saved&&saved.endpoint===b.endpoint
  if(enabled&&saved.refreshed<now-7*86400000){
   await db.prepare('UPDATE push_devices SET refreshed=? WHERE player=? AND endpoint=?').bind(now,who,b.endpoint).run()
  }
  return reply({key:identity.public_key,enabled})
 }
 if(b.key!==identity.public_key)return problem('יש לרענן את המשחק',409)
 // Re-enrolling the same installation must not reset today's delivery.
 const day=scoreDay(now)
 await db.prepare(`INSERT INTO push_devices(player,endpoint,refreshed,last_day)
  VALUES(?,?,?,CASE WHEN ? THEN ? ELSE '' END)
  ON CONFLICT(player) DO UPDATE SET endpoint=excluded.endpoint,refreshed=excluded.refreshed,
  last_day=max(push_devices.last_day,excluded.last_day)`)
  .bind(who,b.endpoint,now,reminderHour(now)>=18?1:0,day).run()
 return reply({enabled:true})
}
const reminderClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',hour:'2-digit',hourCycle:'h23'})
const reminderHour=now=>Number(reminderClock.format(now))
async function pushAuthorization(db,identity,origin,now){
 const existing=await db.prepare('SELECT token FROM push_auth WHERE origin=? AND valid_until>?').bind(origin,now).first()
 if(existing)return existing.token
 const utf8=new TextEncoder(),part=x=>push64(utf8.encode(JSON.stringify(x)))
 const data=part({typ:'JWT',alg:'ES256'})+'.'+part({aud:origin,exp:Math.floor(now/1000)+10800,sub:'https://salados.co.il/'})
 const key=await crypto.subtle.importKey('jwk',JSON.parse(identity.private_jwk),vapidAlg,false,['sign'])
 const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,utf8.encode(data))
 const token='vapid t='+data+'.'+push64(signature)+', k='+identity.public_key
 await db.prepare('INSERT OR REPLACE INTO push_auth(origin,token,valid_until) VALUES(?,?,?)').bind(origin,token,now+7200000).run()
 return token
}
async function dailyReminders(env,scheduled){
 const db=env.DB,now=Date.now(),day=scoreDay(scheduled)
 // A delayed alarm must never send after the reminder window closes.
 if(reminderHour(scheduled)!==18||reminderHour(now)!==18||day!==scoreDay(now))return
 await ensureReminders(db)
 await ensureDailyTables(db)
 await db.prepare('DELETE FROM push_devices WHERE refreshed<?').bind(now-180*86400000).run()
 // Atomic claim also guards overlapping ticks. Never retry ambiguous sends.
 const rows=(await db.prepare(`UPDATE push_devices SET last_day=? WHERE player IN (
   SELECT d.player FROM push_devices d WHERE d.last_day<?
   AND NOT EXISTS(SELECT 1 FROM spark_votes s WHERE s.day=? AND s.player=d.player)
   AND NOT EXISTS(SELECT 1 FROM spark_attempts a WHERE a.day=? AND a.player=d.player)
   ORDER BY d.last_day,d.refreshed LIMIT 20
  ) RETURNING endpoint,player`).bind(day,day,day,day).all()).results
 if(!rows.length)return 0
 const identity=await pushIdentity(db),tokens=new Map()
 async function deliver({endpoint,player}){
  const origin=pushService(endpoint)
  if(!origin)return
  if(!tokens.has(origin))tokens.set(origin,pushAuthorization(db,identity,origin,now))
  const authorization=await tokens.get(origin)
  // Payload-free Web Push. The installed worker provides fixed Hebrew copy.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000)
  try{
   const res=await fetch(endpoint,{method:'POST',redirect:'manual',signal:controller.signal,
    headers:{Authorization:authorization,TTL:'3600',Urgency:'normal',Topic:'salados-daily'}})
   await res.body?.cancel()
   if(res.status===404||res.status===410){
    await db.prepare('DELETE FROM push_devices WHERE player=? AND endpoint=?').bind(player,endpoint).run()
   }else if(!res.ok)console.warn('Daily reminder declined',res.status)
  }finally{clearTimeout(timer)}
 }
 for(let i=0;i<rows.length;i+=4){
  const group=await Promise.allSettled(rows.slice(i,i+4).map(deliver))
  if(group.some(v=>v.status==='rejected'))console.warn('Daily reminder delivery incomplete')
 }
 return rows.length
}

// Israel runs at UTC+2 or UTC+3. Check the offset on the target date,
// including nights when DST changes, instead of adding 24h to a local hour.
function nextReminderTime(now){
 const afternoon=Date.parse(scoreDay(now)+'T15:00:00Z')
 for(const day of [afternoon,afternoon+86400000]){
  const target=reminderHour(day)===18?day:day+3600000
  if(target>now)return target
 }
 throw Error('Invalid reminder date')
}

// One private Durable Object for the service. Only an alarm can send pushes.
// The public Worker can check that a wake-up is scheduled, never trigger a send.
export class ReminderClock{
 constructor(ctx,env){this.storage=ctx.storage;this.env=env}
 async fetch(){
  if(await this.storage.getAlarm()===null)await this.storage.setAlarm(nextReminderTime(Date.now()))
  return new Response(null,{status:204})
 }
 async alarm(){
  const now=Date.now(),next=nextReminderTime(now)
  if(reminderHour(now)!==18){await this.storage.setAlarm(next);return}
  // Arm recovery before I/O. A failed delivery cannot wedge tomorrow's clock.
  await this.storage.setAlarm(now+60000)
  const count=await dailyReminders(this.env,now)
  const batch=Date.now()+10000
  await this.storage.setAlarm(count===20&&reminderHour(batch)===18?batch:next)
 }
}
async function ensureReminderClock(env){
 if(!env.REMINDER_CLOCK){
  if(files===null)throw Error('Missing reminder clock binding')
  return
 }
 const clock=env.REMINDER_CLOCK.getByName('daily')
 const res=await clock.fetch('https://clock.internal/ensure')
 if(!res.ok)throw Error('Reminder clock unavailable')
}
