import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
const cache=new Map()
async function request(path,params){
 const url='https://api.semanticscholar.org/graph/v1/'+path+'?'+new URLSearchParams(params)
 const hit=cache.get(url)
 if(hit?.expires>Date.now())return hit.data
 const {stdout}=await run('curl',['-sS','--max-time','45','-w','%{http_code}',url],{maxBuffer:32000000})
 const status=stdout.slice(-3)
 if(status!=='200')throw Error('Semantic Scholar returned HTTP '+status+'. Try again later.')
 const data=JSON.parse(stdout.slice(0,-3))
 if(cache.size>=20)cache.delete(cache.keys().next().value)
 cache.set(url,{data,expires:Date.now()+3600000})
 return data
}
export async function semantic(name){
 const result=await request('author/search',{query:name,fields:'name,paperCount,affiliations',limit:10})
 const parts=s=>s.toLowerCase().match(/[\p{L}]+/gu)||[]
 const target=parts(name)
 const candidates=result.data.filter(a=>{
 const tokens=parts(a.name)
 return tokens.at(-1)===target.at(-1)&&tokens[0]?.[0]===target[0]?.[0]&&/^\d+$/.test(a.authorId)
 })
 const papers=new Map()
 let warning=''
 for(const a of candidates){
 try{
 let offset=0
 do{
 const params={fields:'title,year,authors,citationCount,citations.title,citations.year,citations.publicationDate',limit:100}
 if(offset)params.offset=offset
 const page=await request('author/'+a.authorId+'/papers',params)
 for(const p of page.data){
 if(!p.paperId||!p.title||!p.year)continue
 const refs=new Map()
 for(const c of p.citations||[]){
 if(!c.paperId||!c.title)continue
 refs.set(c.paperId,{id:c.paperId,title:c.title,year:c.year||Number(c.publicationDate?.slice(0,4))||0,date:c.publicationDate,link:'https://www.semanticscholar.org/paper/'+c.paperId})
 }
 papers.set(p.paperId,{id:'https://www.semanticscholar.org/paper/'+p.paperId,title:p.title,publication_year:p.year,refs:[...refs.values()]})
 }
 offset=page.next
 }while(offset)
 }catch(e){warning=e.message;break}
 }
 return {works:[...papers.values()],warning}
}
