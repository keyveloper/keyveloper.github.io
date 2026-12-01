import {topics, postHref, topicHref, sectionId, escapeHtml as e} from "../site.mjs";
import {createMarkdownRenderer} from "../markdown.mjs";

/** Shared article view. The Markdown body is rendered through one common pipeline. */
export function Article({post, posts = [], renderMarkdown = createMarkdownRenderer(posts)}) {
  const topic = topics.find(item => item.id === post.topic);
  if (!topic) throw new Error("Unknown article topic: " + post.topic);
  const rendered = renderMarkdown(post.body);
  const siblings = posts.filter(item => item.topic === post.topic && item.section === post.section);
  const index = siblings.findIndex(item => item.slug === post.slug);
  const neighbors = [
    {label: "이전 글", post: index >= 0 ? siblings[index - 1] : undefined},
    {label: "다음 글", post: index >= 0 ? siblings[index + 1] : undefined},
  ];

  const content = `<nav class="breadcrumbs" aria-label="현재 위치"><a href="/">문서</a><span>/</span><a href="${topicHref(topic.id)}">${topic.label}</a><span>/</span><a href="${topicHref(topic.id)}#${sectionId(post.section)}">${e(post.section)}</a></nav>
    <article aria-labelledby="page-title" data-component="article" data-document-slug="${e(post.slug)}">
      <header class="article-heading"><h1 id="page-title">${e(post.title)}</h1><time datetime="${e(post.publishedAt)}">${e(post.publishedAt.slice(0,10).replaceAll("-","."))}</time></header>
      <div class="prose">${rendered.html}</div>
    </article>
    <nav class="adjacent-documents" aria-label="앞뒤 문서">${neighbors.map(neighbor => neighbor.post
      ? `<a href="${postHref(neighbor.post)}"><span>${neighbor.label}</span><strong>${e(neighbor.post.title)}</strong></a>`
      : "<span></span>").join("")}</nav>`;
  return {content, toc: rendered.toc, text: rendered.text};
}
