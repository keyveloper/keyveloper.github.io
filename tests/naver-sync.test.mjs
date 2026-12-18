import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import matter from "gray-matter";
import {Article} from "../src/components/Article.mjs";
import {parseNaverFeed,syncNaverPosts} from "../scripts/naver-sync.mjs";
import {extractNaverPost,htmlToMarkdown} from "../scripts/naver-import.mjs";

const feedUrl = "https://rss.blog.naver.com/jword_.xml";
const since = "2026-12-03T16:35:01+09:00";
const oldDate = "Sun, 29 Nov 2026 15:58:14 +0900";
const newDate = "Fri, 04 Dec 2026 10:00:00 +0900";
const source = id => "https://blog.naver.com/jword_/" + id;
function item(id, date, category = "CKA", url = source(id)) {
  return "<item><title><![CDATA[공개 글 " + id + " & 예제]]></title><link><![CDATA[" + url + "]]></link>" +
    "<pubDate>" + date + "</pubDate><category>" + category + "</category><description>요약</description></item>";
}
const rss = (...items) => '<?xml version="1.0"?><rss version="2.0"><channel>' + items.join("") + "</channel></rss>";

async function makeRepo(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tod-naver-test-"));
  t.after(() => fs.rm(root,{force:true,recursive:true}));
  await fs.mkdir(path.join(root,"content","posts"),{recursive:true});
  return root;
}

test("RSS uses the owner's canonical post numbers and rejects invalid dates", () => {
  const result = parseNaverFeed(rss(
    item("10",newDate,"CKA",source("10")+"?fromRss=true"),
    item("10",newDate,"CKA","https://m.blog.naver.com/PostView.naver?blogId=jword_&logNo=10"),
    item("11",newDate,"CKA","https://blog.naver.com/another/11")));
  assert.deepEqual(result,[{id:"10",title:"공개 글 10 & 예제",date:Date.parse(newDate),category:"CKA"}]);
  assert.throws(() => parseNaverFeed(rss(item("10","invalid"))),/publish date/);
  assert.throws(() => parseNaverFeed("<!DOCTYPE rss><rss/>"),/doctype/);
});

test("preview lists only articles newer than the cutoff and absent from local Markdown", async t => {
  const root = await makeRepo(t);
  const directory = path.join(root,"content","posts");
  await fs.writeFile(path.join(directory,"existing.md"),'---\nsourceId: "2"\n---\n기존 글\n');
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    return new Response(rss(item("1",oldDate),item("2",newDate),item("3",newDate)));
  };
  const preview = await syncNaverPosts({root,since,fetchImpl});
  assert.deepEqual(preview.candidates.map(post=>post.id),["3"]);
  assert.deepEqual(preview.imported,[]);
  assert.deepEqual(calls,[feedUrl]);
  assert.deepEqual(await fs.readdir(directory),["existing.md"]);
});

test("import keeps the original article link, localizes Naver images, and retries a failed source without duplicating posts", async t => {
  const root = await makeRepo(t);
  const feed = rss(item("21",newDate,"Security"),item("22",newDate,"CKA"));
  const imageUrl = "https://postfiles.pstatic.net/sample.png";
  const externalImage = "https://example.com/external.png";
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZNl8AAAAASUVORK5CYII=","base64");
  const html = '<html><body><div class="se-main-container"><h2>원문 본문</h2><p>RSS 요약에 없는 내용</p>' +
    '<img src="' + imageUrl + '" alt="그림"><img src="' + externalImage + '" alt="외부"></div></body></html>';
  const requested = [];
  let unavailable = true;
  const fetchImpl = async (value, options) => {
    requested.push(value);
    assert.equal(options.redirect,"error");
    if (value === feedUrl) return new Response(feed);
    if (value === imageUrl) return new Response(png,{headers:{"Content-Type":"image/png"}});
    const url = new URL(value);
    assert.equal(url.hostname,"m.blog.naver.com");
    const id = url.searchParams.get("logNo");
    if (id === "21" && unavailable) return new Response("Unpublished",{status:404});
    return new Response(html);
  };
  const first = await syncNaverPosts({root,since,apply:true,fetchImpl});
  assert.deepEqual(first.failures.map(post=>post.id),["21"]);
  assert.deepEqual(first.imported.map(post=>post.id),["22"]);
  const generated = await fs.readFile(path.join(root,"content","posts",first.imported[0].filename),"utf8");
  const {data,content} = matter(generated);
  assert.equal(data.sourceUrl,source("22"));
  assert.equal(data.publishedAt,"2026-12-04T10:00:00+09:00");
  assert.equal(data.topic,"certification");
  assert.equal(data.section,"Kubernetes CKA");
  assert.match(content,/RSS 요약에 없는 내용/);
  assert.ok(content.includes("[네이버 원문 보기](<" + source("22") + ">)"));
  const assetName = content.match(/\/images\/naver\/22\/([^)\s]+)/)?.[1];
  assert.deepEqual(await fs.readFile(path.join(root,"public","images","naver","22",assetName)),png);
  assert.ok(content.includes(externalImage));
  assert.ok(!requested.includes(externalImage));
  const article = {...data,body:content};
  assert.ok(Article({post:article,posts:[article]}).content.includes('href="' + source("22") + '">네이버 원문 보기</a>'));
  unavailable = false;
  const second = await syncNaverPosts({root,since,apply:true,fetchImpl});
  assert.deepEqual(second.imported.map(post=>post.id),["21"]);
  const third = await syncNaverPosts({root,since,apply:true,fetchImpl});
  assert.deepEqual(third.candidates,[]);
  assert.deepEqual(third.imported,[]);
});

