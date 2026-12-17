// Notification-only worker. Leave the live game and room API on the network.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('הניצוץ היומי מחכה לך 💡',{
  body:'חידה אחת, ניסיון אחד. כמה שחקנים יחשבו כמוך?',
  lang:'he',dir:'rtl',icon:'/icon-192.png',tag:'salados-daily',renotify:false
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const target=new URL('/#daily',self.location.origin).href
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const existing=windows.find(w=>w.url===target)
  if(existing)return existing.focus()
  // Don't replace a room, duel queue, or in-progress answer.
  return self.clients.openWindow(target)
 })())
})
