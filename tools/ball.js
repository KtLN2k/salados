// Build-time only. The Worker receives just the chosen cards, never the
// authoring helpers. Within one version the order must remain stable because
// the client sends a compact history by position (last-ball-v3).
import {readFileSync} from 'node:fs'
import logic from './ball/logic.cjs'
import language from './ball/language.cjs'
import nature from './ball/nature.cjs'
import world from './ball/world.cjs'
import visual from './ball/visual.cjs'
import traps from './ball/traps.cjs'
import classic from './ball/classic.cjs'

const result=[],texts=new Set()
const key=s=>s.normalize('NFC').replace(/["'׳״.?,!\u0591-\u05c7\s]/g,'').toLowerCase()
function take(c){
 const q=key(c.prompt+'|'+(c.display||''))
 if(!c.family||!c.topic||!Number.isInteger(c.level)||c.level<1||c.level>5||
  !c.prompt.trim()||c.prompt.length>=48||texts.has(q)||c.answers.length!==3||
  new Set(c.answers.map(x=>x.trim().toLowerCase())).size!==3||
  c.answers.some(s=>!s.trim()||s.length>21||s!==s.trim()))throw Error('Invalid card: '+JSON.stringify(c))
 texts.add(q);result.push(c)
}
// Keep a spread of mechanics even as themed packs grow. Exclude overlapping
// atlas and science classics in favour of the newer, graded sets.
const extras=[...visual,...classic.filter(c=>!['מפה עולמית','מדע וטבע'].includes(c.topic))]
for(let level=1;level<=5;level++){
 const groups=new Map()
 for(const c of [...logic,...language,...nature,...world,...traps])if(c.level===level)take(c)
 for(const c of extras)if(c.level===level){
  if(!groups.has(c.family))groups.set(c.family,[])
  groups.get(c.family).push(c)
 }
 for(let index=0;result.length<level*600;index++){
  const before=result.length
  for(const family of groups.values())if(family[index]&&result.length<level*600)take(family[index])
  if(before===result.length)throw Error('Missing cards for level '+level+': '+(level*600-result.length))
 }
 if(result.length!==level*600)throw Error('Check level quotas')
}
// Positions 0..2999 are part of the existing room and browser history.
// Five original prompts per stage in every new theme. Never shuffle at build.
const situations=readFileSync(new URL('ball/situations.txt',import.meta.url),'utf8')
for(const block of situations.trim().split(/^\[/m).slice(1)){
 const [header,...questions]=block.trim().split('\n')
 const [topic,theme]=header.slice(0,-1).split('|')
 if(questions.length!==25||!theme)throw Error('Expected 25 prompts for '+topic)
 questions.forEach((line,i)=>{
  const [prompt,...answers]=line.split('|')
  take({topic,family:'scene-'+theme,level:1+Math.floor(i/5),prompt,answers})
 })
}
// Preserve the first 3500 positional IDs. Each challenge is a fixed four-part
// puzzle (prompt, correct answer and two distractors). Shuffle only at deal.
for(const volume of ['challenges1','challenges2']){
 const rows=readFileSync(new URL('ball/'+volume+'.txt',import.meta.url),'utf8')
 for(const line of rows.trim().split('\n')){
  const [stage,topic,family,prompt,...answers]=line.split('|')
  take({topic,family,level:Number(stage),prompt,answers})
 }
}
export default result
