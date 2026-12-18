import {Article} from "./components/Article.mjs";
import {site, codeThemes, topics, postHref, topicHref, escapeHtml as e, sectionId, newestPostsFirst, tagHref, tagLinks} from "./site.mjs";

function topicNavigation(posts, active) {
  const links = [{id:"",label:"전체"},...topics].map(t => {
    const count = t.id ? posts.filter(p=>p.topic===t.id).length : posts.length;
    const href = t.id ? topicHref(t.id) : "/";
    return `<a href="${href}"${(active||"")===t.id?' aria-current="page"':""}>${e(t.label)}<span>${count}</span></a>`;
  });
  return `<nav class="topic-navigation" aria-label="대주제">${links.join("")}</nav>`;
}

export const pageSize = 15;
export const pageHref = (base, number) => number === 1 ? base : base + "page/" + number + "/";

export function createFeed(posts, topic) {
  const base = topic ? topicHref(topic.id) : "/";
  const sorted = posts.filter(p=>!topic || p.topic===topic.id).sort(newestPostsFirst);
  const sections = new Map();
  if (topic) sorted.forEach((post,index)=>{
    if (!post.section) return;
    const id = sectionId(post.section);
    if (!sections.has(id)) sections.set(id,index);
  });
  return {posts, topic, base, sorted, sections, pages:Math.max(1,Math.ceil(sorted.length/pageSize))};
}

export function postRow(post, topic, anchor) {
    const group = topics.find(t=>t.id===post.topic);
    const id = anchor ? ` id="${e(anchor)}"` : "";
    const tags = post.tags || [];
    const date = post.publishedAt.slice(0,10);
    const href = e(postHref(post));
    const image = post.coverImage ? `<a class="post-thumbnail" href="${href}" tabindex="-1" aria-hidden="true"><img src="${e(post.coverImage)}" alt="" loading="lazy" decoding="async" width="280" height="188"></a>` : "";
    const summary = post.excerpt || post.description || "";
    return `<li class="post-row"${id}>
      <div class="post-summary">
        <div class="post-labels"><a class="topic-label" href="${topicHref(group.id)}">${e(group.label)}</a>${tagLinks(tags.slice(0,2),topic?topicHref(topic.id):"/")}</div>
        <h2><a href="${href}">${e(post.title)}</a></h2>
        <div class="post-byline">${post.author?e(post.author)+" · ":""}<time datetime="${e(post.publishedAt)}">${date.replaceAll("-",".")}</time></div>
        ${summary?`<p>${e(summary)}</p>`:""}
      </div>${image}</li>`;
}

function moreLink(next) {
  return `<div class="load-more" role="status"><a data-more href="${e(next || "#")}"${next?"":" hidden"}>더 보기</a></div>`;
}

export function feedPage({posts, topic, base, sorted, sections, pages}, number = 1) {
  const start = (number-1)*pageSize;
  const rows = sorted.slice(start,start+pageSize).map((post,i)=>{
    const id = topic && post.section && sectionId(post.section);
    return postRow(post, topic, sections.get(id)===start+i ? id : "");
  });
  // Keep existing /topics/.../#section-... links valid for older sections.
  const targets = number===1 ? [...sections].filter(([,index])=>index>=pageSize).map(([id,index])=>
    `<a class="section-target" id="${e(id)}" href="${pageHref(base,1+Math.floor(index/pageSize))}#${e(id)}">해당 섹션으로 이동</a>`
  ).join("") : "";
  const title = topic ? topic.label : "최신 글";
  const content = `<section class="feed" data-base="${base}" aria-labelledby="page-title">
    <h1 id="page-title">${e(title)}</h1>
    ${topicNavigation(posts,topic?.id)}
    <div class="tag-selection" hidden><span role="status"></span><a href="${topic?topicHref(topic.id):"/"}">필터 해제</a></div>
    ${targets}
    ${number>1?`<a class="previous-page" href="${pageHref(base,number-1)}">← 이전 글 목록</a>`:""}
    <ul class="post-list">${rows.join("")}</ul>
    ${moreLink(number<pages?pageHref(base,number+1):"")}
    ${rows.length?"":'<p class="empty-state">아직 게시한 글이 없습니다.</p>'}
  </section>`;
  return page({title:number===1?title:title+" · "+number,content,posts,topic:topic?.id,path:pageHref(base,number)});
}

