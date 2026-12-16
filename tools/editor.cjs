// The main line must stand alone. Use a separate, short boundary only if needed.
module.exports=({catalog,read,normalize})=>{
 const bank=new Map(catalog.map(t=>[t.id,t]))
 const lines=f=>read(f).split('\n').filter(l=>l&&!l.startsWith('#'))
 const apply=(t,main,rule)=>{
  if(!main||/[<>&]/.test(main+(rule||'')))throw Error('Invalid prompt '+t.id)
  t.main=main
  if(rule)t.rule=rule
  t.prompt=main+(rule?' ('+rule+')':'')
 }
 for(const line of lines('questions.txt')){
  const [id,title,rule]=line.split('|')
  apply(bank.get(id),title,rule)
 }
 // Keep earlier vocabulary available for inference and in-flight games.
 for(const id of 'writing storage oldclock pastcloth pastpaper paststore pastfarm run files internet connector heights engineering autoTool oceanfish blue solids legume chef'.split(' '))bank.get(id).reference=true
 const grouped={
  nature:'sea birds flying reptile bugs dogs fish trees flowers weather desert farm cats monkeys climbers',
  food:'dairy greens nuts roots bread pasta sauce soup sweet pizza pita juice salads cakes ice shake jams saladveg dessertshop coffee marketfruit campfood',
  play:'football winter fitness ball water cards tabletop yard console',
  music:'music drums strings winds dances genres film',
  tech:'keyboard coding pc photo tech',
  things:'skin wear shoes head textiles furniture clean art pencil kitchenhand kitchenpower dive sleep coffeegear gifts',
  people:'class doctor coffeepeople weddingstaff stationstaff medicalstaff auto',
  science:'air space stone shapes bodybone metal vehiclepart'
 }
 for(const [domain,ids] of Object.entries(grouped))for(const id of ids.split(' '))bank.get(id).domain=domain
 for(const t of catalog)if(!t.reference&&!t.domain){
  if(t.type==='R')throw Error('Ungrouped '+t.id)
  t.domain='time'
 }
 // Ordered bands, then interchangeable spellings local to this question.
 for(const block of read('rounds.txt').trim().split(/\n\s*\n/)){
  const [header,...answers]=block.trim().split('\n')
  const [id,domain,main,rule,family,prefix]=header.split('|')
  if(answers.length!==6)throw Error(header+' needs six tiers')
  let t=bank.get(id)
  if(!t){t={id,type:'R'};catalog.push(t);bank.set(id,t)}
  t.domain=domain;t.family=family||t.family||id;t.spellings={};t.edited=true
  if(prefix)t.prefix=prefix
  apply(t,main,rule)
  const used=new Set()
  t.rows=answers.map(line=>line.split(',').map(s=>{
   const [word,...forms]=s.trim().split('~')
   for(const v of [word,...forms]){
    const k=normalize(v)
    if(!k||v.length>50||/[<>&]/.test(v)||used.has(k))throw Error(id+' repeated / invalid '+v)
    used.add(k)
   }
   t.spellings[word]=forms
   return word
  }))
 }
 for(const t of catalog)if(!t.reference&&(!t.main||t.rows.some(row=>row.length<2)))throw Error('Missing prompt or band '+t.id)
}
