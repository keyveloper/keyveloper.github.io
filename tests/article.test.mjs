import test from "node:test";
import assert from "node:assert/strict";
import {Article} from "../src/components/Article.mjs";
import {createMarkdownRenderer} from "../src/markdown.mjs";
import {certificationSection, topics} from "../src/site.mjs";
import {articlePage, home, tagsPage, topicPage} from "../src/templates.mjs";

test("Markdown renders tables, code and images through the shared article", () => {
  const post = {
    title: 'API <설계> "예제"', slug: "api-example", topic: "backend", section: "API 설계",
    publishedAt: "2026-08-28T09:20:00+09:00",
    body: '## 요청\n\n| 메서드 | 경로 |\n| --- | --- |\n| GET | /articles |\n\n```vue\n<h1>{{ title }}</h1>\n```\n\n![구조](/images/example.png)',
  };
  const article = Article({post, posts: [post]});
  assert.match(article.content, /<h1 id="page-title">API &lt;설계&gt; &quot;예제&quot;<\/h1>/);
  assert.match(article.content, /data-document-slug="api-example"/);
  assert.doesNotMatch(article.content, /class="article-source-link"/);
  assert.match(article.content, /<table>/);
  assert.match(article.content, /class="hljs language-vue"/);
  assert.ok(!article.content.includes("<h1>{{ title }}</h1>"));
  assert.ok(article.text.includes("<h1>{{ title }}</h1>"));
  assert.match(article.content, /src="\/images\/example.png"/);
  assert.match(article.content, /loading="lazy"/);
  assert.deepEqual(article.toc, [{id: "요청", text: "요청"}]);
});

test("code blocks highlight supported languages, escape plain text, and expose code tools", () => {
  const fence = String.fromCharCode(96).repeat(3);
  const body = [fence + "yaml", "name: verify", "enabled: true", fence, "", fence + "unknown", "<example> & x", fence].join("\n");
  const rendered = createMarkdownRenderer()(body);
  assert.equal(rendered.hasCodeBlocks,true);
  assert.equal((rendered.html.match(/data-code-copy /g)||[]).length,2);
  assert.ok(rendered.html.includes('<span class="hljs-attr">name:</span>'));
  assert.match(rendered.html, /&lt;example&gt; &amp; x/);
  assert.doesNotMatch(rendered.html, /<example>/);
  const post = {title:"예제", slug:"code-example", topic:"devops", section:"CI", publishedAt:"2026-08-28T10:10:00+09:00", body};
  const article = Article({post,posts:[post]});
  assert.equal(article.hasCodeBlocks,true);
  assert.equal((article.content.match(/data-code-theme-buttons/g)||[]).length,2);
  for (const theme of ["github-dark","dracula","solarized-light"]) {
    assert.equal(article.content.split('data-code-theme-option="' + theme + '"').length - 1,2);
  }
  assert.doesNotMatch(Article({post:{...post,body:"본문만 있는 글"}}).content, /data-code-theme-option/);
});

test("headings have unique anchors and search text excludes Markdown syntax", () => {
  const render = createMarkdownRenderer();
  const result = render('## **같은 제목**\n\n## 같은 제목\n\n## page-title\n\n[설명](https://example.com)\n\n<script>alert(1)</script>');
  assert.deepEqual(result.toc, [
    {id:"같은-제목", text:"같은 제목"},
    {id:"같은-제목-2", text:"같은 제목"},
    {id:"page-title-2", text:"page-title"},
  ]);
  assert.ok(!result.text.includes("**"));
  assert.ok(!result.text.includes("https://example.com"));
  assert.ok(!result.html.includes("<script>"));
});

test("links to migrated articles resolve to the shared document route", () => {
  const target = {slug:"target", topic:"backend", sourceId:"123"};
  const render = createMarkdownRenderer([target]);
  const result = render('[이전 글](https://blog.naver.com/jword_/123)\n\n[목차](https://tod.is-a.dev/tutorials/backend-engineering/target#개요)');
  assert.match(result.html, /href="\/docs\/backend\/target\/"/);
  const links=[...result.html.matchAll(/href="([^"]+)"/g)].map(match=>new URL(match[1],"https://keyveloper.github.io"));
  assert.equal(links[1].pathname,"/docs/backend/target/");
  assert.equal(decodeURIComponent(links[1].hash),"#개요");
});

