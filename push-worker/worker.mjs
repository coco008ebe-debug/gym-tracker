import {buildPushPayload} from '@block65/webcrypto-web-push';
const allowed=new Set(['t0','t1','n0','n1','n2','n3']);
const response=(env,data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':env.APP_ORIGIN,'Vary':'Origin'}});
const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
function validSub(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys)return false;
 let u;try{u=new URL(s.endpoint)}catch{return false}
 // Exact provider domains / provider-controlled suffixes; no redirects, IPs, ports or userinfo.
 const h=u.hostname,provider=h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com');
 return u.protocol==='https:'&&provider&&!u.port&&!u.username&&!u.password&&!u.hash&&/^[A-Za-z0-9_-]{87}$/.test(s.keys.p256dh)&&/^[A-Za-z0-9_-]{22}$/.test(s.keys.auth);
}
async function hash(x){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),n=>n.toString(16).padStart(2,'0')).join('')}
async function owner(req,env){const token=req.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(token))return null;
 const r=await fetch(env.AUTH_URL+'/auth/v1/user',{headers:{Authorization:token,apikey:env.AUTH_PUBLIC_KEY},redirect:'error'});if(!r.ok)return null;let u=await r.json();return typeof u.id==='string'&&/^[a-f0-9-]{36}$/i.test(u.id)?u.id:null}
function jobs(v,now){if(!Array.isArray(v)||v.length>24)throw Error('invalid jobs');let result=[],seen=new Set();for(let x of v){if(!x||!allowed.has(x.id)||!Number.isSafeInteger(x.at)||x.at<now+30000||x.at>now+86400000)throw Error('invalid job');let k=x.id+':'+x.at;if(!seen.has(k)){seen.add(k);result.push(x)}}return result}
async function replaceJobs(env,id,entries,privacy,sound){let now=Date.now(),db=env.DB;
 const q=[db.prepare('UPDATE devices SET privacy=?,sound=?,updated=? WHERE id=?').bind(privacy!==false?1:0,sound!==false?1:0,now,id),db.prepare("DELETE FROM jobs WHERE device=? AND state=0 AND kind!='test'").bind(id)];
 for(let j of entries)q.push(db.prepare('INSERT OR IGNORE INTO jobs(id,device,kind,due) VALUES(?,?,?,?)').bind(id+':'+j.id+':'+j.at,id,j.id,j.at));
 await db.batch(q)}
async function serve(req,env){
 const u=new URL(req.url),origin=req.headers.get('Origin');
 if(origin!==env.APP_ORIGIN)return response(env,{error:'origin'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':env.APP_ORIGIN,'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type','Vary':'Origin','Access-Control-Max-Age':'600'}});
 if(req.method==='GET'&&u.pathname==='/vapid')return env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY?response(env,{publicKey:env.VAPID_PUBLIC_KEY}):response(env,{error:'not configured'},503);
 if(req.method!=='POST'||!['/subscribe','/schedule','/unsubscribe','/test'].includes(u.pathname))return response(env,{error:'not found'},404);
 if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY)return response(env,{error:'not configured'},503);
 const who=await owner(req,env);if(!who)return response(env,{error:'unauthorized'},401);
 let raw=await req.text();if(raw.length>16000)return response(env,{error:'too large'},413);let b=JSON.parse(raw),now=Date.now(),db=env.DB;
 if(u.pathname==='/subscribe'){
  if(!validSub(b.subscription))return response(env,{error:'invalid subscription'},400);let schedule=jobs(b.jobs,now),id=await hash(b.subscription.endpoint);
  let existing=await db.prepare('SELECT owner FROM devices WHERE id=?').bind(id).first();if(existing&&existing.owner!==who)return response(env,{error:'device already linked'},409);
  if(!existing){let r=await db.prepare('INSERT OR IGNORE INTO devices(id,owner,subscription,updated) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM devices WHERE owner=?)<5').bind(id,who,JSON.stringify(b.subscription),now,who).run();if(!r.meta.changes)return response(env,{error:'device limit'},429)}
  else await db.prepare('UPDATE devices SET subscription=? WHERE id=? AND owner=?').bind(JSON.stringify(b.subscription),id,who).run();
  await replaceJobs(env,id,schedule,b.privacy,b.sound);return response(env,{id})
 }
 if(!validId(b.id))return response(env,{error:'invalid device'},400);
 let dev=await db.prepare('SELECT id FROM devices WHERE id=? AND owner=?').bind(b.id,who).first();if(!dev)return response(env,{error:'not found'},404);
 if(u.pathname==='/unsubscribe'){await db.batch([db.prepare('DELETE FROM jobs WHERE device=?').bind(b.id),db.prepare('DELETE FROM devices WHERE id=? AND owner=?').bind(b.id,who)]);return response(env,{ok:true})}
 if(u.pathname==='/schedule'){await replaceJobs(env,b.id,jobs(b.jobs,now),b.privacy,b.sound);return response(env,{ok:true})}
 let r=await db.prepare('UPDATE devices SET tested=? WHERE id=? AND tested<?').bind(now,b.id,now-120000).run();if(!r.meta.changes)return response(env,{error:'rate limited'},429);
 await db.prepare('INSERT INTO jobs(id,device,kind,due) VALUES(?,?,?,?)').bind(b.id+':test:'+now,b.id,'test',now+30000).run();return response(env,{queued:true})
}
async function drain(env){
 const db=env.DB,now=Date.now();
 // Bounded batch, no catch-up of stale reminders. Once claimed, never resend blindly.
 const due=await db.prepare('SELECT j.id,j.kind,j.device,d.subscription,d.privacy,d.sound FROM jobs j JOIN devices d ON d.id=j.device WHERE j.state=0 AND j.due<=? AND j.due>=? ORDER BY j.due LIMIT 8').bind(now,now-900000).all();
 for(let j of due.results||[]){
  let claim=await db.prepare('UPDATE jobs SET state=1 WHERE id=? AND state=0').bind(j.id).run();if(!claim.meta.changes)continue;
  try{let sub=JSON.parse(j.subscription);if(!validSub(sub))continue;
   const payload=await buildPushPayload({data:JSON.stringify({id:j.kind,job:j.id.slice(-80),privacy:!!j.privacy,sound:!!j.sound}),options:{ttl:600} },sub,{subject:env.VAPID_SUBJECT,publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY});
   const r=await fetch(sub.endpoint,{...payload,redirect:'error'});if(r.status===404||r.status===410)await db.batch([db.prepare('DELETE FROM jobs WHERE device=?').bind(j.device),db.prepare('DELETE FROM devices WHERE id=?').bind(j.device)]);else await db.prepare('UPDATE jobs SET state=? WHERE id=?').bind(r.ok?2:3,j.id).run();
  }catch{await db.prepare('UPDATE jobs SET state=3 WHERE id=?').bind(j.id).run()}
 }
 await db.prepare('DELETE FROM jobs WHERE due<?').bind(now-86400000).run()
}
export default {async fetch(req,env){try{return await serve(req,env)}catch{return response(env,{error:'request failed'},400)}},async scheduled(event,env,ctx){ctx.waitUntil(drain(env))}};
