// Real Worker, SQLite and Web Crypto. No registration or delivery on the network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {dbForPreview} from './sqlite.mjs'
import worker,{ReminderClock} from '../dist/salados/index.js'
const DB=dbForPreview(),env={DB},tokens=Array.from({length:35},()=>crypto.randomUUID())
let now=Date.parse('2026-12-17T10:20:00Z')
Date.now=()=>now
const config=JSON.parse(readFileSync('wrangler.example.json','utf8'))
assert.equal(config.durable_objects.bindings.find(b=>b.name==='REMINDER_CLOCK').class_name,'ReminderClock')
assert(config.migrations.some(m=>m.new_sqlite_classes?.includes('ReminderClock')))
assert.equal(config.triggers,undefined)
let wake=null
const storage={async getAlarm(){return wake},async setAlarm(time){wake=time}}
const clock=new ReminderClock({storage},env)
env.REMINDER_CLOCK={getByName(name){
 assert.equal(name,'daily')
 return {fetch:()=>clock.fetch()}
}}
const scheduledAt=iso=>assert.equal(wake,Date.parse(iso))

const request=async(i,action,fields={},status=200,origin='https://salados.co.il')=>{
 const res=await worker.fetch(new Request('https://salados.co.il/api/room',{method:'POST',headers:{'Content-Type':'application/json',origin},
  body:JSON.stringify({token:tokens[i],action,...fields})}),env)
 const r=await res.json()
 assert.equal(res.status,status,action+' '+JSON.stringify(r))
 assert(!JSON.stringify(r).includes(tokens[i])&&!JSON.stringify(r).includes('private_jwk'))
 return r
}
for(const table of ['push_devices','push_identity','push_auth','spark_votes'])DB.prepare('DROP TABLE '+table).bind().run()
const due=await request(0,'sparkStatus')
assert.deepEqual(due,{day:'2026-12-17',played:false})
const {ticket}=await request(0,'sparkStart',{day:due.day})
const result=await request(0,'sparkVote',{day:due.day,answer:0,ticket})
assert(result.result)
assert((await request(0,'sparkStatus')).played)
const [a,b]=await Promise.all([request(0,'pushInfo'),request(1,'pushInfo')])
scheduledAt('2026-12-17T16:00Z')
assert.equal(a.key,b.key)
assert.deepEqual(Object.keys(a).sort(),['enabled','key'])
assert.equal(a.enabled,false)
const raw=Buffer.from(a.key,'base64url')
assert.equal(raw.length,65)
const pub=await crypto.subtle.importKey('raw',raw,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
const url=i=>['https://web.push.apple.com/','https://fcm.googleapis.com/fcm/send/','https://updates.push.services.mozilla.com/wpush/v2/'][i%3]+'TestFakeHandle_0123456789-'+i
const enable=(i,status=200,extra={})=>request(i,'pushOn',{endpoint:url(i),key:a.key,optIn:true,...extra},status)
for(const endpoint of ['https://example.org/notify','http://web.push.apple.com/0123456789abcdef','https://web.push.apple.com.evil.test/0123456789abcdef','https://fcm.googleapis.com/','https://user@web.push.apple.com/abcdefgh123467890','https://web.push.apple.com:8080/123456789abcdef2'])await enable(0,400,{endpoint})
await enable(0,400,{optIn:false})
await enable(0,409,{key:'not-the-active-key'})
await request(0,'pushOn',{endpoint:url(0),key:a.key,optIn:true},403,'https://other.test')
for(let i=0;i<5;i++)await enable(i)
assert((await request(1,'pushInfo',{endpoint:url(1)})).enabled)
assert(!(await request(2,'pushInfo',{endpoint:url(1)})).enabled)
await request(3,'pushOff')
const sends=[]
globalThis.fetch=async(endpoint,opts)=>{
 sends.push({endpoint,opts})
 return new Response(null,{status:endpoint===url(2)?410:201})
}
const tick=async iso=>{
 now=Date.parse(iso)
 wake=null
 await clock.alarm()
}
await tick('2026-12-17T15:00Z')
assert.equal(sends.length,0)
scheduledAt('2026-12-17T16:00Z')
await Promise.all([tick('2026-12-17T16:00Z'),tick('2026-12-17T16:00Z')])
scheduledAt('2026-12-18T16:00Z')
assert.deepEqual(sends.map(x=>x.endpoint).sort(),[url(1),url(2),url(4)].sort())
assert(!(await request(2,'pushInfo',{endpoint:url(2)})).enabled)
await enable(1)
await enable(6)
await tick('2026-12-17T16:05Z')
assert.equal(sends.length,3)
assert.equal(new Set(sends.filter(x=>x.endpoint.startsWith("https://fcm.googleapis.com/")).map(x=>x.opts.headers.Authorization)).size,1)
for(const {endpoint,opts} of sends){
 assert.equal(opts.method,'POST')
 assert.equal(opts.redirect,'manual')
 assert.equal(opts.body,undefined)
 const [,jwt,key]=opts.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/)
 assert.equal(key,a.key)
 const [header,claims,sig]=jwt.split('.')
 const payload=JSON.parse(Buffer.from(claims,'base64url'))
 assert.equal(payload.aud,new URL(endpoint).origin)
 assert(payload.exp>now/1000&&payload.exp<now/1000+86400)
 assert(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,Buffer.from(sig,'base64url'),Buffer.from(header+'.'+claims)))
}
sends.length=0
await tick('2026-12-18T16:00Z')
assert.deepEqual(sends.map(x=>x.endpoint).sort(),[0,1,4,6].map(url).sort())
sends.length=0
await tick('2027-07-09T15:00Z')
assert.equal(sends.length,0,'expire inactive devices')
now=Date.parse('2027-07-10T08:00Z')
for(let i=0;i<30;i++)await enable(i)
await tick('2027-07-10T15:00Z')
assert.equal(sends.length,20)
scheduledAt('2027-07-10T15:00:10Z')
await tick('2027-07-10T15:00:10Z')
scheduledAt('2027-07-11T15:00Z')
await tick('2027-07-10T16:00Z')
assert.equal(sends.length,30)
assert.equal(new Set(sends.map(x=>x.endpoint)).size,30)
const handlers={},notices=[],opened=[]
const sw=readFileSync('dist/salados/assets/salados-sw.js','utf8')
runInNewContext(sw,{self:{location:{origin:'https://salados.co.il'},addEventListener:(n,cb)=>handlers[n]=cb,registration:{showNotification:(...x)=>notices.push(x)},clients:{matchAll:()=>[{url:'https://salados.co.il/?room=123456'}],openWindow:url=>opened.push(url)}},URL})
assert(!handlers.fetch)
const event=type=>new Promise(resolve=>handlers[type]({waitUntil:resolve,notification:{close(){}}}))
await event('push')
assert.match(notices[0][0],/הניצוץ היומי/)
await event('notificationclick')
assert.deepEqual(opened,['https://salados.co.il/#daily'])
console.log('Daily reminders: VAPID, consent, allowlist, Israel DST, expired devices, deduplication, opting out, separate daily links and completed votes passed')

