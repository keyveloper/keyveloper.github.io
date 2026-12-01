import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..","dist");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".xml":"application/xml; charset=utf-8",".txt":"text/plain; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".webp":"image/webp",".ico":"image/x-icon"};
export function serve(){
  const i=process.argv.indexOf("--port"),port=Number(i>=0?process.argv[i+1]:process.env.PORT||9990);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error("Invalid port");
  const server=http.createServer(async(req,res)=>{
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);res.end();return;}
    let pathname;
    try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);}catch{res.writeHead(400);res.end();return;}
    let file=path.resolve(root,"."+pathname);
    if((file!==root&&!file.startsWith(root+path.sep))||pathname.includes("\0")){res.writeHead(403);res.end();return;}
    try{
      let stat=await fsp.stat(file);
      if(stat.isDirectory()){
        if(!pathname.endsWith("/")){res.writeHead(301,{Location:pathname+"/"});res.end();return;}
        file=path.join(file,"index.html");stat=await fsp.stat(file);
      }
      if(!stat.isFile())throw new Error("Not found");
      res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Content-Length":stat.size,"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
      if(req.method==="HEAD"){res.end();return;}
      const stream=fs.createReadStream(file);stream.on("error",()=>res.destroy());stream.pipe(res);
    }catch{
      res.writeHead(404,{"Content-Type":"text/html; charset=utf-8"});
      if(req.method==="HEAD"){res.end();return;}
      const stream=fs.createReadStream(path.join(root,"404.html"));stream.on("error",()=>res.end("Not found"));stream.pipe(res);
    }
  });
  server.on("error",error=>{console.error(error.code==="EADDRINUSE"?`Port ${port} is occupied. No alternate port was selected.`:error);process.exitCode=1;});
  server.listen(port,"127.0.0.1",()=>console.log(`Local: http://127.0.0.1:${port}/`));
  return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))serve();
