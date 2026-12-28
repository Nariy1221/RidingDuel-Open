import {createHash} from 'node:crypto'

// Local dev only. Keep a bounded number of public layouts until service exit.
const lists=new Map()
export async function reviewApi(req,res,path,port){
 const send=(status,data)=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(data))
 }
 const {host,origin}=req.headers
 if(!['127.0.0.1','localhost'].some(h=>host===h+':'+port)||req.headers['x-local-lab']!=='review'||origin&&origin!=='http://'+host)return send(403,{error:'仅限本机调试台'})
 if(req.method==='GET'){
  const key=path.slice('/dev/reviews/'.length)
  return lists.has(key)?send(200,lists.get(key)):send(404,{error:'清单已失效，请重新生成验收链接'})
 }
 if(req.method!=='POST'||path!=='/dev/reviews'||origin!=='http://'+host)return send(405,{})
 try{
  const limit=131072
  if(!/^\d+$/.test(req.headers['content-length'])||+req.headers['content-length']>limit)return send(413,{})
  const parts=[]
  for await(const part of req)parts.push(part)
  const body=Buffer.concat(parts)
  if(body.length>limit)return send(413,{})
  const data=JSON.parse(body)
  if(data?.version!==1||!Array.isArray(data.items)||!data.items.length||data.items.length>32)return send(400,{})
  const key=createHash('sha256').update(body).digest('hex').slice(0,20)
  if(lists.size>=64&&!lists.has(key))return send(409,{error:'本次服务的清单已满'})
  lists.set(key,data)
  return send(200,{key})
 }catch{return send(400,{error:'清单无效'})}
}
