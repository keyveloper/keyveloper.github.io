import {Article} from "./components/Article.mjs";
import {site, codeThemes, topics, postHref, topicHref, escapeHtml as e, sectionId, sectionsFor, newestPostsFirst} from "./site.mjs";

const navigationTopics = topics.filter(topic => topic.id !== "ai-agent");

const list = (posts, dates = false) => `<ul class="document-list">${posts.map(p => `<li><a href="${postHref(p)}">${e(p.title)}</a>${dates ? `<time datetime="${e(p.publishedAt)}">${e(p.publishedAt.slice(0, 10).replaceAll("-", "."))}</time>` : ""}</li>`).join("")}</ul>`;

function navigation(posts, activeTopic) {
  return `<aside class="sidebar" id="site-navigation" aria-label="문서 탐색">
    <form class="search-form" action="/search/" role="search"><label class="sr-only" for="site-search">문서 검색</label><input id="site-search" data-site-search type="search" name="q" placeholder="문서 검색" autocomplete="off" maxlength="200"><kbd aria-hidden="true">⌘ K</kbd></form>
    <nav aria-label="주제"><a class="nav-overview" href="/"${!activeTopic ? ' aria-current="page"' : ""}>전체 문서</a>
      <ul class="topic-navigation">${navigationTopics.map(t => `<li><a href="${topicHref(t.id)}"${activeTopic === t.id ? ' aria-current="page"' : ""}><span>${t.label}</span><span class="count">${posts.filter(p => p.topic === t.id).length}</span></a></li>`).join("")}</ul>
    </nav>
  </aside>`;
}

export function page({title, content, posts, topic, post, toc = [], path = "/", description = "", hasCodeBlocks = false}) {
  const tocLinks = toc.length ? toc : [{id: "page-title", text: "본문"}];
  return `<!doctype html><html lang="ko"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${e(title)} · ${site.name}</title><meta name="description" content="${e(description || title)}">
    <link rel="canonical" href="${site.url}${path}"><link rel="stylesheet" href="/assets/base.css">
    ${hasCodeBlocks ? `<link rel="stylesheet" href="/assets/code-themes/${codeThemes[0].id}.css" data-code-theme-style>` : ""}
    <script type="module" src="/assets/client.js"></script>
  </head><body>
    <a class="skip-link" href="#main-content">본문으로 이동</a>
    <header class="site-header">
      <a class="brand" href="/" aria-label="TOD 문서 홈"><strong>TOD</strong><span>Docs</span></a>
      <div class="header-content">
        <nav aria-label="상단"><a href="/">Home</a></nav>
        <a class="github-link" href="${site.repository}" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </header>
    <div class="docs-layout">
      <div class="sidebar-frame">
        <button class="navigation-toggle" type="button" aria-controls="site-navigation"
          aria-expanded="true" aria-label="사이드바 접기" hidden></button>
        ${navigation(posts, topic)}
      </div>
      <main id="main-content" class="${post ? "article-main" : "overview-main"}">
        ${toc.length ? `<details class="mobile-outline"><summary>목차</summary><nav><ul>${tocLinks.map(h => `<li><a href="#${e(h.id)}">${e(h.text)}</a></li>`).join("")}</ul></nav></details>` : ""}
        ${content}
        <footer class="page-footer"><a href="${site.repository}" target="_blank" rel="noopener noreferrer">GitHub</a></footer>
      </main>
      <aside class="on-this-page" aria-label="문서 목차"><p>목차</p><nav><ul>${tocLinks.map(h => `<li><a href="#${e(h.id)}">${e(h.text)}</a></li>`).join("")}</ul></nav></aside>
    </div>
  </body></html>`;
}

export function home(posts) {
  const overviewPosts = posts.filter(post => navigationTopics.some(topic => topic.id === post.topic)).sort(newestPostsFirst);
  const content = `<div class="page-heading"><h1 id="page-title">Home</h1><span class="count">${overviewPosts.length}개</span></div>
    <div class="subject-grid">${navigationTopics.map(t => {
      const entries = overviewPosts.filter(p => p.topic === t.id);
      const selected = entries.slice(0, 3);
      return `<section class="subject" id="${t.id}"><h2><a href="${topicHref(t.id)}">${t.label}</a><span class="count">${entries.length}</span></h2>${list(selected)}<a class="all-documents" href="${topicHref(t.id)}">전체 보기</a></section>`;
    }).join("")}</div>`;
  return page({title:"Home",content,posts,toc:navigationTopics.map(t => ({id:t.id,text:t.label}))});
}

export function topicPage(posts, topic) {
  const groups = sectionsFor(posts, topic.id);
  const count = posts.filter(p => p.topic === topic.id).length;
  const content = `<nav class="breadcrumbs" aria-label="현재 위치"><a href="/">문서</a><span>/</span><span>${topic.label}</span></nav>
    <div class="page-heading"><h1 id="page-title">${topic.label}</h1><span class="count">${count}개</span></div>
    ${groups.map(([section, entries]) => section
      ? `<section class="document-section" id="${sectionId(section)}"><h2>${e(section)}<span class="count">${entries.length}</span></h2>${list(entries, true)}</section>`
      : list(entries, true)).join("")}`;
  const toc = groups.filter(([section]) => section).map(([section]) => ({id:sectionId(section),text:section}));
  return page({title:topic.label,content,posts,topic:topic.id,path:topicHref(topic.id),toc});
}

export function articlePage(posts, post, renderMarkdown) {
  const article = Article({post, posts, renderMarkdown});
  return {
    html: page({title:post.title,content:article.content,posts,topic:post.topic,post,toc:article.toc,path:postHref(post),description:post.description,hasCodeBlocks:article.hasCodeBlocks}),
    text: article.text,
  };
}

export function searchPage(posts) {
  return page({title:"검색",posts,path:"/search/",content:`<h1 id="page-title">검색</h1><p id="search-status" class="search-status" role="status" aria-live="polite">검색어를 입력하세요.</p><ol id="search-results" class="search-results"></ol>`});
}