export function tagsPage(posts) {
  const counts = new Map();
  for (const post of [...posts].sort(newestPostsFirst)) {
    for (const tag of post.tags || []) {
      const key = tag.toLowerCase();
      if (!counts.has(key)) counts.set(key,{tag,count:0});
      counts.get(key).count++;
    }
  }
  const tags = [...counts.values()].sort((a,b)=>b.count-a.count || a.tag.localeCompare(b.tag,"ko"));
  const links = tags.map(({tag,count})=>`<a href="${e(tagHref(tag))}" data-tag="${e(tag)}">#${e(tag)} <span>${count}</span></a>`).join("");
  return page({title:"태그",posts,path:"/tags/",content:`<section class="tag-index">
    <h1 id="page-title">태그</h1>
    <input type="search" data-tag-search aria-label="태그 찾기" placeholder="태그 찾기" autocomplete="off">
    <p role="status">태그 ${tags.length}개</p><div class="tag-cloud">${links}</div></section>`});
}

export function page({title, content, posts, topic, post, toc = [], path = "/", description = "", hasCodeBlocks = false}) {
  const tocLinks = toc.length ? toc : [{id: "page-title", text: "본문"}];
  const outline = tocLinks.map(h =>
    `<li${h.level ? ` data-level="${e(h.level)}"` : ""}><a href="#${e(h.id)}">${e(h.text)}</a></li>`
  ).join("");
  return `<!doctype html><html lang="ko"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${e(title)} · ${site.name}</title><meta name="description" content="${e(description || title)}">
    ${post?.coverImage?`<meta property="og:image" content="${e(new URL(post.coverImage,site.url).href)}"><meta name="twitter:card" content="summary_large_image">`:""}
    <link rel="canonical" href="${site.url}${path}"><link rel="stylesheet" href="/assets/base.css">
    ${hasCodeBlocks ? `<link rel="stylesheet" href="/assets/code-themes/${codeThemes[0].id}.css" data-code-theme-style>` : ""}
    <script type="module" src="/assets/client.js"></script>
  </head><body>
    <a class="skip-link" href="#main-content">본문으로 이동</a>
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="/" aria-label="TOD Docs 홈"><strong>TOD</strong><span>Docs</span></a>
        <nav aria-label="상단"><a href="/">최신 글</a><a href="/tags/"${path==="/tags/"?' aria-current="page"':""}>태그</a></nav>
        <form class="search-form" action="/search/" role="search">
          <input id="site-search" aria-label="게시글 검색" data-site-search type="search" name="q" placeholder="게시글 검색" autocomplete="off" maxlength="200"><kbd aria-hidden="true">Ctrl K</kbd>
        </form>
        <a class="github-link" href="${site.repository}">GitHub</a>
      </div>
    </header>
    ${post?topicNavigation(posts,topic):""}
    <div class="${post?"article-layout":"overview-layout"}">
      <main id="main-content" class="${post ? "article-main" : "overview-main"}">
        ${toc.length ? `<details class="mobile-outline"><summary>목차</summary><nav><ul>${outline}</ul></nav></details>` : ""}
        ${content}
        <footer class="page-footer"><a href="/">TOD Docs</a><a href="#page-title">맨 위로 ↑</a></footer>
      </main>
      ${toc.length?`<aside class="on-this-page" aria-label="문서 목차"><p>목차</p><nav><ul>${outline}</ul></nav></aside>`:""}
    </div>
  </body></html>`;
}

export function home(posts) {
  return feedPage(createFeed(posts));
}

export function topicPage(posts,topic) {
  return feedPage(createFeed(posts,topic));
}

export function articlePage(posts, post, renderMarkdown) {
  const article = Article({post, posts, renderMarkdown});
  return {
    html: page({title:post.title,content:article.content,posts,topic:post.topic,post,toc:article.toc,path:postHref(post),description:post.description,hasCodeBlocks:article.hasCodeBlocks}),
    text: article.text, excerpt:article.excerpt,
  };
}

export function searchPage(posts, version) {
  return page({title:"검색",posts,path:"/search/",content:`<h1 id="page-title">검색</h1><p id="search-status" class="search-status" role="status" aria-live="polite">검색어를 입력하세요.</p><ol id="search-results" class="search-results" data-limit="${pageSize}" data-version="${e(version)}"></ol>${moreLink()}`});
}
