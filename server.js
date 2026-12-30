const http=require('http'),fs=require('fs'),path=require('path');
const types={'.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf'};
http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
  const f=path.join(__dirname,path.normalize(p));
  if(!f.startsWith(__dirname)){res.writeHead(403);return res.end();}
  fs.readFile(f,(e,d)=>{ if(e){res.writeHead(404);return res.end('404');}
    res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}); res.end(d); });
}).listen(+process.env.PORT||5179,'127.0.0.1',()=>console.log('http://localhost:5179'));
