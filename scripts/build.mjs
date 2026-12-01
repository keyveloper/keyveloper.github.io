import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import matter from "gray-matter";
import {createMarkdownRenderer} from "../src/markdown.mjs";
import {topics,site,postHref,topicHref,escapeHtml as e} from "../src/site.mjs";
import {home,topicPage,articlePage,searchPage,page} from "../src/templates.mjs";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const output = path.join(root, "dist");
const hash = (value) => createHash("sha256").update(value).digest("hex");

async function copyChanged(from,to) {
  await fs.mkdir(to,{recursive:true});
  for (const entry of await fs.readdir(from,{withFileTypes:true})) {
    const source=path.join(from,entry.name), target=path.join(to,entry.name);
    if (entry.isDirectory()) await copyChanged(source,target);
    else if (entry.isFile()) {
      const sourceStat=await fs.stat(source), targetStat=await fs.stat(target).catch(()=>null);
      if (!targetStat || targetStat.size!==sourceStat.size || targetStat.mtimeMs<sourceStat.mtimeMs) await fs.copyFile(source,target);
    }
  }
}

export async function build() {
  const contentDir=path.join(root,"content","posts");
  const filenames=(await fs.readdir(contentDir)).filter(name=>name.endsWith(".md")).sort();
  const posts=[];
  for (const filename of filenames) {
    const source=await fs.readFile(path.join(contentDir,filename),"utf8");
    const {data,content}=matter(source);
    if (data.draft) continue;
    for (const key of ["slug","title","topic","publishedAt"]) if (!data[key]) throw new Error(`Missing ${key}: ${filename}`);
    if (data.slug!==path.basename(filename,".md")) throw new Error(`Slug mismatch: ${filename}`);
    if (!topics.some(t=>t.id===data.topic)) throw new Error(`Unknown topic: ${filename}`);
    if (!/^\d{4}-\d{2}-\d{2}T/.test(String(data.publishedAt))) throw new Error(`Invalid date: ${filename}`);
    posts.push({...data,publishedAt:String(data.publishedAt),body:content.trim(),sourceHash:hash(source),filename});
  }
  const slugs=new Set(posts.map(p=>p.slug));
  if (slugs.size!==posts.length) throw new Error("Duplicate document slugs");
  posts.sort((a,b)=>topics.findIndex(t=>t.id===a.topic)-topics.findIndex(t=>t.id===b.topic)||Number(a.order??999)-Number(b.order??999)||a.title.localeCompare(b.title,"ko"));

  const renderMarkdown = createMarkdownRenderer(posts);
  const generated=[];
  const write=async(relative,content)=>{
    const target=path.resolve(output,relative);
    if (!target.startsWith(output+path.sep)) throw new Error("Invalid output path");
    await fs.mkdir(path.dirname(target),{recursive:true});
    await fs.writeFile(target,content,"utf8");generated.push(relative.replaceAll(path.sep,"/"));
  };
  await fs.mkdir(output,{recursive:true});
  await copyChanged(path.join(root,"public"),output);
  await fs.mkdir(path.join(output,"assets"),{recursive:true});
  for(const name of ["base.css","client.js"]) await fs.copyFile(path.join(root,"src",name),path.join(output,"assets",name));
  await write("index.html",home(posts));
  for(const topic of topics) await write(topicHref(topic.id).slice(1)+"index.html",topicPage(posts,topic));
  const search=[];
  for(const post of posts) {
    const article = articlePage(posts, post, renderMarkdown);
    await write(postHref(post).slice(1)+"index.html", article.html);
    search.push({title:post.title,topic:topics.find(t=>t.id===post.topic).label,section:post.section,date:post.publishedAt,href:postHref(post),tags:post.tags||[],text:article.text});
  }
  await write("search/index.html",searchPage(posts));
  await write("search-index.json",JSON.stringify(search));
  await write(".nojekyll","");
  await write("404.html",page({title:"문서를 찾을 수 없습니다",posts,content:'<h1 id="page-title">문서를 찾을 수 없습니다.</h1><p class="search-status"><a href="/">전체 문서로 이동</a></p>'}));
  await write("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+["/",...topics.map(t=>topicHref(t.id)),...posts.map(postHref)].map(href=>`<url><loc>${site.url}${e(href)}</loc></url>`).join("")+"</urlset>");
  await write("robots.txt",`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  const manifest={documents:posts.length,topics:topics.map(t=>({id:t.id,count:posts.filter(p=>p.topic===t.id).length})),pages:generated.filter(p=>p.endsWith(".html")),sources:posts.map(p=>({file:p.filename,sha256:p.sourceHash,href:postHref(p)}))};
  await write("build-manifest.json",JSON.stringify(manifest,null,2));
  console.log(`Built ${posts.length} documents, ${topics.length} topics and ${manifest.pages.length} HTML pages.`);
  return manifest;
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await build();
