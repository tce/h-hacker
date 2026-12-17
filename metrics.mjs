export const year=new Date().getFullYear()
export function analyze(papers){
 const ranked=[...papers].sort((a,b)=>b.total-a.total)
 const h=ranked.filter((p,i)=>p.total>i).length,target=h+1
 for(const p of papers){
 p.hist=Array.from({length:10},(_,i)=>p.history?.[year-10+i]??p.refs.filter(r=>r.year===year-10+i).length)
 const [a,b,c,d]=p.hist.slice(-4)
 p.momentum=(c+d-a-b)/2
 p.rate=(a+2*b+3*c+4*d)/10
 p.gap=Math.max(0,target-p.total)
 p.wait=p.rate?p.gap/p.rate:Infinity
 p.dated=p.history?Object.values(p.history).reduce((s,n)=>s+n,0):p.refs.filter(r=>r.year).length
 }
 const need=target-papers.filter(p=>!p.gap).length
 const candidates=papers.filter(p=>p.gap).sort((a,b)=>a.wait-b.wait||a.gap-b.gap)
 return {h,target,need,candidates,minimum:ranked.slice(0,target).reduce((s,p)=>s+p.gap,0)}
}

export function matchWork(p,works){
 const normalize=s=>(s||'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'')
 const matches=works.filter(w=>normalize(w.title)===normalize(p.title)&&Number(p.year)===w.publication_year)
 return matches.length===1?matches[0]:null
}

export function sortPapers(list,key,direction){
 const value=p=>{
 if(key==='year')return Number(p.year)||null
 if(key==='gap'&&!p.gap)return null
 if((key==='momentum'||key==='rate')&&p.total&&!p.dated)return null
 return p[key]
 }
 return [...list].sort((a,b)=>{
 const x=value(a),y=value(b)
 if(x==null||y==null)return Number(x==null)-Number(y==null)
 return direction*(x-y)
 })
}
