import MarkdownIt from "markdown-it";
import {postHref, site} from "./site.mjs";

function inlineText(token) {
  if (["text", "code_inline"].includes(token.type)) return token.content;
  if (["softbreak", "hardbreak"].includes(token.type)) return " ";
  return (token.children || []).map(inlineText).join("");
}

export function createMarkdownRenderer(posts = []) {
  const sourceIds = new Map(posts.filter(post => post.sourceId).map(post => [String(post.sourceId), post]));
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const markdown = new MarkdownIt({html: false, linkify: true, typographer: false});

  function rewriteLink(href) {
    try {
      const url = new URL(href, site.url);
      if (["blog.naver.com", "m.blog.naver.com"].includes(url.hostname)) {
        const id = /\/jword_\/(\d+)/.exec(url.pathname)?.[1];
        if (id && sourceIds.has(id)) return postHref(sourceIds.get(id));
      }
      if (["tod.is-a.dev", "tod-wiki.vercel.app"].includes(url.hostname)) {
        const slug = url.pathname.split("/").filter(Boolean).at(-1);
        if (bySlug.has(slug)) return postHref(bySlug.get(slug)) + url.hash;
      }
    } catch {}
    return href;
  }

  const linkOpen = markdown.renderer.rules.link_open || ((tokens, index, options, env, renderer) => renderer.renderToken(tokens, index, options));
  markdown.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
    const href = tokens[index].attrGet("href");
    if (href) tokens[index].attrSet("href", rewriteLink(href));
    return linkOpen(tokens, index, options, env, renderer);
  };
  const image = markdown.renderer.rules.image;
  markdown.renderer.rules.image = (tokens, index, options, env, renderer) => {
    tokens[index].attrSet("loading", "lazy");
    tokens[index].attrSet("decoding", "async");
    return image(tokens, index, options, env, renderer);
  };

  return function renderMarkdown(source) {
    if (typeof source !== "string") throw new TypeError("Markdown source must be a string");
    const tokens = markdown.parse(source, {});
    const toc = [];
    const ids = new Set(["page-title"]);
    for (let index = 0; index < tokens.length; index++) {
      if (tokens[index].type !== "heading_open") continue;
      const text = inlineText(tokens[index + 1]);
      const base = text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "heading";
      let id = base, suffix = 2;
      while (ids.has(id)) id = base + "-" + suffix++;
      ids.add(id);
      tokens[index].attrSet("id", id);
      if (["h2", "h3"].includes(tokens[index].tag)) toc.push({id, text});
    }
    const text = tokens.map(token =>
      token.type === "inline" ? inlineText(token) :
      ["fence", "code_block"].includes(token.type) ? token.content : ""
    ).filter(Boolean).join(" ").replace(/\s+/g, " ");
    return {html: markdown.renderer.render(tokens, markdown.options, {}), toc, text};
  };
}
