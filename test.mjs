import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import http from 'node:http'
const script=readFileSync(new URL('./index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
new Function(script)
const {snapshot,derive,parse,pairs,poolRows,signals,later,archive,closedHours}=new Function(script.split('function defaultPair')[0]+';return {snapshot,derive,parse,pairs,poolRows,signals,later,archive,closedHours}')()
assert.equal(new Set(snapshot.map(p=>p.id)).size,20)
for(let w=0;w<3;w++){
 const rows=poolRows(snapshot,w)
 assert.equal(rows.length,20)
 for(const a of rows){
 assert.equal(a.parts.reduce((v,n)=>v+n),a.u)
 assert.equal(a.parts[0]+a.m,a.b)
 assert.equal(a.parts[2]+a.m,a.s)
 assert.ok(Math.abs(a.u*a.freq*a.size-a.v)<1e-6)
 }
 for(let k of ['n','b','v']){
 let all=pairs(rows,k,1)
 assert.equal(all.length,190)
 assert.ok(all.every((p,i)=>i===0||p.gap>=all[i-1].gap))
 for(const {small:a,large:b} of all)assert.ok(Math.abs((b.u/a.u)*(b.freq/a.freq)*(b.size/a.size)-b.v/a.v)<1e-7)
 }
}
let p=pairs(poolRows(snapshot,2))
assert.equal(p.length,91)
assert.equal(p[0].gap,0)
assert.equal(p[0].small.name,'BEAT/SOL')
assert.equal(p[0].large.name,'PREDICT/SOL')
assert.equal(p[0].small.n,5527)
assert.equal(p[0].large.n,5527)
assert.equal(p[0].ratio.toFixed(2),'2.91')
for(const t of [[3,3,7,8,5],[2,3,1,5,10],[1,2,2,2,5],[0,0,0,0,0],[1,1,1,2,NaN]])assert.equal(derive(t),null)
const recorded=[{attributes:{address:snapshot[1].id,name:'BEAT / SOL',transactions:{h1:{buys:2921,sells:2606,buyers:434,sellers:476,unique_traders:764}},volume_usd:{h1:'160824.330200512'}}},{attributes:{address:snapshot[14].id,name:'PREDICT / SOL',transactions:{h1:{buys:4120,sells:1407,buyers:2222,sellers:23,unique_traders:2224}},volume_usd:{h1:'1555899.08426048'}}}]
const sample=poolRows(parse([...recorded,...recorded]),2)
assert.equal(sample.length,2)
assert.deepEqual(sample.map(x=>x.m),[146,21])
assert.deepEqual(sample.map(x=>x.size.toFixed(2)),['29.10','281.51'])
console.log('PASS: 60 observations, 1,710 pair comparisons, invalid sets, deduplication and recorded API fields')
const leads=signals(snapshot,later)
assert.equal(leads[0].a.id,archive.id)
assert.equal(leads[0].b.u,155)
assert.equal(leads[0].a.u,163)
assert.equal(leads[0].vol.toFixed(3),'-0.717')
assert.equal(signals(snapshot,[]).length,0)
assert.equal(signals(snapshot,later,100000).length,0)
const bars=closedHours(archive.data,archive.at)
assert.equal(bars.length,48)
assert.equal(bars.slice(-24).reduce((x,y)=>x+y,0).toFixed(2),'1076163.50')
assert.equal(closedHours([],archive.at).filter(x=>x===null).length,48)
console.log('PASS: briefing, sample exclusions, missing hours and closed volume')
const old=http.createServer
let server
http.createServer=(...args)=>server=old(...args)
process.env.HOST='127.0.0.1';process.env.PORT='0'
delete process.env.COINGECKO_PRO_API_KEY
await import('./server.mjs')
await once(server,'listening')
http.createServer=old
const base='http://127.0.0.1:'+server.address().port
try{
 assert.equal((await fetch(base)).status,200)
 for(let path of ['/.env','/server.mjs','/.git/config'])assert.equal((await fetch(base+path)).status,404)
 for(const path of ['/api/token/bad','/api/history/invalid','/api/history/'+archive.id+'/extra'])assert.equal((await fetch(base+path)).status,404)
 const localFetch=global.fetch
 let calls=0
 global.fetch=async url=>{
   calls++
   assert.ok(url.startsWith('https://api.geckoterminal.com/api/v2/networks/solana/'))
   return Response.json({data:url.includes('ohlcv')?{attributes:{ohlcv_list:[[3600,1,2,3,4,500]]}}:recorded})
 }
 try{
  const testUrl=base+'/api/token/'+archive.id
  const tokens=await Promise.all([localFetch(testUrl),localFetch(testUrl)])
  assert.equal((await tokens[0].json()).data.length,2)
  assert.equal(calls,1)
  assert.deepEqual((await (await localFetch(base+'/api/history/'+archive.id)).json()).data,[[3600,500]])
  console.log('PASS: token lookup, hourly mapping, cache and route validation with fixtures')
 }finally{global.fetch=localFetch}
 const response=await fetch(base+'/api/pools')
 if(response.status===200){let live=await response.json();assert.ok(poolRows(parse(live.data),0).length>=2);console.log('PASS: live public feed')}
 else{assert.equal(response.status,503);console.log('PASS: feed failure handled with HTTP 503. Live data unavailable.')}
}finally{server.close()}

