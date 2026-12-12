import http from 'node:http'
import {readFileSync} from 'node:fs'
const home=readFileSync(new URL('./index.html',import.meta.url))
const key=process.env.COINGECKO_PRO_API_KEY
let cache,pending
async function getPools(){
 const urls=['https://api.geckoterminal.com/api/v2/networks/solana/trending_pools']
 if(key)urls.unshift('https://pro-api.coingecko.com/api/v3/onchain/networks/solana/trending_pools')
 for(const url of urls){
  const pro=url.includes('pro-api.')
  try{
   const res=await fetch(url,{headers:pro?{'x-cg-pro-api-key':key}:{},signal:AbortSignal.timeout(3800),redirect:'error'})
   if(!res.ok)continue
   const {data}=await res.json()
   if(data.filter(a=>a.attributes.transactions?.h24?.unique_traders>0).length<2)continue
   return cache={fallback:Boolean(key&&!pro),at:Date.now(),provider:pro?'CoinGecko API':'GeckoTerminal',data:data.map(({attributes:{address,name,transactions,volume_usd}})=>({attributes:{address,name,transactions,volume_usd}}))}
  }catch{}
 }
 throw Error('Feed unavailable')
}
http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/'||path==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(home)}
 if(path!=='/api/pools'){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','application/json')
 try{
  if(!cache||Date.now()-cache.at>60000)await(pending??=getPools().finally(()=>pending=null))
  res.end(JSON.stringify(cache))
 }catch{res.writeHead(503);res.end('{}')}
}).listen(process.env.PORT||3000,process.env.HOST||'127.0.0.1',()=>console.log('Overlap ready on port '+(process.env.PORT||3000)))

