const HOSTS = new Set(['immaculategardensart.com','www.immaculategardensart.com']);
const SERVICES = new Map([['performance','Garden Consultation'],['workshop','Garden Design'],['cultural','Signature Garden Commission'],['other','Garden Stewardship'],['general','Not sure yet']]);
const MAX_BYTES = 32768;
const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (value,status=200,extra={}) => new Response(JSON.stringify(value),{status,headers:{...headers,...extra}});
const fail = (code,status=400,extra={}) => json({ok:false,code},status,extra);
const ready = env => env.INQUIRY_ENABLED === 'true' && !!env.TURNSTILE_SITE_KEY && !!env.TURNSTILE_SECRET_KEY && !!env.RESEND_API_KEY && !!env.INQUIRY_LIMITER;
const clean = (value,max) => typeof value==='string' && value.length<=max ? value.trim() : null;
const emailOK = value => typeof value==='string' && value.length<=254 && /^[^\s@<>,;:\r\n]+@[^\s@<>,;:\r\n]+\.[^\s@<>,;:\r\n]+$/.test(value);
async function readJson(request){
 const length=request.headers.get('Content-Length');
 if(length!==null && (!/^\d+$/.test(length)||Number(length)>MAX_BYTES)) throw new Error('too_large');
 if(!request.body) throw new Error('invalid');
 const reader=request.body.getReader();
 const decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,text='';
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>MAX_BYTES){await reader.cancel();throw new Error('too_large');}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 }finally{reader.releaseLock();}
}
async function upstream(url,options,timeout){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeout);
 try{
  const response=await fetch(url,{...options,signal:controller.signal,redirect:'error'});
  const body=await response.json().catch(()=>null);
  return {response,body};
 }finally{clearTimeout(timer);}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
  if(!HOSTS.has(url.hostname)||url.protocol!=='https:')return fail('not_found',404);
  if(url.pathname==='/api/inquiry-config'){
   if(request.method!=='GET')return fail('method',405,{Allow:'GET'});
   return json(ready(env)?{enabled:true,siteKey:env.TURNSTILE_SITE_KEY}:{enabled:false});
  }
  if(url.pathname!=='/api/inquiry')return fail('not_found',404);
  if(request.method!=='POST')return fail('method',405,{Allow:'POST'});
  if(request.headers.get('Origin')!==url.origin)return fail('origin',403);
  if(request.headers.get('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site')!=='same-origin')return fail('origin',403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return fail('content_type',415);
  if(!ready(env))return fail('unavailable',503);
  const ip=request.headers.get('CF-Connecting-IP');
  if(!ip)return fail('unavailable',503);
  const trace=crypto.randomUUID();
  try{
   const limit=await env.INQUIRY_LIMITER.limit({key:'inquiry:'+ip});
   if(!limit.success)return fail('rate_limit',429,{'Retry-After':'60'});
   let data;
   try{data=await readJson(request);}catch(error){return fail('invalid',error.message==='too_large'?413:400);}
   if(!data||typeof data!=='object'||Array.isArray(data))return fail('invalid');
   const name=clean(data.name,120),email=clean(data.email,254),location=clean(data.location,200),message=clean(data.message,5000),token=clean(data.token,2048);
   if(!name||!emailOK(email)||location===null||!message||!SERVICES.has(data.service)||!token||data.honey!==''||typeof data.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.id))return fail('invalid');
   const verification=await upstream('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:token,remoteip:ip})
   },10000);
   if(!verification.response.ok||!verification.body){
    console.warn('inquiry_verify_unavailable',{trace,status:verification.response.status});
    return fail('unavailable',503);
   }
   if(verification.body.success!==true||verification.body.hostname!==url.hostname||verification.body.action!=='inquiry')return fail('verification',400);
   const content=['Name: '+name,'Email: '+email,'Service: '+SERVICES.get(data.service),'Location: '+(location||'Not provided'),'','Message:',message].join('\n');
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([name,email,data.service,location,message])));
   const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
   const sent=await upstream('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'inquiry/'+data.id+'/'+hash},
    body:JSON.stringify({from:'Immaculate Gardens <inquiries@notify.immaculategardensart.com>',to:['immaculategardensllc@gmail.com'],reply_to:email,subject:'New garden inquiry — Immaculate Gardens',text:content})
   },15000);
   if(!sent.response.ok||typeof sent.body?.id!=='string'||!sent.body.id){
    console.warn('inquiry_email_not_confirmed',{trace,status:sent.response.status});
    return fail('unavailable',503);
   }
   console.info('inquiry_email_accepted',{trace,emailId:sent.body.id});
   return json({ok:true});
  }catch(error){
   console.warn('inquiry_processing_failed',{trace,type:error?.name==='AbortError'?'timeout':'upstream_or_runtime'});
   return fail('unavailable',503);
  }
 }
};
