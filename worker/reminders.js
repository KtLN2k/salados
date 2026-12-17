// Only the scheduled handler can send. A subscription never supplies message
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
async function reminderRequest(db,b,who,req,now){
 const origin=req.headers.get('origin')
 if(!who||origin&&origin!==new URL(req.url).origin)return problem('בקשה לא תקינה',403)
 if(b.action==='pushOn'&&(!pushService(b.endpoint)||b.optIn!==true))return problem('לא ניתן להפעיל תזכורת במכשיר הזה')
 await ensureReminders(db)
 if(b.action==='pushOff'){
  await db.prepare('DELETE FROM push_devices WHERE player=?').bind(who).run()
  return reply({enabled:false})
 }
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
 // Wrangler uses UTC. Only one of the two candidate hours is 18:00 in Israel.
 if(reminderHour(scheduled)!==18||reminderHour(now)!==18||day!==scoreDay(now))return
 await ensureReminders(db)
 await ensureSpark(db)
 await db.prepare('DELETE FROM push_devices WHERE refreshed<?').bind(now-180*86400000).run()
 // Atomic claim also guards overlapping ticks. Never retry ambiguous sends.
 const rows=(await db.prepare(`UPDATE push_devices SET last_day=? WHERE player IN (
   SELECT d.player FROM push_devices d WHERE d.last_day<?
   AND NOT EXISTS(SELECT 1 FROM spark_votes s WHERE s.day=? AND s.player=d.player)
   ORDER BY d.last_day,d.refreshed LIMIT 20
  ) RETURNING endpoint,player`).bind(day,day,day).all()).results
 if(!rows.length)return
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
}
