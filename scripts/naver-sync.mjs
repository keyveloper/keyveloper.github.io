import {constants} from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {DOMParser} from "@xmldom/xmldom";
import matter from "gray-matter";
import {certificationSection} from "../src/site.mjs";
import {extractNaverPost, fetchNaverPostHtml, serializePost} from "./naver-import.mjs";
import {localizeNaverAssets} from "./naver-assets.mjs";

const blogId = "jword_";
const feedUrl = "https://rss.blog.naver.com/" + blogId + ".xml";
const startAfter = "2026-12-03T16:35:01+09:00";
const defaultRoot = fileURLToPath(new URL("..", import.meta.url));
const naverHosts = new Set(["blog.naver.com", "m.blog.naver.com", "rss.blog.naver.com"]);
const routes = new Map([
  ["DevOps/cloudOps", {topic:"devops"}],
  ["FDE/AI Agent/ AI", {topic:"ai-agent", section:"AI Agent"}],
  ["Security", {topic:"security", section:"Security"}],
]);

function postIdFromLink(value) {
  let url;
  try { url = new URL(value); } catch { return ""; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
  if (url.hostname !== "blog.naver.com" && url.hostname !== "m.blog.naver.com") return "";
  const direct = /^\/jword_\/(\d+)\/?$/.exec(url.pathname)?.[1];
  if (direct) return direct;
  const logNo = url.searchParams.get("logNo") || "";
  return url.pathname === "/PostView.naver" && url.searchParams.get("blogId") === blogId && /^\d+$/.test(logNo) ? logNo : "";
}

function child(element, name) {
  return Array.from(element.childNodes).find(node => node.nodeName === name);
}

export function parseNaverFeed(xml) {
  if (/<!DOCTYPE\b/i.test(xml)) throw new Error("Naver RSS must not contain a doctype");
  const document = new DOMParser({onError(level, message) {
    if (level !== "warning") throw new Error("Invalid Naver RSS: " + message);
  }}).parseFromString(xml, "application/xml");
  const channel = document.documentElement?.nodeName === "rss" && child(document.documentElement, "channel");
  if (!channel) throw new Error("The Naver response has no RSS channel");
  const seen = new Set();
  return Array.from(channel.childNodes).filter(node => node.nodeName === "item").flatMap(item => {
    const id = postIdFromLink(child(item, "link")?.textContent.trim());
    if (!id || seen.has(id)) return [];
    const title = child(item, "title")?.textContent.trim();
    const date = Date.parse(child(item, "pubDate")?.textContent.trim());
    if (!title || !Number.isFinite(date)) throw new Error("Missing title or publish date for Naver post " + id);
    seen.add(id);
    return [{id, title, date, category:child(item, "category")?.textContent.trim() || ""}];
  });
}

async function readPublishedPosts(directory) {
  const ids = new Set();
  const categories = new Map();
  for (const file of await fs.readdir(directory, {withFileTypes:true})) {
    if (!file.isFile() || !file.name.endsWith(".md")) continue;
    const {data} = matter(await fs.readFile(path.join(directory,file.name), "utf8"));
    const id = String(data.sourceId || postIdFromLink(data.sourceUrl));
    if (/^\d+$/.test(id)) ids.add(id);
    if (data.sourceCategory && data.topic && !data.draft) {
      const categoryRoutes = categories.get(data.sourceCategory) || new Map();
      const key = JSON.stringify([data.topic,data.section || ""]);
      categoryRoutes.set(key, (categoryRoutes.get(key) || 0) + 1);
      categories.set(data.sourceCategory, categoryRoutes);
    }
  }
  return {ids,categories};
}

function routeCategory(category, categories, title) {
  const certification = certificationSection(category,title);
  if (certification) return {topic:"certification",section:certification};
  const known = routes.get(category);
  if (known) return known;
  const previous = categories.get(category);
  if (!previous) return {topic:"cs",section:category || "네이버 블로그"};
  const [[topRoute]] = [...previous].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const [topic,section] = JSON.parse(topRoute);
  return {topic,section};
}

function koreanIso(epoch) {
  return new Date(epoch + 9 * 60 * 60 * 1000).toISOString().slice(0,19) + "+09:00";
}

function safeFetch(fetchImpl, hostAllowed) {
  return (url, options = {}) => {
    const target = new URL(url);
    if (target.protocol !== "https:" || target.username || target.password || target.port || !hostAllowed(target.hostname)) {
      throw new Error("Unexpected Naver URL: " + target.hostname);
    }
    return fetchImpl(target.href, {...options, redirect:"error"});
  };
}

async function preparePost(entry, categories, getPage, getImage, stage) {
  const sourceUrl = "https://blog.naver.com/" + blogId + "/" + entry.id;
  const mobileUrl = "https://m.blog.naver.com/PostView.naver?blogId=" + blogId + "&logNo=" + entry.id;
  const html = await fetchNaverPostHtml(mobileUrl, {fetchImpl:getPage});
  const post = extractNaverPost(html, {
    ...routeCategory(entry.category, categories, entry.title),
    sourceUrl, sourceId:entry.id, title:entry.title, sourceCategory:entry.category,
    publishedAt:koreanIso(entry.date), author:"공부기록", draft:false, requireArticleRoot:true,
  });
  const contentDirectory = path.join(stage, entry.id, "posts");
  const publicDirectory = path.join(stage, entry.id, "images");
  const filename = post.slug + ".md";
  const stagedFile = path.join(contentDirectory, filename);
  await fs.mkdir(contentDirectory, {recursive:true});
  await fs.writeFile(stagedFile, serializePost(post), "utf8");
  const assets = await localizeNaverAssets({
    contentDirectory, publicDirectory, manifestPath:path.join(stage, entry.id, "images.jsonl"),
    fetchImpl:getImage,
  });
  return {filename,stagedFile,assetDirectory:path.join(publicDirectory,entry.id),images:assets.downloaded,imageFailures:assets.failures};
}

export async function syncNaverPosts({root = defaultRoot, since = startAfter, apply = false, fetchImpl = fetch} = {}) {
  const cutoff = Date.parse(since);
  if (!Number.isFinite(cutoff)) throw new Error("Invalid Naver import start date");
  const getPage = safeFetch(fetchImpl, host => naverHosts.has(host));
  const getImage = safeFetch(fetchImpl, host => host.endsWith(".pstatic.net"));
  const response = await getPage(feedUrl,{signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("Naver RSS returned HTTP " + response.status);
  const xml = await response.text();
  if (Buffer.byteLength(xml) > 2 * 1024 * 1024) throw new Error("Naver RSS is too large");
  const feed = parseNaverFeed(xml);
  const postsDirectory = path.join(root, "content", "posts");
  const {ids,categories} = await readPublishedPosts(postsDirectory);
  const candidates = feed.filter(entry => entry.date > cutoff && !ids.has(entry.id)).sort((a,b) => a.date - b.date);
  const result = {feedCount:feed.length,candidates,imported:[],failures:[]};
  if (!apply || !candidates.length) return result;

  const stage = await fs.mkdtemp(path.join(os.tmpdir(), "tod-naver-"));
  try {
    for (const entry of candidates) {
      let prepared;
      try {
        prepared = await preparePost(entry, categories, getPage, getImage, stage);
      } catch (error) {
        result.failures.push({id:entry.id, reason:error.message});
        continue;
      }
      const destination = path.join(postsDirectory, prepared.filename);
      try {
        await fs.access(destination);
        throw new Error("The destination already exists: " + prepared.filename);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (prepared.images) {
        const assetsDirectory = path.join(root,"public","images","naver",entry.id);
        await fs.mkdir(path.dirname(assetsDirectory),{recursive:true});
        await fs.cp(prepared.assetDirectory,assetsDirectory,{recursive:true});
      }
      await fs.copyFile(prepared.stagedFile,destination,constants.COPYFILE_EXCL);
      result.imported.push({id:entry.id, filename:prepared.filename, imageFailures:prepared.imageFailures});
    }
    return result;
  } finally {
    await fs.rm(stage,{force:true,recursive:true});
  }
}

async function main(args) {
  if (args.length && (args.length !== 1 || args[0] !== "--apply")) throw new Error("Use npm run sync:naver [-- --apply]");
  const result = await syncNaverPosts({apply:args.includes("--apply")});
  console.log(JSON.stringify({
    feed:result.feedCount, newPosts:result.candidates.length, imported:result.imported,
    candidates:result.candidates.map(({id,title}) => ({id,title})), failed:result.failures,
  },null,2));
  if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT,"posts=" + result.imported.length + "\n");
  if (result.failures.length && !result.imported.length) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error("naver-sync: " + error.message);
    process.exitCode = 1;
  });
}
