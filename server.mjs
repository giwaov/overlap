import http from 'node:http'
import {readFileSync} from 'node:fs'
const home=readFileSync(new URL('./index.html',import.meta.url))
const key=process.env.COINGECKO_PRO_API_KEY
const cache=new Map(),pending=new Map()
const sources=[['GeckoTerminal','https://api.geckoterminal.com/api/v2/networks/solana/',{}]]
if(key)sources.unshift(['CoinGecko API','https://pro-api.coingecko.com/api/v3/onchain/networks/solana/',{'x-cg-pro-api-key':key}])
let minute=0,requests=0
async function read(route,id){
 const path=route==='pools'?'trending_pools':route==='token'?'tokens/'+id+'/pools':'pools/'+id+'/ohlcv/hour?aggregate=1&limit=168&currency=usd'
 for(const [provider,root,headers] of sources){
  try{
   const res=await fetch(root+path,{headers:{'Accept':'application/json','User-Agent':'Overlap/1.1 (+https://github.com/giwaov/overlap)',...headers},signal:AbortSignal.timeout(4100),redirect:'error'})
   if(!res.ok){console.warn(provider,route,res.status);continue}
   const body=await res.json()
   let data
   if(route==='history'){
    data=body.data.attributes.ohlcv_list.map(c=>[c[0],c[5]]).filter(([t,v])=>Number.isSafeInteger(t)&&Number.isFinite(v)&&v>=0)
    if(!data.length)continue
   }else{
    data=body.data.map(({attributes:{address,name,transactions,volume_usd}})=>({attributes:{address,name,transactions,volume_usd}}))
    if(data.filter(a=>a.attributes.transactions?.h1?.unique_traders>0).length<(route==='pools'?2:1))continue
   }
   return {at:Date.now(),provider,fallback:Boolean(key&&provider==='GeckoTerminal'),data}
  }catch(e){console.warn(provider,route,e.name)}
 }
 throw Error('Feed unavailable')
}
http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 if(path==='/'||path==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(home)}
 const m=path.match(/^\/api\/(?:(pools)|(token|history)\/([1-9A-HJ-NP-Za-km-z]{32,44}))$/)
 if(!m){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','application/json')
 try{
  const hit=cache.get(path)
  if(hit&&Date.now()-hit.at<60000)return res.end(JSON.stringify(hit))
  if(!pending.has(path)){
   const now=Math.floor(Date.now()/60000)
   if(now!==minute){minute=now;requests=0}
   if(m[2]&&(++requests>24||pending.size>=5)){res.writeHead(429);return res.end('{}')}
   pending.set(path,read(m[1]||m[2],m[3]).then(result=>{
    cache.set(path,result)
    if(cache.size>100)cache.delete(cache.keys().next().value)
    return result
   }).finally(()=>pending.delete(path)))
  }
  res.end(JSON.stringify(await pending.get(path)))
 }catch{res.writeHead(503);res.end('{}')}
}).listen(process.env.PORT||3000,process.env.HOST||'127.0.0.1',()=>console.log('Overlap ready on port '+(process.env.PORT||3000)))
