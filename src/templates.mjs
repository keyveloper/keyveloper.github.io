import {site, topics, postHref, topicHref, escapeHtml as e, sectionId, sectionsFor} from "./site.mjs";

const list = (posts, dates = false) => `<ul class="document-list">${posts.map(p => `<li><a href="${postHref(p)}">${e(p.title)}</a>${dates ? `<time datetime="${e(p.publishedAt)}">${e(p.publishedAt.slice(0, 10).replaceAll("-", "."))}</time>` : ""}</li>`).join("")}</ul>`;

function navigation(posts, activeTopic, activePost) {
  return `<aside class="sidebar" id="site-navigation" aria-label="문서 탐색">
    <nav aria-label="주제"><a class="nav-overview" href="/"${!activeTopic ? ' aria-current="page"' : ""}>전체 문서</a>
      <ul class="topic-navigation">${topics.map(t => `<li><a href="${topicHref(t.id)}"${activeTopic === t.id ? ' aria-current="page"' : ""}><span>${t.label}</span><span class="count">${posts.filter(p => p.topic === t.id).length}</span></a></li>`).join("")}</ul>
    </nav>
    ${activeTopic ? `<nav class="section-navigation" aria-label="주제 안의 문서">${sectionsFor(posts, activeTopic).map(([section, entries]) => `<details ${(!activePost || activePost.section === section) ? "open" : ""}><summary>${e(section)}<span class="count">${entries.length}</span></summary><ul>${entries.map(p => `<li><a href="${postHref(p)}"${p.slug === activePost?.slug ? ' aria-current="page"' : ""}>${e(p.title)}</a></li>`).join("")}</ul></details>`).join("")}</nav>` : ""}
  </aside>`;
}

export function page({title, content, posts, topic, post, toc = [], path = "/", description = ""}) {
  const tocLinks = toc.length ? toc : [{id: "page-title", text: "본문"}];
  return `<!doctype html><html lang="ko"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${e(title)} · ${site.name}</title><meta name="description" content="${e(description || title)}">
    <link rel="canonical" href="${site.url}${path}"><link rel="stylesheet" href="/assets/base.css">
    <script type="module" src="/assets/client.js"></script>
  </head><body>
    <a class="skip-link" href="#main-content">본문으로 이동</a>
    <header class="site-header">
      <a class="brand" href="/" aria-label="TOD 문서 홈"><strong>TOD</strong><span>Docs</span></a>
      <div class="header-content">
        <button class="navigation-toggle" type="button" aria-controls="site-navigation" aria-expanded="false">메뉴</button>
        <nav aria-label="상단"><a href="/">문서</a></nav>
        <form class="search-form" action="/search/" role="search"><label class="sr-only" for="site-search">문서 검색</label><input id="site-search" data-site-search type="search" name="q" placeholder="문서 검색" autocomplete="off" maxlength="200"><kbd aria-hidden="true">⌘ K</kbd></form>
        <a class="github-link" href="${site.repository}" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </header>
    <div class="docs-layout">
      ${navigation(posts, topic, post)}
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
  const preferred = ["semantic-html", "rest-api-design", "big-o", "docker-basics", "aws-eks-gitops-224126305905", "personal-agi-00-introduction"];
  const content = `<div class="page-heading"><h1 id="page-title">문서</h1><span class="count">${posts.length}개</span></div>
    <div class="subject-grid">${topics.map((t, i) => {
      const entries = posts.filter(p => p.topic === t.id);
      const first = entries.find(p => p.slug === preferred[i]) || entries[0];
      const selected = [first, ...entries.filter(p => p !== first)].slice(0, 3);
      return `<section class="subject" id="${t.id}"><h2><a href="${topicHref(t.id)}">${t.label}</a><span class="count">${entries.length}</span></h2>${list(selected)}<a class="all-documents" href="${topicHref(t.id)}">전체 보기</a></section>`;
    }).join("")}</div>`;
  return page({title:"문서",content,posts,toc:topics.map(t => ({id:t.id,text:t.label}))});
}

export function topicPage(posts, topic) {
  const groups = sectionsFor(posts, topic.id);
  const count = posts.filter(p => p.topic === topic.id).length;
  const content = `<nav class="breadcrumbs" aria-label="현재 위치"><a href="/">문서</a><span>/</span><span>${topic.label}</span></nav>
    <div class="page-heading"><h1 id="page-title">${topic.label}</h1><span class="count">${count}개</span></div>
    ${groups.map(([section, entries]) => `<section class="document-section" id="${sectionId(section)}"><h2>${e(section)}<span class="count">${entries.length}</span></h2>${list(entries, true)}</section>`).join("")}`;
  return page({title:topic.label,content,posts,topic:topic.id,path:topicHref(topic.id),toc:groups.map(([s]) => ({id:sectionId(s),text:s}))});
}

export function articlePage(posts, post, html, toc) {
  const topic = topics.find(t => t.id === post.topic);
  const siblings = posts.filter(p => p.topic === post.topic && p.section === post.section);
  const index = siblings.findIndex(p => p.slug === post.slug);
  const neighbors = [{label:"이전 글",post:siblings[index-1]},{label:"다음 글",post:siblings[index+1]}];
  const content = `<nav class="breadcrumbs" aria-label="현재 위치"><a href="/">문서</a><span>/</span><a href="${topicHref(topic.id)}">${topic.label}</a><span>/</span><a href="${topicHref(topic.id)}#${sectionId(post.section)}">${e(post.section)}</a></nav>
    <article><header class="article-heading"><h1 id="page-title">${e(post.title)}</h1><time datetime="${e(post.publishedAt)}">${e(post.publishedAt.slice(0,10).replaceAll("-","."))}</time></header><div class="prose">${html}</div></article>
    <nav class="adjacent-documents" aria-label="앞뒤 문서">${neighbors.map(n => n.post ? `<a href="${postHref(n.post)}"><span>${n.label}</span><strong>${e(n.post.title)}</strong></a>` : "<span></span>").join("")}</nav>`;
  return page({title:post.title,content,posts,topic:post.topic,post,toc,path:postHref(post),description:post.description});
}

export function searchPage(posts) {
  return page({title:"검색",posts,path:"/search/",content:`<h1 id="page-title">검색</h1><p id="search-status" class="search-status" role="status" aria-live="polite">검색어를 입력하세요.</p><ol id="search-results" class="search-results"></ol>`});
}