// Exercise the UI against the real room handler with a mock browser permission UI.
const alertsCode=readFileSync('web/lobby.js','utf8')+';dailyAlerts'
const mockClient=(platform='Android',permission='default')=>{
 const button={},info={},stored=new Map(),actions=[]
 const ui={isConnected:true,querySelector:name=>name==='button'?button:info}
 let subscription=null,attempts=0
 const Notification={permission}
 const window={Notification,PushManager:{},addEventListener(){}}
 window.top=window
 const registration={pushManager:{
  getSubscription:async()=>subscription,
  async subscribe(opts){
   attempts++
   assert.equal(opts.userVisibleOnly,true)
   assert.equal(Buffer.from(opts.applicationServerKey).toString('base64url'),a.key)
   Notification.permission='granted'
   return subscription={endpoint:url(32),unsubscribe:async()=>{subscription=null}}
  }
 }}
 const serviceWorker={register:async()=>registration,getRegistration:async()=>registration,ready:Promise.resolve(registration)}
 const api=runInNewContext(alertsCode,{
  window,Notification,atob,isSecureContext:true,document:{addEventListener(){}},
  setInterval(){},setTimeout(){},matchMedia:()=>({matches:false}),navigator:{userAgent:platform,serviceWorker},
  load:k=>stored.get(k),save:(k,v)=>stored.set(k,v),playerKey:()=>tokens[32],
  roomRequest:({action,...rest})=>{actions.push(action);return request(32,action,rest)}
 })
 return {mount:()=>api.mount(ui),button,info,attempts:()=>attempts,actions,api}
}
for(const [os,permission,message] of [['iPhone','default',/מסך הבית/],['Android','denied',/חסומות/]]){
 const client=mockClient(os,permission)
 await client.mount()
 assert.equal(client.button.hidden,true)
 assert.match(client.info.textContent,message)
 assert.deepEqual(client.actions,[])
}
const client=mockClient()
await client.mount()
assert.equal(client.attempts(),0)
assert.deepEqual(client.actions,['pushInfo'])
assert.equal(client.button.textContent,'הפעלת תזכורת')
await Promise.all([client.button.onclick(),client.button.onclick()])
assert.equal(client.attempts(),1)
assert.equal(client.button.textContent,'כיבוי התזכורת')
now+=150*86400000
await client.api.refresh()
now+=50*86400000
await tick(new Date(now).toISOString())
await client.mount()
assert.equal(client.button.textContent,'כיבוי התזכורת')
await client.button.onclick()
assert.equal(client.button.textContent,'הפעלת תזכורת')
await client.api.refresh()
assert.equal(client.actions.at(-1),'pushOff')
assert.equal(client.attempts(),1)
assert.equal((await request(32,'pushInfo',{endpoint:url(32)})).enabled,false)
console.log('Reminder UI: iOS instructions, blocked permission, explicit opt-in, renewal, double-click and disable passed')

// Persist across restarts, deadline changes and transient database failures.
await tick('2027-03-25T16:00Z')
scheduledAt('2027-03-26T15:00Z')
await tick('2027-10-30T15:00Z')
scheduledAt('2027-10-31T16:00Z')
now=Date.parse('2027-10-31T16:00Z')
const restarted=new ReminderClock({storage},env)
await restarted.fetch()
scheduledAt('2027-10-31T16:00Z')
const outage=new ReminderClock({storage},{DB:{prepare(){throw Error('offline')}}})
await assert.rejects(outage.alarm(),/offline/)
scheduledAt('2027-10-31T16:01Z')
await tick('2027-10-31T16:01Z')
scheduledAt('2027-11-01T16:00Z')
console.log('Reminder alarm: winter, summer, both DST boundaries, resumption, backoff and next batch passed')
