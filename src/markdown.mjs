import MarkdownIt from "markdown-it";
import {naverQuoteBar, numberedHeadingLevel} from "./naver-headings.mjs";
import hljs from "highlight.js";
import {codeThemes, postHref, site} from "./site.mjs";

function isCodeBlock(token) {
  return token.type === "fence" || token.type === "code_block";
}

function inlineText(token) {
  if (["text", "code_inline"].includes(token.type)) return token.content;
  if (["softbreak", "hardbreak"].includes(token.type)) return " ";
  return (token.children || []).map(inlineText).join("");
}

function repairSpacedStrong(token) {
  if (token.type !== "text" || !token.content.includes("**")) return [token];
  const matches = [...token.content.matchAll(/(?<!\*)\*\*(?!\*)([^*\r\n]+)\*\*(?!\*)/g)]
    .filter(match => match[1].trim() && match[1] !== match[1].trim());
  if (!matches.length) return [token];

  const parts = [];
  function appendText(content) {
    if (!content) return;
    const text = new token.constructor("text", "", 0);
    text.content = content;
    parts.push(text);
  }

  let offset = 0;
  for (const match of matches) {
    const value = match[1];
    appendText(token.content.slice(offset, match.index) + value.slice(0, value.length - value.trimStart().length));
    parts.push(new token.constructor("strong_open", "strong", 1));
    appendText(value.trim());
    parts.push(new token.constructor("strong_close", "strong", -1));
    appendText(value.slice(value.trimEnd().length));
    offset = match.index + match[0].length;
  }
  appendText(token.content.slice(offset));
  return parts;
}

function setNaverHeading(opening, inline, closing, level) {
  opening.type = "heading_open";
  closing.type = "heading_close";
  opening.tag = closing.tag = "h" + level;
  opening.markup = closing.markup = "#".repeat(level);
  opening.hidden = closing.hidden = false;
  const first = inline.children.find(child => child.type === "text" && child.content);
  if (first) first.content = first.content.replace(naverQuoteBar, "");
}

function promoteNaverQuote(tokens,index,removed) {
  let start = index + 1;
  while (tokens[start]?.type === "blockquote_open") start++;
  // Markdown parses "> 0. 개요" as a one-item ordered list. Only unwrap
  // that exact shape, keeping genuine lists with siblings or sublists intact.
  const list = tokens[start];
  const numbered = list?.type === "ordered_list_open" && list.markup === "." &&
    tokens[start + 5]?.type === "list_item_close" && tokens[start + 6]?.type === "ordered_list_close";
  const title = numbered ? start + 2 : start;
  const opening = tokens[title];
  const inline = tokens[title + 1];
  const closing = tokens[title + 2];
  if (opening?.type !== "paragraph_open" && opening?.type !== "heading_open") return;
  if (inline?.type !== "inline" || !inline.children?.some(child =>
    ["text", "code_inline"].includes(child.type) && child.content.replace(/\u200b/g,"").trim())) return;
  const level = tokens[index].level;
  const end = tokens.findIndex((token,position) => position > index && token.type === "blockquote_close" && token.level === level);
  if (end < 0) return;
  if (numbered && !removed.has(start)) {
    const prefix = new inline.constructor("text", "", 0);
    prefix.content = tokens[start + 1].info + ". ";
    inline.children.unshift(prefix);
    removed.add(start).add(start + 1).add(start + 5).add(start + 6);
  }
  setNaverHeading(opening, inline, closing, numbered ? 2 : numberedHeadingLevel(inline.content,{explicitHeading:true}) || 2);
  removed.add(index).add(end);
}

