import {year,analyze,matchWork,sortPapers} from './metrics.mjs'
const $=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,title)=>/^https?:\/\//.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`:esc(title)
const titles=['Learning robust representations from sparse observations','Graph neural networks for molecular discovery','Interpretable models for clinical decision support','Uncertainty estimation in deep learning','A benchmark for multimodal retrieval','Scaling self-supervised learning across domains','Adaptive sampling for large language models','Efficient training with noisy labels','Measuring bias in text embeddings','Data augmentation for low-resource languages','Contrastive learning with missing modalities','Reliable prediction under distribution shift','Transfer learning for biomedical images','Model compression with structured pruning','Online adaptation for sensor networks','Feature selection in high-dimensional data']
const sample=titles.map((title,i)=>{
 const total=[245,178,135,98,76,60,42,32,22,10,9,8,7,5,4,2][i]
 const weights=Array.from({length:10},(_,j)=>j<i%6?0:(j+1)**[2,3,-.3,1,2,.5][i%6]*(1+.38*Math.sin(j*4+i)))
 const refs=Array.from({length:total},(_,k)=>{
 let n=(k+.5)/total*weights.reduce((a,b)=>a+b)
 return {title:'Illustrative citing paper '+(k+1),year:year-10+weights.findIndex(w=>(n-=w)<=0)}
 })
 return {title,total,refs,year:year-10+i%6}
})
let papers=sample,author={name:'Elena Park',affiliations:'Computer Science · Westbridge University'},mode=0,metrics,key='',job=0
const modal=$('dialog')
function show(html){$('article').innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>job++
function chart(values,large=false){
 const w=large?600:100,h=large?130:26,max=Math.max(1,...values)
 const x=i=>large?40+i*60:3+i*10.4,y=v=>h-v/max*(h-5)
 const pts=values.map((v,i)=>x(i)+','+y(v)).join(' ')
 return `<svg role="img" aria-label="Annual citations: ${values.join(', ')}" width="${w}" viewBox="0 0 ${w} ${h+ (large?30:4)}"><defs><linearGradient id="fill${large}" x2="0" y2="1"><stop stop-color="#488aff" stop-opacity=".28"/><stop offset="1" stop-color="#488aff" stop-opacity=".02"/></linearGradient></defs>
 ${large?[0,.33,.66,1].map(t=>`<path d="M40 ${y(t*max)}H580" stroke="#e4eaf2"/><text x="0" y="${y(t*max)+4}" fill="#64748b" font-size="12">${Math.round(t*max)}</text>`).join(''):''}
 <polygon points="${x(0)},${h} ${pts} ${x(9)},${h}" fill="url(#fill${large})"/><polyline points="${pts}" fill="none" stroke="#306cf0" stroke-width="${large?3:2}" stroke-linejoin="round"/>
 ${large?values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="white" stroke="#306cf0" stroke-width="2"><title>${year-10+i} · ${v} citations</title></circle><text x="${x(i)}" y="155" text-anchor="middle" font-size="12" fill="#64748b">${year-10+i}</text>`).join(''):''}</svg>`
}
const sum=f=>papers.reduce((s,p)=>s+f(p),0)
const delta=v=>v>0?'+'+v:String(v)
function render(){
 metrics=analyze(papers)
 const overall=Object.keys(author.history||{}).length?Array.from({length:10},(_,i)=>author.history[year-10+i]||0):null
 const {h,target,need,minimum}=metrics,total=sum(p=>p.total),dated=sum(p=>p.dated)
 $('#profile').innerHTML=`<div class="avatar">${esc(author.name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''))}</div><div><h1>${esc(author.name)}</h1><p>${esc(author.affiliations)+(author.partial?" · Incomplete profile":"")}</p></div><span class="badge">${papers===sample?'Sample profile':dated+' of '+total+' citations dated by paper'}</span>`
 $('#stats').innerHTML=[['Publications',papers.length],['Total citations',total],['H-index',h],['Momentum / year',overall?delta((overall[9]+overall[8]-overall[7]-overall[6])/2):total&&!dated?'—':delta(sum(p=>p.momentum))]].map(([label,v])=>`<section><p>${label}</p><b>${v.toLocaleString()}</b></section>`).join('')
 $('#panels').innerHTML=`<section><div class="row"><h2>Citations by year</h2><small>${year-10} – ${year-1}</small></div>${chart(overall||Array.from({length:10},(_,i)=>sum(p=>p.hist[i])),true)}</section><section><h2>Next h-index</h2><b>${h} → ${target}</b><p>${target-need} of ${target} papers have at least ${target} citations</p><progress value="${target-need}" max="${target}"></progress><p>${papers.length<target?'One more publication is needed.':'At least '+minimum+' more citation'+(minimum===1?'':'s')+' across '+need+' paper'+(need===1?'':'s')+'.'}</p><button id="goal">View candidates →</button></section>`
 $('#goal').onclick=()=>{rows(1);$('.tools').scrollIntoView({behavior:'smooth'})}
 rows(dated?0:2)
}
function rows(m,key=m===1?null:m===0?"rate":"total",dir=-1){
 mode=m
 document.querySelectorAll('#tabs button').forEach((el,i)=>{el.classList.toggle('active',i===m);el.onclick=()=>rows(i)})
 let list=m===1?metrics.candidates:papers.filter(p=>m!==0||p.rate>0).sort((a,b)=>m===0?b.rate-a.rate||b.total-a.total:b.total-a.total)
 if(key)list=sortPapers(list,key,dir)
 const columns={year:'Year',total:'Citations',momentum:'Momentum',rate:'Est. / year',gap:'To reach '+metrics.target}
 for(const [field,label] of Object.entries(columns)){
 const header=$('#sort-'+field)
 const active=key===field
 header.ariaSort=active?(dir===1?'ascending':'descending'):'none'
 header.innerHTML='<button>'+label+(active?(dir===1?' ↑':' ↓'):' ↕')+'</button>'
 header.onclick=()=>rows(m,field,active?-dir:field==='gap'?1:-1)
 }
 $('tbody').innerHTML=list.map((p,i)=>`<tr><td>${i+1}</td><td><button>${esc(p.title)}</button><small>${(p.ss?'Semantic Scholar':p.oa?'OpenAlex':'')}${p.dated<p.total?' · '+p.dated+' dated':''}</small></td><td>${esc(p.year||'—')}</td><td>${p.total}</td><td>${chart(p.hist)}</td><td><span class="${p.momentum>0?'up':p.momentum<0?'down':''}">${p.total&&!p.dated?'—':delta(p.momentum)}</span></td><td>${p.total&&!p.dated?'—':p.rate.toFixed(1)}</td><td>${p.gap?p.gap+' needed':'Reached'}</td><td>›</td></tr>`).join('')||'<tr><td colspan="9">No eligible papers with available data.</td></tr>'
 document.querySelectorAll('tbody tr').forEach((el,i)=>el.onclick=()=>{
 const p=list[i]
 show(`<h2>${link(p.link,p.title)}</h2><p>${p.ss?link(p.ss.id,"Semantic Scholar")+" · ":p.oa?link(p.oa.id,"OpenAlex")+" · ":""}${p.dated} dated · ${p.refs.length} retrieved · ${p.total} citations</p>${p.error?'<p>'+esc(p.error)+'</p>':''}<h3>Citing papers</h3>${p.id?link('https://scholar.google.com/scholar?cites='+encodeURIComponent(p.id),'View citing papers on Scholar ↗'):''}`+[...p.refs].sort((a,b)=>b.year-a.year).map(r=>`<div class="item">${esc(r.date||r.year||'Year unknown')} · ${link(r.link,r.title)}</div>`).join(''))
 })
}
$('#method').onclick=()=>show(`<h2>How it works</h2><p>Momentum compares average yearly citations in ${year-2}–${year-1} with ${year-4}–${year-3}. Positive values indicate growth.</p><p>Likely next citations ranks papers by estimated annual citations. The last four complete years receive weights of 10%, 20%, 30% and 40%, newest last.</p><p>H-index candidates rank by citations still needed divided by that annual rate. Zero rates come last. The first ${metrics.need} candidates are the fastest estimated route if enough papers exist. The minimum count uses the smallest gaps instead.</p><p>These are heuristics. Missing records and unknown years reduce coverage. Direct mode uses Scholar’s author chart when available. Individual trends use paper charts or dated citing publications. H-index uses profile paper totals.</p>`)
function settings(){
 show('<h2>Google Scholar connection</h2><p>Direct Google Scholar access is the default. Paste a public profile URL if name search requires sign-in. For optional API access, enter a <a href="https://serpapi.com/manage-api-key" target="_blank" rel="noopener">SerpApi key</a> for live searches. It stays in page memory until reload and passes through the local server. Clear the key to restore direct access.</p><input type="password" aria-label="SerpApi key" placeholder="SerpApi key"><button class="primary">Save</button>')
 $('article input').value=key
 $('article button').onclick=()=>{key=$('article input').value.trim();modal.close()}
}
$('#settings').onclick=settings
async function api(path,id,start=0){
 const r=await fetch('/'+path+'?'+new URLSearchParams({id,start}),{method:'POST',headers:{'x-client':'dashboard','x-key':key}})
 const d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}
function fail(e){if(modal.open)show('<h2>Lookup stopped</h2><p>'+esc(e.message)+'</p><a target="_blank" rel="noopener" href="https://scholar.google.com/citations?view_op=search_authors&amp;mauthors='+encodeURIComponent($('form input').value)+'">Find profile on Scholar ↗</a>')}
$('#search').onsubmit=async e=>{
 e.preventDefault()
 const q=$('form input').value.trim()
 if(!q)return
 const token=++job
 show('Searching Google Scholar…')
 try{

 if(job!==token)return
 const id=q.match(/[?&]user=([\w-]+)/)?.[1]
 if(id)return await load(id,token)
 const data=await api('profiles',q)
 if(job!==token)return
 const results=data.profiles||[]
 show('<h2>Select an author</h2>'+ (results.map(a=>`<button class="item">${esc(a.name)}<p>${esc(a.affiliations)}</p></button>`).join('')||'No profiles found. Try a profile URL.'))
 document.querySelectorAll('article button').forEach((el,i)=>el.onclick=()=>load(results[i].author_id,token).catch(fail))
 }catch(err){if(job===token)fail(err)}
}
async function load(id,token){
 let person,items=[]
 const seen=new Set()
 while(job===token){
 show('Reading publications… '+items.length)
 let d
 try{d=await api('author',id,items.length)}
 catch(e){if(!items.length)throw e;person.partial=e.message;break}
 if(job!==token)return
 person??=d.author
 const batch=d.articles||[]
 for(const a of batch){
 if(seen.has(a.citation_id)){person.partial='Scholar repeated a page.';break}
 seen.add(a.citation_id)
 const c=a.cited_by||{}
 items.push({citation:a.citation_id,title:a.title,link:a.link,year:a.year,total:Number(c.value)||0,id:c.cites_id||c.link?.match(/cites=([\d,%]+)/)?.[1]?.replaceAll('%2C',','),refs:[]})
 }
 if(person.partial||d.more===false)break
 if(batch.length<100&&!d.serpapi_pagination?.next)break
 if(!batch.length)break
 }
 if(job!==token)return
 if(!items.length||!person)throw Error('No publications found.')
 if(!key){
 papers=items;author=person;render()
 
 }
 const count=items.reduce((s,p)=>s+(p.id?Math.ceil(p.total/20):0),0)
 show(!key?`<h2>${esc(person.name)}</h2><p>${items.length} publications loaded directly from Google Scholar. ${person.partial?'Incomplete profile. '+esc(person.partial):''} If Scholar blocks requests, the dashboard sends the author name to OpenAlex and Semantic Scholar and matches titles and years locally. Coverage varies by source. Papers near the next h-index come first.</p><select aria-label="Data to load"><option value="cites">Citing papers and dates · automatic fallback</option><option value="oa">OpenAlex + Semantic Scholar</option><option value="history">Annual charts by paper</option></select><p>Maximum citation pages (plus author and bibliography lookups)</p><input type="number" min="0" value="${Math.max(10,items.filter(p=>p.total).length+1)}"><button class="primary">Analyze papers</button>`:`<h2>${esc(person.name)}</h2><p>${items.length} papers. Retrieving citations may use about ${count} additional SerpApi searches at 20 results per page. Set a hard limit below. Closing this window stops further requests.</p><input type="number" aria-label="Maximum searches" min="0" value="${count}"><button class="primary">Analyze papers</button>`)
 $('article button').onclick=async()=>{
 const limit=Math.floor($('article input').valueAsNumber)
 if(!(limit>=0&&Number.isFinite(limit)))return
 let used=0,warning=''
 const charts=!key&&$('article select').value==='history'
 let useOA=!key&&$('article select').value==='oa',works,missed=0
 const queue=items.filter(p=>p.total&&(!key||p.id))
 if(!key)queue.sort((a,b)=>Math.abs(a.total-metrics.target)-Math.abs(b.total-metrics.target))
 while(queue.length&&used<limit&&job===token){
 const p=queue.shift()
 if(!key&&!useOA&&used){await new Promise(resolve=>setTimeout(resolve,1500));if(job!==token)return}
 if(!key&&!p.id&&!charts)useOA=true
 if(useOA){
 show('Reading OpenAlex citations… '+used+' pages read · '+queue.length+' remaining in queue')
 try{
 works??=await api('catalog',person.name)
 if(job!==token)return
 const match=matchWork(p,works)
 if(!match){missed++;p.unmatched=true;p.error='No unique OpenAlex title and year match.';continue}
 used++
 const page=await api('openalex',match.id.split('/').pop(),p.page||0)
 if(!p.oa){p.refs=[];p.oa=match}
 const known=new Set(p.refs.map(r=>r.id))
 p.refs.push(...page.refs.filter(r=>!known.has(r.id)))
 p.page=(p.page||0)+1
 if(page.refs.length&&p.page*100<page.total)queue.push(p)
 }catch(e){warning=e.message;break}
 continue
 }
 show('Reading Scholar pages… Search '+(++used)+' of up to '+limit)
 try{
 if(charts){const d=await api('history',p.citation);if(Object.keys(d.history).length)p.history=d.history;continue}
 const d=await api('cites',p.id,p.start||0)
 const batch=d.organic_results||[]
 const known=new Set(p.refs.map(r=>r.id))
 const before=p.refs.length
 for(const r of batch){
 const rid=r.result_id||r.link||r.title
 if(known.has(rid))continue
 known.add(rid)
 const y=Number(r.publication_info?.summary?.match(/\b(?:18|19|20)\d{2}\b/g)?.at(-1))
 p.refs.push({id:rid,title:r.title,link:r.link,year:y<=year?y:0})
 }
 p.start=(p.start||0)+batch.length
 if(p.refs.length>before&&p.refs.length<p.total&&(d.more??(d.serpapi_pagination?.next||batch.length===20)))queue.push(p)
  }catch(e){
 if(key){warning=p.error=e.message;break}
 useOA=true
 queue.unshift(p)
 }
 }
 if(job!==token)return
 if(useOA&&missed){
 show('Checking '+missed+' unmatched publications with Semantic Scholar…')
 try{
 const result=await api('semantic',person.name)
 if(job!==token)return
 if(result.warning)warning+=' '+result.warning
 for(const p of items.filter(p=>p.unmatched)){
 const match=matchWork(p,result.works)
 if(!match){p.error='No unique title and year match in OpenAlex or Semantic Scholar.';continue}
 p.ss=match
 p.refs=match.refs
 p.error=p.refs.length?'':'Semantic Scholar returned no citing papers.'
 missed--
 }
 }catch(e){warning+=' '+e.message}
 }
 if(job!==token)return
 papers=items;author=person;render()
 if(useOA||warning)show('<h2>Coverage report</h2><p>'+esc(warning)+'</p><p>'+items.filter(p=>p.oa).length+' papers checked with OpenAlex · '+items.filter(p=>p.ss).length+' matched with Semantic Scholar · '+items.filter(p=>p.ss).reduce((n,p)=>n+p.dated,0)+' dated Semantic Scholar citations · '+missed+' unmatched · '+queue.length+' pending pages or papers.</p><p>Google Scholar supplies the citation totals and h-index. Dates and coverage from OpenAlex and Semantic Scholar can differ. Only retrieved records inform individual trends.</p>')
 else modal.close()
 }
}
render()