test("the article source stays on Naver while related migrated links resolve internally", () => {
  const sourceUrl = "https://blog.naver.com/jword_/123";
  const post = {
    title: "이전한 글", slug: "original", topic: "backend", section: "Node.js",
    publishedAt: "2026-08-28T09:20:00+09:00", sourceId: "123", sourceUrl,
    body: "[다른 글](https://blog.naver.com/jword_/456)\n\n[네이버 원문 보기](<https://blog.naver.com/jword_/123>)",
  };
  const related = {...post, slug: "related", sourceId: "456"};
  const article = Article({post, posts: [post, related]});
  assert.match(article.content, /<div class="article-meta"><time[^>]*>[^<]*<\/time>\s*<a class="article-source-link" href="https:\/\/blog\.naver\.com\/jword_\/123">네이버 원문 보기<\/a>/);
  assert.equal(article.content.split("네이버 원문 보기").length - 1, 1);
  assert.ok(article.content.includes('href="/docs/backend/related/">다른 글</a>'));
});

test("all article instances use the same view with the correct adjacent documents", () => {
  const base = {topic:"backend",section:"Spring",publishedAt:"2026-08-28T09:20:00+09:00",body:"## 본문\n\n내용"};
  const posts = [{...base,slug:"first",title:"첫 글"},{...base,slug:"second",title:"다음 글"}];
  const first = Article({post:posts[0],posts});
  const second = Article({post:posts[1],posts});
  assert.match(first.content, /다음 글<\/span><strong>다음 글/);
  assert.ok(!first.content.includes("이전 글</span>"));
  assert.match(second.content, /이전 글<\/span><strong>첫 글/);
  assert.match(first.content, /data-component="article"/);
  assert.match(second.content, /data-component="article"/);
});

test("legacy Naver posts preserve intended emphasis and render empty list parents once", () => {
  const post = {
    title:"파이프라인", slug:"pipeline", topic:"devops", section:"배포",
    publishedAt:"2026-08-28T10:10:00+09:00", sourcePlatform:"naver-blog",
    body:[
      "**배포 파이프라인 **",
      "",
      "-",
      "  - 매니페스트 적용",
      "",
      "- 실제 상위 항목",
      "  - 하위 항목",
      "",
      "문자 그대로 " + String.fromCharCode(96) + "** 예제 **" + String.fromCharCode(96),
      "",
      "\\*\\* 보여 줄 별표 \\*\\*",
    ].join("\n"),
  };
  const output = Article({post,posts:[post]});
  assert.match(output.content, /<strong>배포 파이프라인<\/strong>/);
  assert.match(output.content, /<li>\s*(?:<p>)?매니페스트 적용/);
  assert.doesNotMatch(output.content, /<li>\s*<ul>\s*<li>\s*(?:<p>)?매니페스트 적용/);
  assert.match(output.content, /실제 상위 항목[\s\S]*?<ul>\s*<li>\s*(?:<p>)?하위 항목/);
  assert.match(output.content, /<code>\*\* 예제 \*\*<\/code>/);
  assert.match(output.content, /\*\* 보여 줄 별표 \*\*/);
});

test("Naver quotations supply H2 entries while leaving the remaining paragraphs intact", () => {
  const render = createMarkdownRenderer();
  const body = "> 아키텍처\n>\n> 보충 설명\n\n> > **배포 계획**";
  const imported = render(body, {naverImported:true});
  assert.deepEqual(imported.toc, [{id:"아키텍처",text:"아키텍처"},{id:"배포-계획",text:"배포 계획"}]);
  assert.match(imported.html, /<h2 id="아키텍처">아키텍처<\/h2>/);
  assert.match(imported.html, /<p>보충 설명<\/p>/);
  assert.doesNotMatch(imported.html, /<blockquote>/);
  assert.match(render("> 직접 작성한 인용문").html, /<blockquote>/);
});

