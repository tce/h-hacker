import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
const cache=new Map()
async function query(resource,params){
 const url='https://api.openalex.org/'+resource+'?'+new URLSearchParams(params)
 const hit=cache.get(url)
 if(hit?.expires>Date.now())return hit.data
 const {stdout}=await run('curl',['-sS','--max-time','30','-w','%{http_code}',url],{maxBuffer:8000000})
 const code=stdout.slice(-3)
 if(code!=='200')throw Error('OpenAlex returned HTTP '+code+'. Try again later.')
 const data=JSON.parse(stdout.slice(0,-3))
 if(cache.size>=500)cache.delete(cache.keys().next().value)
 cache.set(url,{data,expires:Date.now()+3600000})
 return data
}
const norm=s=>(s||'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'')
export async function catalog(name){
 const authors=await query('authors',{search:name,select:'id,display_name',per_page:20})
 const matches=authors.results.filter(a=>norm(a.display_name)===norm(name))
 if(matches.length!==1)throw Error('OpenAlex could not uniquely identify this author by name.')
 const id=matches[0].id.split('/').pop()
 const works=[]
 let cursor='*'
 while(cursor){
 const data=await query('works',{filter:'author.id:'+id,select:'id,title,publication_year,cited_by_count',per_page:100,cursor})
 works.push(...data.results)
 if(works.length>=data.meta.count||!data.results.length)break
 cursor=data.meta.next_cursor
 }
 return works
}
export async function citations(id,start){
 if(!/^W\d+$/.test(id)||!Number.isInteger(start)||start<0)throw Error('Invalid OpenAlex page')
 const data=await query('works',{filter:'cites:'+id,select:'id,title,publication_date,publication_year,doi',sort:'publication_date:desc',per_page:100,page:start+1})
 return {total:data.meta.count,refs:data.results.map(r=>({id:r.id,title:r.title||'Untitled',year:r.publication_year,date:r.publication_date,link:r.doi||r.id}))}
}
