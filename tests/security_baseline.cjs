const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const headers=read('_headers');
for(const rule of ["frame-ancestors 'none'",'X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','/auth\n  Cache-Control: private, no-store'])assert(headers.includes(rule));
const sw=read('sw.js'),events={};
const origin='https://example.test';
vm.runInNewContext(sw,{URL,location:{origin},self:{registration:{scope:origin+'/'},addEventListener:(k,v)=>events[k]=v}});
for(const path of ['/auth','/auth.html','/?token_hash=test','/api/profile','/?code=test','/auth-return.js']){
 events.fetch({request:{method:'GET',headers:new Headers(),mode:'navigate',url:origin+path},respondWith(){throw Error('Unexpected cache handling '+path)}});
}
const a=read('app.js');
const ctx={};vm.runInNewContext(a.slice(a.indexOf('const gymAuthBackoff='),a.indexOf('async function gymFetch(')),ctx);
ctx.gymAuthLimit('/auth/v1/signup',{status:429,headers:new Headers({'Retry-After':'30'})});
assert.throws(()=>ctx.gymAuthGate('/auth/v1/signup'),e=>e.http===429);
assert.equal(ctx.gymAuthGate('/rest/v1/profile'),'');
assert(!/pagead2\.googlesyndication\.com|adsbygoogle\.push/.test(read('index.html')+read('monetisation.js')));
console.log('Security baseline OK');