test("the overview and topic lists prioritize publication time over manual ordering", () => {
  const base = {topic:"security",section:"Security"};
  const posts = [
    {...base,slug:"older",title:"가장 오래된 글",publishedAt:"2026-01-05T10:45:00Z",order:1},
    {...base,slug:"latest",title:"가장 최근 글",publishedAt:"2026-01-05T20:10:00+09:00",order:100},
    {...base,slug:"middle",title:"중간 글",publishedAt:"2026-01-05T02:00:00-09:00",order:2},
  ];
  const topic = topics.find(topic => topic.id === "security");
  for (const html of [home(posts),topicPage(posts,topic)]) {
    const links = [...html.matchAll(/href="\/docs\/security\/([^/]+)\/"/g)].map(match=>match[1]);
    assert.deepEqual(links,["latest","middle","older"]);
  }
});

test("home and topic feeds are newest first with counts, tags and optional Naver covers", () => {
  const posts = [
    {topic:"cs",slug:"first",title:"이전 글",publishedAt:"2026-10-01T00:00:00Z",tags:["Cloud"]},
    {topic:"ai-agent",slug:"recent",title:"최신 <글>",publishedAt:"2026-12-01T00:00:00Z",tags:["cloud","C++"],coverImage:"/images/naver/123/cover.png"},
    {topic:"cs",slug:"newer",title:"새 글",publishedAt:"2026-11-01T00:00:00Z",tags:["한글"],section:"운영체제"},
  ];
  const html = home(posts);
  assert.ok(html.indexOf("최신 &lt;글&gt;")<html.indexOf("새 글") && html.indexOf("새 글")<html.indexOf("이전 글"));
  assert.equal(html.match(/class="post-row"/g).length,3);
  assert.equal(html.match(/<img /g).length,1);
  assert.match(html,/src="\/images\/naver\/123\/cover.png"/);
  assert.match(html,/href="\/\?tag=C%2B%2B"/);
  for (const t of topics) assert.ok(html.includes('href="/topics/'+t.id+'/"'));
  const cs = topicPage(posts,topics.find(t=>t.id==="cs"));
  assert.equal(cs.match(/class="post-row"/g).length,2);
  assert.ok(cs.indexOf("새 글")<cs.indexOf("이전 글"));
  assert.match(cs,/id="section-운영체제"/);
  assert.doesNotMatch(cs,/최신 &lt;글&gt;/);
  assert.match(tagsPage(posts),/#cloud <span>2<\/span>/);
});

test("posts with no section make one dated list and link directly to their topic", () => {
  const topic = topics.find(item => item.id === "devops");
  const base = {topic:topic.id,body:"본문"};
  const posts = [
    {...base,slug:"older",title:"오래된 글",publishedAt:"2026-01-01T00:00:00Z"},
    {...base,slug:"newer",title:"새 글",publishedAt:"2026-02-01T00:00:00Z"},
  ];
  const html = topicPage(posts,topic);
  const links = [...html.matchAll(/href="\/docs\/devops\/([^/]+)\/"/g)].map(match => match[1]);
  assert.deepEqual(links,["newer","older"]);
  assert.equal(html.match(/class="post-list"/g).length,1);
  assert.doesNotMatch(html, /#section-/);
  const article = Article({post:posts[1],posts});
  assert.match(article.content, /<a href="\/topics\/devops\/">DevOps<\/a><\/nav>/);
  assert.match(article.content, /href="\/docs\/devops\/older\/"><span>다음 글/);
});

test("certifications are grouped by exam without treating coding-test topics as certifications", () => {
  assert.equal(certificationSection("정보처리기사 필기"),"정보처리기사");
  assert.equal(certificationSection("정보처리기사 실기"),"정보처리기사");
  assert.equal(certificationSection("Cloud","AZ900 합격 후기"),"Azure AZ-900");
  assert.equal(certificationSection("DevOps/cloudOps","[CKA] 기본"),"Kubernetes CKA");
  assert.equal(certificationSection("코딩테스트 시험 대비/후기"),undefined);
  assert.ok(topics.some(topic=>topic.id==="certification"));
});

test("legacy Naver numbered quotes and standalone subheadings also populate both outlines", () => {
  const body = [
    "> 0. 개요\n>\n> 보충 설명", "> 1.구성", "**1.1. 배치 **", "1.1.1 동작",
    "> 2. 두 번째", "## 2.1 항목", "> **2.1.1. 예제**", "| 3.마무리",
  ].join("\n\n");
  const post = {topic:"cs",slug:"legacy",title:"예전 글",sourcePlatform:"naver-blog",publishedAt:"2026-01-01T00:00:00Z",body};
  const {html} = articlePage([post],post,createMarkdownRenderer([post]));
  assert.deepEqual([...html.matchAll(/<h([1-6])\b/g)].map(match=>Number(match[1])),[1,2,2,3,4,2,3,4,2]);
  assert.match(html,/<h2 id="0-개요">0\. 개요<\/h2>\s*<p>보충 설명<\/p>/);
  assert.match(html,/<h3 id="1-1-배치"><strong>1\.1\. 배치<\/strong><\/h3>/);
  assert.equal(html.match(/href="#1-1-1-동작"/g)?.length,2);
  assert.doesNotMatch(html,/<blockquote>|<ol\b/);
  const regular = createMarkdownRenderer()(body);
  assert.match(regular.html,/<blockquote>/);
  assert.doesNotMatch(regular.html,/<h[34]\b/);
});

test("Naver outline detection leaves multi-item lists, IPs, dates, code and quantities alone", () => {
  const source = [
    "> 1. 단계\n> 2. 다음 단계", "- 2.1 목록", "192.168.0.1 주소", "25.02.21 작성", "1.4 -> 1",
    "2.5 GB", "1.0110 x 2^3", "1.2.3 예시\n이어서", "`1.2.3 코드`", "~~~text\n> 1. 예시\n1.1.1 코드\n~~~",
  ].join("\n\n");
  const result = createMarkdownRenderer()(source,{naverImported:true});
  assert.deepEqual(result.toc,[]);
  assert.match(result.html,/<blockquote>\s*<ol>/);
  assert.match(result.html,/<li>2\.1 목록<\/li>/);
});

test("empty SmartEditor bold spans leave no asterisks or spacers in legacy headings", () => {
  const source = "## 2. 다음\n\n**2.3. 소개** **\u200b**\n\n**2.4. 상세****\u200b**\n\n~~~\n**2.4. 예시****\u200b**\n~~~";
  const result = createMarkdownRenderer()(source,{naverImported:true});
  assert.deepEqual(result.toc.map(h => h.text),["2. 다음","2.3. 소개","2.4. 상세"]);
  assert.doesNotMatch(result.html,/<h3 [^\n]*?(?:\*{4}|\u200b)/);
  assert.match(result.html,/\*\*2\.4\. 예시\*\*\*\*\u200b\*\*/);
});

test("article links replace only redundant leading hashtags and preserve other Markdown", () => {
  const post = {
    title:"테스트",slug:"tags",topic:"security",section:"Security",tags:["C++","기록"],
    publishedAt:"2026-10-01T00:00:00Z",sourcePlatform:"naver-blog",
    body:"#C++ #기록\n\n\u200b\n\n## 1. 개요\n\n#남겨둘태그 #기록",
  };
  const {content}=Article({post});
  assert.match(content,/href="\/\?tag=C%2B%2B"/);
  assert.equal(content.split("#C++").length,2);
  assert.ok(content.includes("#남겨둘태그 #기록"));
  assert.ok(!content.includes("<p>\u200b</p>"));
  assert.ok(!content.includes("#section-security"));
  assert.ok(Article({post:{...post,tags:[]}}).content.includes("#C++ #기록"));
});