function repairNaverMarkup(tokens) {
  const bulletLevels = new Set();
  const removed = new Set();
  for (const [index, token] of tokens.entries()) {
    if (token.type === "inline" && !/\\\*|&(?:ast|#0*42|#x0*2a);/i.test(token.content)) {
      token.children = token.children.flatMap(repairSpacedStrong);
      if (tokens[index - 1]?.type === "heading_open") {
        // Older exports contain an empty bold span next to the heading.
        for (const part of token.children) {
          if (part.type === "text") part.content = part.content.replace(/(?:\*{4})?[\u200b\ufeff]+/g,"");
        }
        const last = token.children.at(-1);
        if (last?.type === "text") last.content = last.content.trimEnd();
      }
    }
    if (token.type === "blockquote_open") promoteNaverQuote(tokens,index,removed);
    if (token.level === 0 && (token.type === "paragraph_open" || token.type === "heading_open")) {
      const inline = tokens[index + 1];
      if (token.type === "paragraph_open" && /^(?:\*\*)?[\s\u200b\ufeff]+(?:\*\*)?$/.test(inline.content)) {
        removed.add(index).add(index + 1).add(index + 2);
        continue;
      }
      const level = numberedHeadingLevel(inline.content,{explicitHeading:token.type === "heading_open"}) || (token.tag === "h1" ? 2 : 0);
      if (level) setNaverHeading(token, inline, tokens[index + 2], level);
    }
    if (token.type === "bullet_list_open") bulletLevels.add(token.level);
    if (token.type === "bullet_list_close") bulletLevels.delete(token.level);
    const child = tokens[index + 1];
    if (token.type !== "list_item_open" || !bulletLevels.has(token.level - 1) || child?.type !== "bullet_list_open") continue;

    const end = tokens.findIndex((current, position) =>
      position > index + 1 && current.type === "bullet_list_close" && current.level === child.level);
    if (end > index && tokens[end + 1]?.type === "list_item_close") {
      // SmartEditor can wrap a nested bullet list in an item without any text.
      for (const position of [index, index + 1, end, end + 1]) removed.add(position);
    }
  }
  return tokens.filter((_, index) => !removed.has(index));
}

export function createMarkdownRenderer(posts = []) {
  const sourceIds = new Map(posts.filter(post => post.sourceId).map(post => [String(post.sourceId), post]));
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const markdown = new MarkdownIt({html: false, linkify: true, typographer: false});
  const themeButtons = codeThemes.map((theme,index) =>
    `<button type="button" class="code-theme-dot" data-code-theme-option="${theme.id}" title="${theme.label}" aria-label="${theme.label} 테마" aria-pressed="${index === 0}"></button>`
  ).join("");

  function codeBlock(tokens, index) {
    const token = tokens[index];
    const hint = token.info.trim().split(/\s+/)[0].toLowerCase();
    const language = /^[a-z0-9][a-z0-9#+._-]{0,39}$/.test(hint) ? hint : "";
    const syntax = language === "vue" ? "xml" : language;
    const value = syntax && hljs.getLanguage(syntax)
      ? hljs.highlight(token.content, {language:syntax, ignoreIllegals:true}).value
      : markdown.utils.escapeHtml(token.content);
    const languageClass = language ? " language-" + markdown.utils.escapeHtml(language) : "";
    const label = language ? markdown.utils.escapeHtml(language.toUpperCase()) : "코드";
    return `<div class="code-block">
      <div class="code-toolbar"><span class="code-language">${label}</span>
        <span class="code-copy-controls"><span class="code-copy-status" role="status" data-code-copy-status></span>
          <span class="code-theme-buttons" role="group" aria-label="코드 테마" data-code-theme-buttons hidden>${themeButtons}</span>
          <button type="button" class="code-copy" data-code-copy aria-label="코드 복사" title="코드 복사" hidden><span class="code-copy-icon" aria-hidden="true"></span></button>
        </span>
      </div>
      <pre tabindex="0"><code class="hljs${languageClass}">${value}</code></pre>
    </div>\n`;
  }
  markdown.renderer.rules.fence = codeBlock;
  markdown.renderer.rules.code_block = codeBlock;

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
    if (href && href !== env.sourceUrl) tokens[index].attrSet("href", rewriteLink(href));
    return linkOpen(tokens, index, options, env, renderer);
  };
  const image = markdown.renderer.rules.image;
  markdown.renderer.rules.image = (tokens, index, options, env, renderer) => {
    tokens[index].attrSet("loading", "lazy");
    tokens[index].attrSet("decoding", "async");
    return image(tokens, index, options, env, renderer);
  };

  return function renderMarkdown(source, {sourceUrl, naverImported = false} = {}) {
    if (typeof source !== "string") throw new TypeError("Markdown source must be a string");
    const env = {sourceUrl: sourceUrl ? markdown.normalizeLink(sourceUrl) : undefined};
    const parsed = markdown.parse(source, env);
    const tokens = naverImported ? repairNaverMarkup(parsed) : parsed;
    const toc = [];
    const ids = new Set(["page-title"]);
    for (let index = 0; index < tokens.length; index++) {
      if (tokens[index].type !== "heading_open") continue;
      const text = inlineText(tokens[index + 1]).trim();
      const base = text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "heading";
      let id = base, suffix = 2;
      while (ids.has(id)) id = base + "-" + suffix++;
      ids.add(id);
      tokens[index].attrSet("id", id);
      const level = Number(tokens[index].tag.slice(1));
      if (level === 2 || level === 3 || (naverImported && level === 4)) {
        toc.push(naverImported && level > 2 ? {id, text, level} : {id, text});
      }
    }
    const text = tokens.map(token =>
      token.type === "inline" ? inlineText(token) :
      isCodeBlock(token) ? token.content : ""
    ).filter(Boolean).join(" ").replace(/\s+/g, " ");
    const excerpt = tokens.filter((token,index)=>token.type==="inline" && tokens[index-1]?.type==="paragraph_open")
      .map(token=>inlineText(token).replace(/[\u200b\ufeff]/g,"").trim())
      .filter(value=>value && !value.startsWith("#") && !/^\\+$/.test(value))
      .join(" ").replace(/\s+/g," ").slice(0,260);
    return {html: markdown.renderer.render(tokens, markdown.options, env), toc, text, excerpt, hasCodeBlocks:tokens.some(isCodeBlock)};
  };
}
