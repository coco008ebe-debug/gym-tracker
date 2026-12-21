// Loopback-only test server. No dependencies and no access outside the checkout.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp4':'video/mp4','.bin':'application/octet-stream'};
const server=http.createServer((request,response)=>{
 let name;
 try{name=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname)}catch{response.writeHead(400);response.end();return}
 let file=path.resolve(root,'.'+name);
 const relative=path.relative(root,file);
 if(relative.startsWith('..')||path.isAbsolute(relative)){response.writeHead(403);response.end();return}
 try{
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 }catch{
  if(!path.extname(file)&&fs.existsSync(file+'.html'))file+='.html';
 }
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile()){response.writeHead(404);response.end('Not found');return}
  response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  if(request.method==='HEAD'){response.end();return}
  const stream=fs.createReadStream(file);stream.on('error',()=>response.destroy());response.on('close',()=>stream.destroy());stream.pipe(response);
 });
});
server.listen(0,'127.0.0.1',()=>process.stdout.write(JSON.stringify({port:server.address().port})+'\n'));
