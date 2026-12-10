import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import matter from "gray-matter";
import {Article} from "../src/components/Article.mjs";
import {parseNaverFeed,syncNaverPosts} from "../scripts/naver-sync.mjs";
import {htmlToMarkdown} from "../scripts/naver-import.mjs";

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
