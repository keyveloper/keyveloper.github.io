import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),dist=path.join(root,"dist");
const manifest=JSON.parse(await fs.readFile(path.join(dist,"build-manifest.json"),"utf8"));
const cache=new Map(),resolvedTargets=new Map(),failures=[];
async function html(file){
  if(!cache.has(file))cache.set(file,await fs.readFile(file,"utf8"));
  return cache.get(file);
}
let references=0;
for(const relative of manifest.pages){
  const file=path.join(dist,relative),source=await html(file);
  if((source.match(/<h1\b/g)||[]).length!==1)failures.push(relative+": expected one h1");
  for(const match of source.matchAll(/\b(?:href|src)="([^"]+)"/g)){
    const href=match[1].replaceAll("&amp;","&");
    if(href.startsWith("//")||(!href.startsWith("/")&&!href.startsWith("#")))continue;
    references++;
    const parsed=new URL(href,"https://keyveloper.github.io/"+relative);
    let target=path.join(dist,decodeURIComponent(parsed.pathname));
    try{
      if(!resolvedTargets.has(target)) resolvedTargets.set(target,(async()=>{
        const stat=await fs.stat(target),file=stat.isDirectory()?path.join(target,"index.html"):target;
        await fs.access(file);return file;
      })());
      target=await resolvedTargets.get(target);
      if(parsed.hash && path.extname(target)===".html"){
        const anchor=decodeURIComponent(parsed.hash.slice(1)),document=await html(target);
        if(!document.includes('id="'+anchor+'"'))failures.push(relative+": missing anchor "+href);
      }
    }catch{failures.push(relative+": missing "+href);}
  }
}
const search=JSON.parse(await fs.readFile(path.join(dist,"search-index.json"),"utf8"));
if(search.length!==manifest.documents)failures.push("Search index count does not match document count");
for(const source of manifest.sources){
  const raw=await fs.readFile(path.join(root,"content","posts",source.file));
  if(createHash("sha256").update(raw).digest("hex")!==source.sha256)failures.push(source.file+": stale output");
  const document=await html(path.join(dist,source.href,"index.html"));
  const slug=path.basename(source.file,".md");
  if((document.match(/data-component="article"/g)||[]).length!==1 || !document.includes('data-document-slug="'+slug+'"'))failures.push(source.file+": shared article view not connected");
}
if(failures.length){console.error(JSON.stringify(failures.slice(0,30),null,2));throw new Error(`${failures.length} validation failures`);}
console.log(`Checked ${manifest.pages.length} pages, ${references} local references and ${search.length} searchable documents.`);
