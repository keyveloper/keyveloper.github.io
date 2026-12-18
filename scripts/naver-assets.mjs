import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const imagePattern=/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)(?:\s+["']([^"']*)["'])?\)/g;
const contentTypes=new Map([
  ["image/jpeg","jpg"],["image/png","png"],["image/gif","gif"],["image/webp","webp"],
  ["image/avif","avif"],["image/bmp","bmp"],
]);

function assertInside(parent,target){
  const relative=path.relative(path.resolve(parent),path.resolve(target));
  if(relative.startsWith("..")||path.isAbsolute(relative))throw new Error("자산 경로가 지정한 public 디렉터리를 벗어났습니다: "+target);
}

function isNaverAssetUrl(value){
  try{
    const url=new URL(value);
    return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&url.hostname.endsWith(".pstatic.net");
  }catch{return false;}
}

export function originalNaverImageUrl(value){
  const url=new URL(value);
  if(!isNaverAssetUrl(value))throw new Error("허용되지 않은 이미지 URL입니다: "+url.href);
  url.hash="";
  if(url.hostname.toLowerCase()==="mblogthumb-phinf.pstatic.net")url.searchParams.set("type","w2");
  return url.href;
}

function findImages(source){
  return [...source.matchAll(imagePattern)].filter(match=>isNaverAssetUrl(match[2])).map((match,index)=>({
    index,start:match.index,end:match.index+match[0].length,raw:match[0],
    alt:match[1],originalUrl:match[2],title:match[3]||"",
  }));
}

async function downloadImage(task,fetchImpl){
  const downloadUrl=originalNaverImageUrl(task.originalUrl);
  const response=await fetchImpl(downloadUrl,{
    redirect:"follow",
    headers:{
      "user-agent":"Mozilla/5.0 (compatible; DevWikiNaverAssetMigrator/1.0)",
      "accept":"image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      "referer":task.sourceUrl,
    },
    signal:AbortSignal.timeout(30000),
  });
  if(!response.ok)throw new Error("HTTP "+response.status+" "+downloadUrl);
  const declaredLength=Number(response.headers.get("content-length")||0);
  if(declaredLength>20*1024*1024)throw new Error("20MB를 초과한 이미지입니다: "+downloadUrl);
  const contentType=String(response.headers.get("content-type")||"").split(";")[0].toLowerCase();
  const extension=contentTypes.get(contentType);
  if(!extension)throw new Error("지원하지 않는 이미지 MIME입니다: "+(contentType||"unknown")+" "+downloadUrl);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(!bytes.length||bytes.length>20*1024*1024)throw new Error("비어 있거나 20MB를 초과한 이미지입니다: "+downloadUrl);
  const sha256=crypto.createHash("sha256").update(bytes).digest("hex");
  const filename=String(task.sequence).padStart(2,"0")+"-"+sha256.slice(0,12)+"."+extension;
  const directory=path.join(task.publicDirectory,task.sourceId);
  const absolutePath=path.join(directory,filename);
  assertInside(task.publicDirectory,absolutePath);
  await fs.mkdir(directory,{recursive:true});
  await fs.writeFile(absolutePath,bytes);
  const localPath="/images/naver/"+task.sourceId+"/"+filename;
  return {...task,downloadUrl,contentType,bytes:bytes.length,sha256,absolutePath,localPath};
}

