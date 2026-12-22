import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import worker from '../dist/server/index.js'
import {dbForPreview} from './sqlite.mjs'

const config = JSON.parse(await readFile(new URL('../wrangler.example.json', import.meta.url)))
assert.equal(config.main, 'dist/salados/index.js')
assert.equal(config.assets.directory, 'dist/salados/assets')
assert.equal(config.workers_dev, true)
const [binding] = config.d1_databases
assert.equal(binding.binding, 'DB')
assert.equal(binding.migrations_dir, 'drizzle')
assert((await readdir(binding.migrations_dir)).some(name=>name.endsWith('.sql')))
assert.equal(typeof worker.fetch, 'function')

const DB=dbForPreview()
const request=(path,init)=>worker.fetch(new Request('https://example.org/'+path,init), {DB})
const home=await request('')
assert.equal(home.status,200)
assert((await home.text()).includes('href="manifest.webmanifest"'))
const manifest=await (await request('manifest.webmanifest')).json()
assert.equal(manifest.display,'standalone')
assert.equal((await request(manifest.start_url)).status,200)
for(const {src,sizes} of [...manifest.icons,{src:'icon-180.png',sizes:'180x180'}]){
 const res=await request(src)
 assert.equal(res.status,200,src)
 const png=Buffer.from(await res.arrayBuffer())
 assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
}
for(const art of ['lobby-portrait.webp','lobby-landscape.webp']){
 const frame=await request(art)
 assert.equal(frame.status,200,art)
 assert.equal(frame.headers.get('content-type'),'image/webp',art)
 assert.deepEqual(await readFile(config.assets.directory+'/'+art),Buffer.from(await frame.arrayBuffer()),art)
}
for(const path of ['ziko','prompts.js','ziko-data.js','hebrew.ttf'])assert.equal((await request(path)).status,200,path)
// The full answer bank is server-only, whatever its name was in earlier builds.
for(const path of ['bank.js','worker/bank.js','tools/match.js'])assert.equal((await request(path)).status,404,path)
for(const path of ['.env','wrangler.jsonc','scripts/dev.mjs','track-action','podium-a'])assert.equal((await request(path)).status,404,path)
const token=crypto.randomUUID()
for(const account of ['one','two']){
 const res=await request('api/room',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':account},body:JSON.stringify({action:'board',token})})
 assert.equal(res.status,200)
 assert.equal((await res.json()).online,1)
}
console.log('Standalone Worker, local DB, guest presence, manifest, icon dimensions and public asset boundary passed')

// Compare the static files selected for workers.dev with the verified local
// build. A previous build must not leak a different game or a test fixture.
const publicFiles=await readdir(config.assets.directory)
assert(publicFiles.every(f=>!f.startsWith('ziko')))
const markup=await readFile(config.assets.directory+'/index.html','utf8')
for(const [,file] of markup.matchAll(/(?:src|href)="([^"]+)"/g))assert(publicFiles.includes(file),file)
for(const file of publicFiles){
 if(file==='_headers')continue
 const served=await request(file)
 assert.equal(served.status,200,file)
 assert.deepEqual(await readFile(config.assets.directory+'/'+file),Buffer.from(await served.arrayBuffer()),file)
}
const {default:live}=await import('../'+config.main)
const screens=host=>live.fetch(new Request('https://'+host+'.versus-magazine.workers.dev/screens'),{DB})
assert.equal((await screens('salados')).status,404)
assert.equal((await screens('01234567-salados')).status,200)
const route=(path,data)=>live.fetch(new Request('https://example.org/'+path,data&&{
 method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,token:data.token||crypto.randomUUID()})
}),{DB})
for(const path of ['ziko','ziko.html','ziko-data.js','api/ziko','track-view','podium-a','wrangler.jsonc']){
 assert.equal((await route(path,{action:'create'})).status,404,path)
}
assert.equal((await route('api/room',{action:'board',token})).status,200)
const created=await (await route('api/room',{action:'create',name:'תפוח'})).json()
assert.match(created.code,/^\d{6}$/)
const joined=await (await route('api/room',{action:'join',code:created.code,name:'קיווי'})).json()
assert.equal(joined.players.length,2)
console.log('Cloudflare assets, isolated Salados API, scoreboard and two-player room passed')

const head=markup.split('</head>')[0]
assert(head.includes('lang="he"')&&head.includes('dir="rtl"'))
const property=name=>{
 const values=Array.from(head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)).filter(m=>m[1]===name)
 assert.equal(values.length,1,name)
 return values[0][2]
}
assert.match(property('description'),/25 שניות.*20 שחקנים/)
assert.equal(property('og:url'),'https://salados.co.il/')
assert.equal(property('og:type'),'website')
assert.equal(property('og:title'),'סלאדוס • כמה נדיר הראש שלך?')
assert.match(property('og:description'),/התשובה הכי נדירה מנצחת/)
assert.equal(property('og:image'),'https://salados.co.il/og-image.png')
const image=await request('og-image.png')
assert.equal(image.headers.get('content-type'),'image/png')
const data=Buffer.from(await image.arrayBuffer())
assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a')
for(const [name,offset,px] of [['width',16,1200],['height',20,630]]){
 assert.equal(data.readUInt32BE(offset),px)
 assert.equal(property('og:image:'+name),String(px))
}
console.log('Static Open Graph preview and 1200x630 PNG passed')
