// Deploy separately as a Cloudflare Worker. Never commit secrets.
const SITE="https://machokoto1.github.io";
const enc=new TextEncoder();
const b64=x=>btoa(String.fromCharCode(...new Uint8Array(x))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const json=(v,s=200)=>Response.json(v,{status:s});
let oauth;
async function accessToken(raw){
 if(oauth&&oauth.exp>Date.now()+60000)return oauth.token;
 const a=JSON.parse(raw),now=Math.floor(Date.now()/1000);
 const header=b64(enc.encode(JSON.stringify({alg:"RS256",typ:"JWT"})));
 const payload=b64(enc.encode(JSON.stringify({iss:a.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600})));
 const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(a.private_key.replace(/-----[^-]+-----|\s/g,"")),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const jwt=header+"."+payload+"."+b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,enc.encode(header+"."+payload)));
 const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:jwt})});
 if(!res.ok)throw Error("OAuth failed");
 const data=await res.json();oauth={token:data.access_token,exp:Date.now()+data.expires_in*1000};return oauth.token;
}
async function send(fid,type,env){
 const titles={visit:"New website visitor",message:"New Machokoto AI message",product:"New product enquiry"};
 const token=await accessToken(env.FIREBASE_SERVICE_ACCOUNT);
 const res=await fetch("https://fcm.googleapis.com/v1/projects/machokoto-era/messages:send",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({message:{fid,data:{title:"THE MACHOKOTO ERA",body:titles[type]}}})});
 if(!res.ok){const err=await res.json().catch(()=>({}));if(res.status===404)return false;throw Error("FCM delivery failed");}
 return true;
}
export class AlertState{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(req){
  const {action,data}=await req.json(),s=this.state.storage;
  if(action==="register"){await s.put("fid",data.fid);return json({ok:true});}
  if(action==="settings"){
   if(data.settings){await s.put("settings",data.settings);}
   return json({settings:await s.get("settings")||{visit:true,message:true,product:true}});
  }
  if(action!=="event")return json({error:"Invalid action"},400);
  const settings=await s.get("settings")||{visit:true,message:true,product:true};
  const fid=await s.get("fid");
  if(!fid||!settings[data.type])return json({ok:true});
  const now=Date.now();
  let state=await s.get("limits")||{start:now,count:0,seen:{}};
  if(now-state.start>60000){state.start=now;state.count=0;for(const [key,time] of Object.entries(state.seen)){if(now-time>86400000)delete state.seen[key];}}
  if(state.count>=60)return json({ok:true});
  const k=data.hash+":"+data.type;
  const gap=data.type==="visit"?86400000:60000;
  if(now-(state.seen[k]||0)<gap)return json({ok:true});
  state.seen[k]=now;state.count++;
  // Bound storage; the browser also deduplicates visits per session.
  if(Object.keys(state.seen).length>1000)state.seen={[k]:now};
  await s.put("limits",state);
  try{const ok=await send(fid,data.type,this.env);if(!ok)await s.delete("fid");return json({ok});}
  catch{return json({error:"Delivery unavailable"},503);}
 }
}
async function hash(value){return b64(await crypto.subtle.digest("SHA-256",enc.encode(value)));}
async function same(a,b){const x=await hash(a),y=await hash(b);return crypto.subtle.timingSafeEqual(enc.encode(x),enc.encode(y));}
export default{
 async fetch(req,env){
  const headers={"Access-Control-Allow-Origin":SITE,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store"};
  if(req.headers.get("Origin")!==SITE)return json({error:"Origin denied"},403);
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="POST")return json({error:"Method denied"},405);
  const path=new URL(req.url).pathname;
  if(!["/event","/owner/register","/owner/settings"].includes(path))return json({error:"Not found"},404);
  if(Number(req.headers.get("Content-Length")||0)>2048)return json({error:"Too large"},413);
  let body;try{const raw=await req.text();if(raw.length>2048)throw Error();body=JSON.parse(raw);}catch{return json({error:"Invalid body"},400);}
  const owner=path.startsWith("/owner/");
  if(owner){
   const auth=req.headers.get("Authorization")||"";
   if(!env.OWNER_KEY||!await same(auth,"Bearer "+env.OWNER_KEY))return json({error:"Unauthorized"},401);
  }
  let action,data;
  if(path==="/event"){
   if(!["visit","message","product"].includes(body.type)||typeof body.session!=="string"||!/^[a-f0-9-]{36}$/i.test(body.session))return json({error:"Invalid event"},400);
   const ip=req.headers.get("CF-Connecting-IP")||"";
   action="event";data={type:body.type,hash:await hash(ip+":"+body.session)};
  }else if(path==="/owner/register"){
   if(typeof body.fid!=="string"||!/^[\w-]{10,200}$/.test(body.fid))return json({error:"Invalid installation ID"},400);
   action="register";data={fid:body.fid};
  }else{
   action="settings";data={};
   if(body.settings){data.settings={};for(const k of ["visit","message","product"])data.settings[k]=body.settings[k]===true;}
  }
  const stub=env.ALERTS.get(env.ALERTS.idFromName("owner"));
  const result=await stub.fetch("https://internal/",{method:"POST",body:JSON.stringify({action,data})});
  const out=new Response(result.body,result);Object.entries(headers).forEach(([k,v])=>out.headers.set(k,v));return out;
 }
};