test("new DevOps posts keep their source category without a section", async t => {
  const root = await makeRepo(t);
  const directory = path.join(root,"content","posts");
  await fs.writeFile(path.join(directory,"existing.md"),'---\nsourceCategory: "공지사항"\ntopic: "devops"\n---\n기존 글\n');
  const feed = rss(item("31",newDate,"DevOps/cloudOps"),item("32",newDate,"공지사항"));
  const html = '<div class="se-main-container"><p>DevOps 본문</p></div>';
  const fetchImpl = async url => new Response(url === feedUrl ? feed : html);
  const result = await syncNaverPosts({root,since,apply:true,fetchImpl});
  assert.deepEqual(result.failures,[]);
  assert.equal(result.imported.length,2);
  for (const {filename} of result.imported) {
    const {data} = matter(await fs.readFile(path.join(directory,filename),"utf8"));
    assert.equal(data.topic,"devops");
    assert.equal(data.section,undefined);
    assert.equal(data.sourceCategory,data.sourceId === "31" ? "DevOps/cloudOps" : "공지사항");
  }
});

test("Naver HTML conversion keeps emphasis spacing and list structure", () => {
  const html = [
    '<div class="se-main-container">',
    '<p><strong>배포 파이프라인 </strong>뒤 설명</p>',
    '<blockquote class="se-quotation-container"><p>아키텍처 </p><p>보충 설명</p></blockquote>',
    '<ul><li><ul><li>매니페스트 적용</li></ul></li></ul>',
    '<ol><li>실제 상위 항목<ul><li>하위 항목</li></ul></li></ol>',
    '</div>',
  ].join("");
  assert.equal(htmlToMarkdown(html,{requireArticleRoot:true}),[
    "**배포 파이프라인** 뒤 설명",
    "## 아키텍처",
    "보충 설명",
    "- 매니페스트 적용",
    "1. 실제 상위 항목\n   - 하위 항목",
  ].join("\n\n"));
});

test("Naver section numbers become Markdown headings and one article outline", () => {
  const html = [
    '<div class="se-main-container"><h1>네트워크</h1>',
    '<blockquote class="se-quotation-container"><div><p>0. 개요</p><p>보충 설명</p></div></blockquote>',
    '<blockquote><p>1.구성</p></blockquote>',
    '<p><span><b>1.1. 네트워크 배치</b></span></p>',
    '<p><span><b>1.1.1. 패시브 모드</b></span><span><b>&#8203;</b></span></p>',
    '<p>1.1.2 액티브 모드</p><p><b>1.1.3.</b> <b>버전 관리</b></p>',
    '<blockquote><p>| 2.구성 요소</p></blockquote>',
    '<p>2.1 비용 최적화</p><h2>2.1.1.상세</h2>',
    '<blockquote><p>2.2. 다음 절</p></blockquote></div>',
  ].join("");
  const post = extractNaverPost(html, {
    title:"네트워크", topic:"cs", sourceUrl:source("42"), publishedAt:since, requireArticleRoot:true,
  });
  assert.equal(post.body, [
    "## 0. 개요", "보충 설명", "## 1.구성", "### 1.1. 네트워크 배치",
    "#### 1.1.1. 패시브 모드", "#### 1.1.2 액티브 모드", "#### 1.1.3. 버전 관리", "## 2.구성 요소",
    "### 2.1 비용 최적화", "#### 2.1.1.상세", "### 2.2. 다음 절",
  ].join("\n\n"));
  const {content,toc} = Article({post,posts:[post]});
  assert.equal(content.match(/<h1\b/g)?.length,1);
  assert.match(content,/<h1 id="page-title">네트워크<\/h1>/);
  assert.match(content,/<h4 id="1-1-1-패시브-모드">1\.1\.1\. 패시브 모드<\/h4>/);
  assert.deepEqual(toc.map(item => item.level ?? 2),[2,2,3,4,4,4,2,3,4,3]);
});

