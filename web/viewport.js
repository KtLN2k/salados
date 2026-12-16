// On keyboards that overlay the layout, only the visual viewport shrinks.
function playArea(width,height,top,insetTop,insetBottom){
 const space=height-insetTop-insetBottom
 return {
  height:Math.round(height),top:Math.max(0,Math.round(top)),
  tall:space>=550,size:space<225?'tiny':space<339?'short':space<420?'compact':'normal',
  split:width>=520&&space<420
 }
}
function fieldShift(rect,top,height){
 const gap=Math.min(40,Math.floor(height*.12))
 if(rect.bottom>top+height-gap)return Math.ceil(rect.bottom-(top+height-gap))
 if(rect.top<top+gap)return Math.floor(rect.top-top-gap)
 return 0
}
const activeViewport=(()=>{
 const root=document.documentElement,view=window.visualViewport,body=document.body
 const coarse=matchMedia('(pointer:coarse)')
 let scheduled=0,settle=0,storedWidth=0,lastSize=""
 function viewport(){
  if(view&&Math.abs(view.scale-1)>.035)return null
  return {width:view?.width||innerWidth,height:view?.height||innerHeight,top:view?.offsetTop||0}
 }
 function revealName(){
  const v=viewport(),el=document.activeElement
  if(!v||!el?.matches('.player,#room-code')||!(coarse.matches||v.width<900))return
  const slot=el.closest('.name-slot')||el
  const delta=fieldShift(slot.getBoundingClientRect(),v.top,v.height)
  if(delta)window.scrollBy({top:delta,behavior:'instant'})
 }
 function sync(){
  scheduled=0
  const v=viewport()
  if(!v)return
  const question=body.classList.contains('playing')
  if(question){
   const css=getComputedStyle(root)
   const room=playArea(v.width,v.height,v.top,parseFloat(css.getPropertyValue('--safe-top'))||0,parseFloat(css.getPropertyValue('--safe-bottom'))||0)
   const h=room.height+'px',y=room.top+'px'
   if(root.style.getPropertyValue('--visible')!==h)root.style.setProperty('--visible',h)
   if(root.style.getPropertyValue('--shift-y')!==y)root.style.setProperty('--shift-y',y)
   if(body.dataset.room!==room.size)body.dataset.room=room.size
   body.classList.toggle('split',room.split)
   body.classList.toggle('tall',room.tall)
   const sample=v.width+'/'+h+'/'+y
   if(sample!==lastSize){
    lastSize=sample
    // Scroll only the inner play surface if a floating keyboard or large
    // accessibility font leaves the input outside the usable rectangle.
    const field=document.querySelector('#entry')
    if(field&&document.activeElement===field){
     const delta=fieldShift(field.getBoundingClientRect(),v.top,v.height)
     if(delta>0)body.scrollTop+=delta
     else if(body.scrollTop&&delta<0)body.scrollTop=Math.max(0,body.scrollTop+delta)
    }
   }
  }else if(body.classList.contains('naming')){
   const editing=document.activeElement?.matches('.player,#room-code')
   // Keep the name fields in their original positions while the keyboard slides in.
   if(!editing||Math.abs(storedWidth-v.width)>60){
    storedWidth=v.width
    const stable=Math.max(innerHeight,v.height)
    root.style.setProperty('--lobby-height',Math.round(stable)+'px')
   }
   clearTimeout(settle)
   if(editing)settle=setTimeout(revealName,115)
  }
 }
 function queue(){if(!scheduled)scheduled=requestAnimationFrame(sync)}
 function refresh(){
  clearTimeout(settle)
  lastSize="";body.scrollTop=0
  delete body.dataset.room
  if(scheduled)cancelAnimationFrame(scheduled)
  scheduled=0
  body.classList.toggle('playing',!!document.querySelector('#entry'))
  body.classList.toggle('naming',!!document.querySelector('.roster,#kit-alias'))
  sync()
 }
 view?.addEventListener('resize',queue,{passive:true})
 view?.addEventListener('scroll',queue,{passive:true})
 window.addEventListener('resize',queue,{passive:true})
 window.addEventListener('pageshow',queue)
 window.addEventListener('orientationchange',()=>{queue();setTimeout(queue,350)})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()})
 document.addEventListener('focusin',queue)
 document.addEventListener('focusout',queue)
 document.addEventListener('pointerdown',e=>{
  if(e.target.closest('form button, .sound')&&document.activeElement?.id==='entry'){
   e.preventDefault()
  }
 })
 return {refresh,queue}
})()
