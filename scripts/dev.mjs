import {localPodium} from './demo-podium.mjs'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {dbForPreview} from './sqlite.mjs'
import './build.mjs'
const {default:worker}=await import('../dist/server/index.js')
const DB=dbForPreview()
const podium=localPodium(DB)
const argv=process.argv
const flag=k=>argv.includes(k)?argv[argv.indexOf(k)+1]:null
const port=Number(flag('--port')||process.env.PORT||4173)
createServer(async(req,res)=>{
 try{
  if(['/podium-a','/podium-b'].includes(req.url)){
   const html=await (await worker.fetch(new Request('http://localhost/'),{DB})).text()
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'})
   res.end(podium(Number(req.url.endsWith('-b')),html))
   return
  }
  if(['/track-screens','/track-action','/question-screens','/prize-screens'].includes(req.url)){
   let n=0
   const html=readFileSync('scripts/screens.html','utf8')
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'})
   res.end(html.replaceAll('src="/"',()=>'src="/track-view?room=demo&n='+[20,2,3,4,20][n++]+(req.url==='/track-action'?'&pose=.47':req.url==='/question-screens'?'&entry':req.url==='/prize-screens'?'&prize='+(3+(n-1)%3):'')+'"').replaceAll('179',req.url==='/question-screens'?'179':'390'))
   return
  }
  if(['/ball-screens','/stage-screens','/puzzle-screens'].includes(req.url)){
   const html=readFileSync('scripts/screens.html','utf8')
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'})
   res.end(html.replaceAll('src="/"','src="/ball-view?room=demo&view='+req.url.slice(1)+'"').replaceAll('179','390'))
   return
  }
  if(req.url.startsWith('/ball-view?room=demo')||req.url.startsWith('/track-view?room=demo')){
   const html=await (await worker.fetch(new Request('http://localhost/'),{DB})).text()
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'})
   res.end(html.replace('</body>','<script>'+readFileSync(req.url.startsWith('/track-')?'scripts/track-view.js':'scripts/ball-view.js','utf8')+'</script></body>'))
   return
  }
  if(['/screens','/ziko-screens'].includes(req.url)){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'})
   const html=readFileSync('scripts/screens.html','utf8')
   res.end(req.url==='/screens'?html:html.replaceAll('src="/"','src="/ziko"'))
   return
  }
  const chunks=[]
  for await(const chunk of req)chunks.push(chunk)
  const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined})
  const reply=await worker.fetch(request,{DB})
  res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()))
 }catch(e){console.error(e);res.writeHead(500);res.end()}
}).listen(port,flag('--host')||'0.0.0.0',()=>console.log('Salados preview on '+port))
