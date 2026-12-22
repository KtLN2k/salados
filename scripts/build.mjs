import cards from '../tools/ball.js'
import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['tools/build.cjs'])
execFileSync(process.execPath,['tools/ziko-build.cjs'])
const types={js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',html:'text/html; charset=utf-8',svg:'image/svg+xml',ttf:'font/ttf',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8'}
const assets={}
// The public Cloudflare target uses asset-first routing and only Salados.
// The combined bundle remains available for local development and Ziko tests.
const publicDir='dist/salados/assets'
rmSync(publicDir,{recursive:true,force:true})
mkdirSync(publicDir,{recursive:true})
// Publish each room asset with its matching arena code. A partly refreshed
// HTML document must never leave the room picker without its dependencies.
const pairs={'rooms.js':'ball.js','rooms.css':'ball.css'}
for(const file of readdirSync('web')){
 // A copy left by builds before the split holds every answer. Never serve it.
 if(file==='bank.js')continue
 if(Object.values(pairs).includes(file))continue
 const type=types[file.split('.').at(-1)]
 if(!type)throw Error(file)
 let body=read('web/'+file)
 if(file==='index.html')body=Buffer.from(body.toString().replace('<script src="ball.js"></script>','').replace('<link rel="stylesheet" href="ball.css">',''))
 if(pairs[file]){
  const other=read('web/'+pairs[file])
  body=Buffer.concat(file==='rooms.js'?[other,Buffer.from('\n;\n'),body]:[body,Buffer.from('\n'),other])
 }
 if(!file.startsWith('ziko'))write(publicDir+'/'+file,body)
 assets['/'+file]=[type,body.toString('base64')]
}
mkdirSync('dist/server',{recursive:true})
// Existing Workers Builds deployments do not run D1 migrations automatically.
// Apply the idempotent, additive migrations once per DB binding on a miss.
const judgeDDL=['0005_judge','0007_judge_terms','0009_concept_lookup','0010_judge_rejects'].flatMap(name=>read('drizzle/'+name+'.sql','utf8').split('--> statement-breakpoint').map(s=>s.trim()))
const dailyDDL=['0006_spark','0011_spark_attempts','0012_crews'].flatMap(name=>read('drizzle/'+name+'.sql','utf8').split('--> statement-breakpoint').map(s=>s.trim()))
const reminderDDL=read('drizzle/0008_daily_reminders.sql','utf8').split('--> statement-breakpoint').map(s=>s.trim())
const source='const reminderDDL='+JSON.stringify(reminderDDL)+';\nconst dailyDDL='+JSON.stringify(dailyDDL)+';\nconst judgeDDL='+JSON.stringify(judgeDDL)+';\n'+['worker/bank.js','web/players.js','web/ziko-data.js','web/ziko-engine.js','worker/learning.js','worker/judge.js','tools/ball.js','worker/ball.js','worker/crews.js','worker/board.js','tools/spark.js','worker/spark.js','worker/reminders.js','worker/duel.js','worker/index.js'].map(f=>f==='tools/ball.js'?'const ballCards='+JSON.stringify(cards):read(f,'utf8')).join('\n;\n')
write('dist/server/index.js','const files='+JSON.stringify(assets)+';\n'+source)
write(publicDir+'/_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Cache-Control: no-cache
/manifest.webmanifest
  Content-Type: application/manifest+json
`)
const previewHTML=read('scripts/mobile-preview.html','utf8')
write('dist/salados/index.js','const files=null,previewHTML='+JSON.stringify(previewHTML)+';\n'+source)
