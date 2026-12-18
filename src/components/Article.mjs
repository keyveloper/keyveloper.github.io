import {tagLinks, topics, postHref, topicHref, sectionId, newestPostsFirst, escapeHtml as e, naverSourceLinkLabel, naverSourceMarkdownLink} from "../site.mjs";
import {createMarkdownRenderer} from "../markdown.mjs";
import {stripLeadingNaverTitle} from "../naver-headings.mjs";

function getSourceUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {}
  return null;
}

function withoutGeneratedSourceLink(body, sourceUrl) {
  if (!sourceUrl) return body;
  const footer = naverSourceMarkdownLink(sourceUrl);
  const markdown = body.trimEnd();
  if (!markdown.endsWith(footer)) return body;
  const content = markdown.slice(0, -footer.length);
  return /\r?\n\r?\n$/.test(content) ? content.trimEnd() : body;
}

function naverBody(body, post) {
  const content = stripLeadingNaverTitle(body, post.title);
  // Only omit a leading hashtag line if every tag is already linked above.
  const lines = content.split(/\r?\n/);
  const index = lines.findIndex(line=>line.replace(/[\u200b\ufeff]/g,"").trim());
  if (index < 0 || !post.tags?.length) return content;
  const linked = new Set(post.tags.map(tag=>"#"+tag.normalize("NFC").toLowerCase()));
  const first = lines[index].replace(/[\\\u200b\ufeff]/g,"").normalize("NFC").trim().toLowerCase();
  if (!first.startsWith("#") || !first.split(/\s+/).every(tag=>linked.has(tag))) return content;
  lines.splice(index,1);
  return lines.join("\n");
}

/** Shared article view. The Markdown body is rendered through one common pipeline. */
export function Article({post, posts = [], renderMarkdown = createMarkdownRenderer(posts)}) {
  const topic = topics.find(item => item.id === post.topic);
  if (!topic) throw new Error("Unknown article topic: " + post.topic);
  const source = getSourceUrl(post.sourceUrl);
  const label = source && ["blog.naver.com", "m.blog.naver.com"].includes(source.hostname) ? naverSourceLinkLabel : "원문 보기";
  const naverImported = post.sourcePlatform === "naver-blog";
  const body = withoutGeneratedSourceLink(post.body, source?.href);
  const rendered = renderMarkdown(naverImported ? naverBody(body, post) : body, {
    sourceUrl: source?.href, naverImported,
  });
  const section = post.section || "";
  const siblings = posts.filter(item => item.topic === post.topic && (item.section || "") === section);
  if (!section) siblings.sort(newestPostsFirst);
  const index = siblings.findIndex(item => item.slug === post.slug);
  const neighbors = [
    {label: "이전 글", post: index >= 0 ? siblings[index - 1] : undefined},
    {label: "다음 글", post: index >= 0 ? siblings[index + 1] : undefined},
  ];

  const content = `<nav class="breadcrumbs" aria-label="현재 위치"><a href="/">문서</a><span>/</span><a href="${topicHref(topic.id)}">${topic.label}</a>${section && section !== topic.label ? `<span>/</span><a href="${topicHref(topic.id)}#${sectionId(section)}">${e(section)}</a>` : ""}</nav>
    <article aria-labelledby="page-title" data-component="article" data-document-slug="${e(post.slug)}">
      <header class="article-heading"><h1 id="page-title">${e(post.title)}</h1>
        <div class="article-meta"><time datetime="${e(post.publishedAt)}">${e(post.publishedAt.slice(0,10).replaceAll("-","."))}</time>
          ${source ? `<a class="article-source-link" href="${e(source.href)}">${e(label)}</a>` : ""}
        </div>
        ${post.tags?.length?`<nav class="article-tags" aria-label="게시글 태그">${tagLinks(post.tags)}</nav>`:""}
      </header>
      <div class="prose">${rendered.html}</div>
    </article>
    <nav class="adjacent-documents" aria-label="앞뒤 문서">${neighbors.map(neighbor => neighbor.post
      ? `<a href="${postHref(neighbor.post)}"><span>${neighbor.label}</span><strong>${e(neighbor.post.title)}</strong></a>`
      : "<span></span>").join("")}</nav>`;
  return {content, toc: rendered.toc, text: rendered.text, excerpt:rendered.excerpt, hasCodeBlocks: rendered.hasCodeBlocks};
}