export async function localizeNaverAssets({
  contentDirectory="content/tutorials",
  publicDirectory="public/images/naver",
  manifestPath="migration/naver/images.jsonl",
  concurrency=4,
  fetchImpl=fetch,
}={}){
  const contentRoot=path.resolve(contentDirectory),publicRoot=path.resolve(publicDirectory);
  const files=(await fs.readdir(contentRoot,{withFileTypes:true}))
    .filter(entry=>entry.isFile()&&entry.name.endsWith(".md"))
    .map(entry=>path.join(contentRoot,entry.name));
  const documents=[],tasks=[];
  for(const filePath of files){
    const source=await fs.readFile(filePath,"utf8"),parsed=matter(source);
    const sourceId=String(parsed.data.sourceId||"").trim(),sourceUrl=String(parsed.data.sourceUrl||"").trim();
    const images=findImages(source);
    const cover=parsed.data.coverImage;
    let coverIndex=-1;
    if(cover&&isNaverAssetUrl(cover)){
      // blogthumb and mblogthumb use different hosts and sizes for the same file.
      const key=new URL(cover).pathname;
      coverIndex=images.findIndex(image=>new URL(image.originalUrl).pathname===key);
      if(coverIndex===-1){
        coverIndex=images.length;
        images.push({index:coverIndex,originalUrl:cover,coverOnly:true,alt:"",title:""});
      }
    }
    if(!images.length)continue;
    if(!/^\d+$/.test(sourceId)||!/^https:\/\/(?:m\.)?blog\.naver\.com\//i.test(sourceUrl)){
      throw new Error("이미지가 있는 이전 문서에 sourceId/sourceUrl이 없습니다: "+filePath);
    }
    const document={filePath,source,images,cover,coverIndex,results:new Array(images.length)};
    documents.push(document);
    for(const image of images)tasks.push({
      ...image,document,sourceId,sourceUrl,sequence:image.index+1,publicDirectory:publicRoot,
    });
  }
  let cursor=0;
  async function worker(){
    while(cursor<tasks.length){
      const task=tasks[cursor++];
      let result;
      try{result=await downloadImage(task,fetchImpl);}
      catch(error){result={...task,error:error instanceof Error?error.message:String(error),localPath:""};}
      task.document.results[task.index]=result;
    }
  }
  const limit=Math.max(1,Math.min(4,Number(concurrency)||1));
  await Promise.all(Array.from({length:Math.min(limit,tasks.length)},()=>worker()));
  for(const document of documents){
    let rewritten=document.source;
    for(let index=document.images.length-1;index>=0;index--){
      const image=document.images[index],result=document.results[index];
      if(image.coverOnly)continue;
      const title=image.title?' "'+image.title.replace(/"/g,'\\"')+'"':"";
      const replacement=result.localPath
        ?"!["+image.alt+"]("+result.localPath+title+")"
        :image.raw;
      rewritten=rewritten.slice(0,image.start)+replacement+rewritten.slice(image.end);
    }
    const localCover=document.results[document.coverIndex]?.localPath;
    if(localCover){
      rewritten=rewritten.replace("coverImage: "+JSON.stringify(document.cover),"coverImage: "+JSON.stringify(localCover));
    }
    await fs.writeFile(document.filePath,rewritten,"utf8");
  }
  const manifestEntries=tasks.map(task=>{
    const result=task.document.results[task.index];
    return result.localPath?{
      sourceId:task.sourceId,
      sequence:task.sequence,
      originalUrl:task.originalUrl,
      downloadUrl:result.downloadUrl,
      sha256:result.sha256,
      bytes:result.bytes,
      contentType:result.contentType,
      localPath:result.localPath,
      alt:task.alt,
      caption:task.title,
      rights:"owner-review-required",
      status:"downloaded",
    }:{
      sourceId:task.sourceId,
      sequence:task.sequence,
      originalUrl:task.originalUrl,
      alt:task.alt,
      caption:task.title,
      rights:"manual-review",
      status:"manual-review",
      error:result.error,
    };
  });
  const absoluteManifest=path.resolve(manifestPath);
  await fs.mkdir(path.dirname(absoluteManifest),{recursive:true});
  await fs.writeFile(absoluteManifest,manifestEntries.map(entry=>JSON.stringify(entry)).join("\n")+(manifestEntries.length?"\n":""),"utf8");
  return {
    documents:documents.length,
    images:tasks.length,
    downloaded:manifestEntries.filter(item=>item.status==="downloaded").length,
    failures:manifestEntries.filter(item=>item.status!=="downloaded").length,
    bytes:manifestEntries.reduce((sum,item)=>sum+(item.bytes||0),0),
    manifestPath:absoluteManifest,
  };
}
