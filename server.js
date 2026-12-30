// Servidor para jugar en local. Solo escucha en este ordenador y solo sirve los archivos del juego.
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=+process.env.PORT||5179, PUBLIC=/^\/(index\.html|style\.css|(src|lib)\/[\w./-]+)$/;
const types={'.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.jpg':'image/jpeg','.png':'image/png','.glb':'model/gltf-binary','.mp3':'audio/mpeg'};
http.createServer((req,res)=>{
  const no=c=>{res.writeHead(c);res.end(String(c));};
  if(![`localhost:${PORT}`,`127.0.0.1:${PORT}`].includes(req.headers.host))return no(403); // otra web no puede hacerse pasar por esta
  if(req.method!=='GET'&&req.method!=='HEAD')return no(405);
  let p; try{p=decodeURIComponent(req.url.split('?')[0]);}catch{return no(400);}
  if(p==='/')p='/index.html';
  if(!PUBLIC.test(p)||p.includes('..'))return no(404);
  fs.readFile(path.join(__dirname,p),(e,d)=>{ if(e)return no(404);
    res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(req.method==='HEAD'?undefined:d); });
}).listen(PORT,'127.0.0.1',()=>console.log(`http://localhost:${PORT}`));
