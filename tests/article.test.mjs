import test from "node:test";
import assert from "node:assert/strict";
import {Article} from "../src/components/Article.mjs";
import {createMarkdownRenderer} from "../src/markdown.mjs";

test("Markdown renders tables, code and images through the shared article", () => {
  const post = {
    title: 'API <설계> "예제"', slug: "api-example", topic: "backend", section: "API 설계",
    publishedAt: "2026-08-28T09:20:00+09:00",
    body: '## 요청\n\n| 메서드 | 경로 |\n| --- | --- |\n| GET | /articles |\n\n```vue\n<h1>{{ title }}</h1>\n```\n\n![구조](/images/example.png)',
  };
  const article = Article({post, posts: [post]});
  assert.match(article.content, /<h1 id="page-title">API &lt;설계&gt; &quot;예제&quot;<\/h1>/);
  assert.match(article.content, /data-document-slug="api-example"/);
  assert.match(article.content, /<table>/);
  assert.match(article.content, /class="language-vue"/);
  assert.match(article.content, /&lt;h1&gt;{{ title }}&lt;\/h1&gt;/);
  assert.match(article.content, /src="\/images\/example.png"/);
  assert.match(article.content, /loading="lazy"/);
  assert.deepEqual(article.toc, [{id: "요청", text: "요청"}]);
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
