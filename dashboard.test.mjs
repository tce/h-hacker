import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,year} from './metrics.mjs'
test('threshold ties and complete-year momentum',()=>{
 const ps=[8,3,3,2].map(total=>({total,refs:[]}))
 ps[1].refs=[year,year-1,year-2].map(year=>({year}))
 ps[2].refs=[{year:year-4}]
 const m=analyze(ps)
 assert.deepEqual([m.h,m.target,m.need,m.minimum],[3,4,3,4])
 assert.equal(ps[1].momentum,1)
 assert.equal(ps[2].momentum,-.5)
 assert.equal(m.candidates[0],ps[1])
 assert.equal(analyze([]).h,0)
})
test('mock profile search, author selection, and citing publication',async()=>{
 const nodes={}
 const get=s=>nodes[s]??={classList:{toggle(){}},showModal(){this.open=true},close(){this.open=false}}
 global.document={querySelector:get,querySelectorAll:s=>[get(s)]}
 const responses=[{profiles:[{name:'Test',author_id:'abc'}]},
 {author:{name:'Test'},articles:[{title:'Study',citation_id:'a',cited_by:{value:1,cites_id:'123'}}]},
 {organic_results:[{title:'Follow-up',publication_info:{summary:'Journal, '+(year-1)}}]}]
 global.fetch=async()=>Response.json(responses.shift())
 await import('./app.mjs')
 get('form input').value='Test'
 await get('#search').onsubmit({preventDefault(){}})
 await get('article button').onclick()
 get('article input').valueAsNumber=1
 await get('article button').onclick()
 assert.match(get('#profile').innerHTML,/1 of 1 citations dated/)
 get('tbody tr').onclick()
 assert.match(get('article').innerHTML,/Follow-up/)
})
test('OpenAlex matching rejects conflicting years and duplicate titles',async()=>{
 const {matchWork}=await import('./metrics.mjs')
 const p={title:'A study!',year:'2020'}
 const w={title:'A Study',publication_year:2020}
 assert.equal(matchWork(p,[w]),w)
 assert.equal(matchWork(p,[w,w]),null)
 assert.equal(matchWork({...p,year:2021},[w]),null)
})
test('column sorting keeps unavailable values and reached targets last',async()=>{
 const {sortPapers}=await import('./metrics.mjs')
 const a={total:5,year:'2021',gap:1,momentum:-2,dated:3}
 const b={total:9,year:'',gap:0,momentum:0,dated:0}
 const c={total:3,year:'2024',gap:3,momentum:1,dated:2}
 for(const [key,dir,expected] of [['year',-1,[c,a,b]],['total',1,[c,a,b]],['gap',1,[a,c,b]],['gap',-1,[c,a,b]],['momentum',1,[a,c,b]]]){
 assert.deepEqual(sortPapers([a,b,c],key,dir),expected)
 }
})