test("ordinary numbers, real lists, tables and code stay outside the Naver outline", () => {
  const html = [
    '<div class="se-main-container"><p>1. 첫 번째 단계</p>',
    '<p>192.168.0.1 주소</p><p>25.02.21 작성</p><p>1.4 -&gt; 1</p><p>0.8 KB</p>',
    '<p>1.2 , 1.5, 3.141592</p><p>1.0110 x 2^3</p><p>2.1 설명<br>다음 줄</p>',
    '<ol><li>1.1 목록</li><li>1.2 목록</li></ol>',
    '<blockquote><ol><li>실제 목록</li><li>두 번째</li></ol></blockquote>',
    '<table><tr><td>1.1 셀</td></tr></table><pre>1.1.1 예시</pre></div>',
  ].join("");
  const result = htmlToMarkdown(html,{requireArticleRoot:true});
  assert.doesNotMatch(result,/^#/m);
  assert.match(result,/^> 1\. 실제 목록\n> 2\. 두 번째/m);
  assert.match(result,/^1\. 1\.1 목록/m);
});

test("hashtags before a repeated Naver title do not duplicate the article heading", () => {
  const html = '<div class="se-main-container"><p>#예시 #메모</p><p>&#8203;</p>' +
    '<blockquote><p>제목</p></blockquote><p>본문</p><blockquote><p>제목</p></blockquote></div>';
  const post = extractNaverPost(html,{title:"제목",sourceUrl:source("50"),topic:"cs",publishedAt:since});
  assert.match(post.body,/^#예시 #메모/);
  assert.equal(post.body.match(/^## 제목$/gm)?.length,1);
  const legacy = "#예시 #메모\n\n\u200b\n\n## 제목\n\n본문\n\n## 제목";
  for (const body of [post.body,legacy]) {
    const {content,toc} = Article({post:{...post,body}});
    assert.equal(content.match(/<h1\b/g)?.length,1);
    assert.equal(toc.length,1);
    assert.ok(content.indexOf("본문") < content.indexOf("<h2 "));
  }
});

test("the selected Naver cover can be the second image and is shared with the article", async t => {
  const root = await makeRepo(t);
  const feed = rss(item("41",newDate));
  const html = String.raw`<meta property="og:image" content="https://blogthumb.pstatic.net/path/selected.png?type=w2">
    <script>var fields="{\"tagNames\":\"Cloud,cloud,\uD074\uB77C\uC6B0\uB4DC\"}";</script>
    <div class="se-main-container"><p>사진 예제</p>
    <img src="https://mblogthumb-phinf.pstatic.net/path/first.png">
    <img src="https://mblogthumb-phinf.pstatic.net/path/selected.png?type=w80"></div>`;
  let downloads=0;
  const fetchImpl = async url => {
    if(url===feedUrl)return new Response(feed);
    if(url.startsWith("https://m.blog.naver.com/"))return new Response(html);
    downloads++;
    return new Response(url,{headers:{"content-type":"image/png"}});
  };
  const result=await syncNaverPosts({root,since,apply:true,fetchImpl});
  assert.deepEqual(result.failures,[]);
  const {data,content}=matter(await fs.readFile(path.join(root,"content","posts",result.imported[0].filename),"utf8"));
  assert.deepEqual(data.tags,["Cloud","클라우드"]);
  assert.match(data.coverImage,/^\/images\/naver\/41\/02-/);
  assert.ok(content.includes(data.coverImage));
  assert.equal(downloads,2);
  const generic = html.replace("https://blogthumb.pstatic.net/path/selected.png?type=w2","https://ssl.pstatic.net/static/blog/icon/og_270x270.png");
  assert.equal(extractNaverPost(generic,{sourceUrl:source("41"),title:"제목",topic:"cs",publishedAt:since}).coverImage,"");
});

test("a separately selected cover downloads without adding a duplicate to the body",async t=>{
  const root=await makeRepo(t);
  const html='<meta property="og:image" content="https://blogthumb.pstatic.net/chosen.jpg"><div class="se-main-container"><p>#개발 #기록</p><p>본문</p></div>';
  const fetchImpl=async url=>url===feedUrl?new Response(rss(item("49",newDate))):
    url.includes("pstatic.net")?new Response("cover",{headers:{"content-type":"image/jpeg"}}):new Response(html);
  const r=await syncNaverPosts({root,since,apply:true,fetchImpl});
  const {data,content}=matter(await fs.readFile(path.join(root,"content","posts",r.imported[0].filename),"utf8"));
  assert.match(data.coverImage,/^\/images\/naver\/49\/01-/);
  assert.deepEqual(data.tags,["개발","기록"]);
  assert.ok(!content.includes(data.coverImage));
});

test("Naver section numbers are absolute even when the article has no parent H2", () => {
  const html = '<div class="se-main-container"><blockquote><p>1.1 Snort란</p></blockquote>' +
    '<p><b>1.1.1 동작 방식</b></p><blockquote><p>1.2. 버전</p></blockquote></div>';
  const post = extractNaverPost(html,{
    title:"Snort",topic:"security",sourceUrl:source("61"),publishedAt:since,requireArticleRoot:true,
  });
  assert.equal(post.body,"### 1.1 Snort란\n\n#### 1.1.1 동작 방식\n\n### 1.2. 버전");
  for (const body of [post.body,"## 1.1 Snort란\n\n1.1.1 동작 방식\n\n> 1.2. 버전","> 1.1 Snort란\n\n1.1.1 동작 방식\n\n## 1.2. 버전"]) {
    const {content,toc} = Article({post:{...post,body}});
    assert.deepEqual([...content.matchAll(/<h([1-6])\b/g)].map(m=>Number(m[1])),[1,3,4,3]);
    assert.deepEqual(toc.map(item=>item.level),[3,4,3]);
  }
});
