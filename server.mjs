import {semantic} from './semantic.mjs'
import {catalog,citations} from './openalex.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
const run=promisify(execFile), cache=new Map()
const parser=fileURLToPath(new URL('./scholar.py',import.meta.url))
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const files={'/':'index.html','/app.mjs':'app.mjs','/metrics.mjs':'metrics.mjs','/style.css':'style.css'}
createServer(async(req,res)=>{
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 try{
 const {pathname,searchParams:q}=new URL(req.url,'http://localhost')
 if(Object.hasOwn(files,pathname)){
 res.setHeader('Content-Type',pathname==='/'?'text/html; charset=utf-8':pathname.endsWith('css')?'text/css':'text/javascript')
 return res.end(await readFile(new URL(files[pathname],import.meta.url)))
 }
 const key=req.headers['x-key']
 if(pathname==='/status')return send({configured:!!key})
 if(req.headers['x-client']!=='dashboard'||req.method!=='POST')return send({error:'Invalid request'},400)

 const id=q.get('id'),start=Number(q.get('start')||0)
 if(pathname==="/semantic"&&id){try{return send(await semantic(id))}catch(e){return send({error:e.message},502)}}
 if(pathname==="/catalog"||pathname==="/openalex"){try{return send(await (pathname==="/catalog"?catalog(id):citations(id,start)))}catch(e){return send({error:e.message},502)}}
 if(!key){
 if(!['/profiles','/author','/history','/cites'].includes(pathname)||!id)return send({error:'Invalid query'},400)
 const hash=JSON.stringify([pathname,id,start])
 const previous=cache.get(hash)
 if(previous?.until>Date.now())return send(previous.data)
 const {stdout}=await run('python3',[parser,pathname,id,String(start||'')],{maxBuffer:4000000})
 const data=JSON.parse(stdout)
 if(data.error)return send(data,502)
 if(cache.size>=500)cache.delete(cache.keys().next().value)
 cache.set(hash,{data,until:Date.now()+3600000})
 return send(data)
 }
 const params=pathname==='/profiles'?{engine:'google_scholar_profiles',mauthors:id}:pathname==='/author'?{engine:'google_scholar_author',author_id:id,num:100,start}:pathname==='/cites'?{engine:'google_scholar',cites:id,num:20,start}:null
 if(!params||!id)return send({error:'Missing search details'},400)
 const r=await fetch('https://serpapi.com/search.json?'+new URLSearchParams({...params,hl:'en',api_key:key}),{signal:AbortSignal.timeout(60000)})
 const data=await r.json()
 if(data.error||!r.ok)return send({error:String(data.error||'Scholar request failed').replaceAll(key,'[hidden]')},502)
 send(data)
 }catch{send({error:'Could not reach the data source. Check your connection and try again.'},502)}
}).listen(Number(process.env.PORT||3000),'127.0.0.1')
