import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import matter from "gray-matter";
import {createMarkdownRenderer} from "../src/markdown.mjs";
import {codeThemes,topics,site,postHref,topicHref,escapeHtml as e} from "../src/site.mjs";
import {postMetadata} from "./post-metadata.mjs";
import {createFeed,feedPage,pageSize,pageHref,postRow,articlePage,searchPage,tagsPage,page} from "../src/templates.mjs";
import {bucketCount,searchBuckets} from "../src/search.js";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const output = path.join(root, "dist");
const require = createRequire(import.meta.url);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const manifestPath = path.join(output,"build-manifest.json");

function outputFile(relative) {
  const target = path.resolve(output,relative);
  if (!target.startsWith(output+path.sep)) throw new Error("Invalid output path");
  return target;
}

async function readPreviousPages() {
  try {
    const {pages,batches=[]} = JSON.parse(await fs.readFile(manifestPath,"utf8"));
    return [...pages,...batches];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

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

// Many tags point to the same handful of posts. Store each distinct slice
// once and keep only its identifier in the per-topic tag directory.
export async function buildFeeds(posts,write) {
  const written = new Set();
  for (const topic of [undefined,...topics]) {
    const feed = createFeed(posts,topic);
    for (let number=1;number<=feed.pages;number++) {
      await write(pageHref(feed.base,number).slice(1)+"index.html",feedPage(feed,number));
    }
    const tags = new Map();
    for (const post of feed.sorted) {
      const row = postRow(post,topic);
      for (const tag of post.tags || []) {
        const key = tag.normalize("NFC").toLowerCase();
        if (!tags.has(key)) tags.set(key,[]);
        tags.get(key).push(row);
      }
    }
    const directory = new Map();
    for (const [key,rows] of tags) {
      const chunks = [];
      for (let i=0;i<rows.length;i+=pageSize) {
        const html = rows.slice(i,i+pageSize).join("");
        const id = hash(html).slice(0,20);
        if (!written.has(id)) {
          await write("batches/tags/"+id+".json",JSON.stringify(html));
          written.add(id);
        }
        chunks.push(id);
      }
      directory.set(key,{count:rows.length,chunks});
    }
    await write(feed.base.slice(1)+"tag-pages.json",JSON.stringify(Object.fromEntries(directory)));
  }
}

async function buildSearch(search,write) {
  search.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.title.localeCompare(b.title,"ko")||a.href.localeCompare(b.href));
  const json = JSON.stringify(search);
  const version = hash(json).slice(0,16);
  const base = "batches/search/"+version+"/";
  const buckets = searchBuckets(search);
  for (let i=0;i<bucketCount;i++) {
    await write(base+"keys-"+i+".json",JSON.stringify(Object.fromEntries(buckets.get(i) || [])));
  }
  for (const [id,post] of search.entries()) {
    await write(base+id+".json",JSON.stringify(post));
  }
  // Older clients may still request this file. The new UI uses only batches.
  await write("search-index.json",json);
  return version;
}

async function buildSite() {
  const previousPages = await readPreviousPages();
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
    if (data.section !== undefined && typeof data.section !== "string") throw new Error(`Expected a single section name: ${filename}`);
    if (!/^\d{4}-\d{2}-\d{2}T/.test(String(data.publishedAt))) throw new Error(`Invalid date: ${filename}`);
    posts.push({...postMetadata(data),publishedAt:String(data.publishedAt),body:content.trim(),sourceHash:hash(source),filename});
  }
  const slugs=new Set(posts.map(p=>p.slug));
  if (slugs.size!==posts.length) throw new Error("Duplicate document slugs");
  posts.sort((a,b)=>topics.findIndex(t=>t.id===a.topic)-topics.findIndex(t=>t.id===b.topic)||Number(a.order??999)-Number(b.order??999)||a.title.localeCompare(b.title,"ko"));

  const renderMarkdown = createMarkdownRenderer(posts);
  const generated=[];
  const write=async(relative,content)=>{
    const target = outputFile(relative);
    await fs.mkdir(path.dirname(target),{recursive:true});
    await fs.writeFile(target,content,"utf8");generated.push(relative.replaceAll(path.sep,"/"));
  };
  await fs.mkdir(output,{recursive:true});
  await copyChanged(path.join(root,"public"),output);
  await fs.mkdir(path.join(output,"assets"),{recursive:true});
  for(const name of ["base.css","client.js","search.js"]) await fs.copyFile(path.join(root,"src",name),path.join(output,"assets",name));
  const themeDirectory = path.join(output,"assets","code-themes");
  await fs.mkdir(themeDirectory,{recursive:true});
  for (const theme of codeThemes) {
    const stylesheet = require.resolve("highlight.js/styles/" + theme.stylesheet);
    await fs.copyFile(stylesheet,path.join(themeDirectory,theme.id + ".css"));
  }
  const search=[];
  for(const post of posts) {
    const article = articlePage(posts, post, renderMarkdown);
    await write(postHref(post).slice(1)+"index.html", article.html);
    post.excerpt = article.excerpt;
    search.push({title:post.title,topic:topics.find(t=>t.id===post.topic).label,section:post.section,date:post.publishedAt,href:postHref(post),tags:post.tags||[],text:article.text});
  }
  await buildFeeds(posts,write);
  await write("tags/index.html",tagsPage(posts));
  const version = await buildSearch(search,write);
  await write("search/index.html",searchPage(posts,version));
  await write(".nojekyll","");
  await write("404.html",page({title:"문서를 찾을 수 없습니다",posts,content:'<h1 id="page-title">문서를 찾을 수 없습니다.</h1><p class="search-status"><a href="/">전체 문서로 이동</a></p>'}));
  await write("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+["/","/tags/",...topics.map(t=>topicHref(t.id)),...posts.map(postHref)].map(href=>`<url><loc>${site.url}${e(href)}</loc></url>`).join("")+"</urlset>");
  await write("robots.txt",`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  const pages = new Set(generated.filter(relative => relative.endsWith(".html")));
  const batches = generated.filter(relative=>relative.startsWith("batches/"));
  const current = new Set(generated);
  for (const relative of previousPages) {
    if (!current.has(relative)) await fs.rm(outputFile(relative),{force:true});
  }
  const manifest={documents:posts.length,topics:topics.map(t=>({id:t.id,count:posts.filter(p=>p.topic===t.id).length})),pages:[...pages],batches,sources:posts.map(p=>({file:p.filename,sha256:p.sourceHash,href:postHref(p)}))};
  await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2),"utf8");
  console.log(`Built ${posts.length} documents, ${topics.length} topics and ${manifest.pages.length} HTML pages.`);
  return manifest;
}
let pendingBuild = Promise.resolve();
export function build() {
  const result = pendingBuild.then(buildSite);
  pendingBuild = result.catch(() => {});
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await build();
