import {createHash, randomUUID} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {Article} from "../src/components/Article.mjs";
import {createMarkdownRenderer} from "../src/markdown.mjs";
import {postMetadata} from "./post-metadata.mjs";
import {cleanTags, newestPostsFirst, postHref, topics, topicTutorials} from "../src/site.mjs";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const revisionFor = raw => createHash("sha256").update(raw).digest("hex");
const isoKorea = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0,19) + "+09:00";

export class EditorError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function plainDate(post) {
  return post.publishedAt instanceof Date ? post.publishedAt.toISOString() : post.publishedAt;
}

function postFields(post) {
  return {
    slug:post.slug,
    title:post.title,
    topic:post.topic,
    section:post.section || "",
    tags:post.tags || [],
    draft:Boolean(post.draft),
    publishedAt:plainDate(post),
    href:postHref(post),
  };
}

function readFields(input) {
  if (!input || typeof input.title !== "string" || typeof input.body !== "string" ||
      typeof input.topic !== "string" || typeof input.section !== "string" || typeof input.draft !== "boolean") {
    throw new EditorError(400, "제목, 카테고리, 본문과 공개 상태를 확인하세요.");
  }
  const title = input.title.trim();
  const section = input.section.trim();
  if (!title || title.length > 240 || /[\r\n]/.test(title)) throw new EditorError(400, "제목은 한 줄에 1~240자로 입력하세요.");
  if (!Object.hasOwn(topicTutorials, input.topic)) throw new EditorError(400, "카테고리를 선택하세요.");
  if (section.length > 100 || /[\r\n]/.test(section) || (input.topic === "devops" && section)) {
    throw new EditorError(400, "선택한 하위 카테고리를 확인하세요.");
  }
  if (!input.draft && !input.body.trim()) throw new EditorError(400, "공개할 글에는 본문이 필요합니다.");
  const fields = {title, body:input.body, topic:input.topic, section, draft:input.draft};
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) || input.tags.some(tag => typeof tag !== "string" || /[,\r\n]/.test(tag))) {
      throw new EditorError(400, "태그는 쉼표로 구분한 한 줄로 입력하세요.");
    }
    fields.tags = cleanTags(input.tags);
  }
  return fields;
}

function makeSlug(title) {
  const words = title.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0,64).replace(/^-|-$/g, "");
  return (words || "post") + "-" + randomUUID().slice(0,8);
}

export function createPostEditor(directory, rebuild) {
  function fileFor(slug) {
    if (typeof slug !== "string" || !slugPattern.test(slug) || slug.length > 200) {
      throw new EditorError(404, "글을 찾을 수 없습니다.");
    }
    return path.join(directory, slug + ".md");
  }

  async function read(slug) {
    const file = fileFor(slug);
    try {
      if (!(await fs.lstat(file)).isFile()) throw new EditorError(404, "글을 찾을 수 없습니다.");
      const raw = await fs.readFile(file, "utf8");
      const {data, content} = matter(raw);
      if (data.slug !== slug || !data.topic || !data.title) throw new EditorError(404, "글을 찾을 수 없습니다.");
      return {data:postMetadata(data), body:content, revision:revisionFor(raw)};
    } catch (error) {
      if (error.code === "ENOENT") throw new EditorError(404, "글을 찾을 수 없습니다.");
      throw error;
    }
  }

  async function allPosts() {
    const files = await fs.readdir(directory, {withFileTypes:true});
    const slugs = files.filter(file => file.isFile() && file.name.endsWith(".md")).map(file => file.name.slice(0,-3));
    const posts = await Promise.all(slugs.filter(slug => slugPattern.test(slug)).map(async slug => {
      try {
        return (await read(slug)).data;
      } catch (error) {
        if (error instanceof EditorError && error.status === 404) return null;
        throw error;
      }
    }));
    return posts.filter(Boolean);
  }

  async function list() {
    const posts = (await allPosts()).map(postFields).sort(newestPostsFirst);
    return {
      posts,
      topics:topics.map(topic => ({
        ...topic,
        sections:[...new Set(posts.filter(post => post.topic === topic.id && post.section).map(post => post.section))]
          .sort((a,b) => a.localeCompare(b,"ko")),
      })),
    };
  }

  async function get(slug) {
    const {data, body, revision} = await read(slug);
    return {...postFields(data), body, revision};
  }

  async function preview(input) {
    const fields = readFields(input);
    const original = input.slug ? (await read(input.slug)).data : {};
    const posts = (await allPosts()).filter(post => !post.draft);
    const post = {...original, ...fields, slug:original.slug || "preview", publishedAt:plainDate(original) || isoKorea()};
    const {content} = Article({post, posts, renderMarkdown:createMarkdownRenderer(posts)});
    return {html:content};
  }

  let pendingSave = Promise.resolve();
  function save(input, slug) {
    const operation = pendingSave.then(async () => {
      const fields = readFields(input);
      const original = slug ? await read(slug) : null;
      if (original && input.revision !== original.revision) {
        throw new EditorError(409, "다른 곳에서 변경된 글입니다. 작성 내용을 복사한 뒤 글을 다시 여세요.");
      }

      const timestamp = isoKorea();
      const previous = original?.data;
      if (!slug) slug = makeSlug(fields.title);
      const data = previous ? {...previous} : {
        slug, title:fields.title, topic:fields.topic, tutorial:topicTutorials[fields.topic],
        author:"공부기록", tags:[], publishedAt:timestamp,
      };
      if (previous && previous.topic !== fields.topic) {
        data.permalink = postHref(previous);
        data.tutorial = topicTutorials[fields.topic];
      }
      Object.assign(data, {title:fields.title, topic:fields.topic, draft:fields.draft, updatedAt:timestamp});
      if (fields.tags !== undefined) data.tags = fields.tags;
      if (fields.section) data.section = fields.section;
      else delete data.section;

      const body = original && original.body.replace(/\r\n/g,"\n") === fields.body ? original.body : fields.body;
      const raw = matter.stringify("", data).trimEnd() + "\n" + body;
      const target = fileFor(slug);
      const temporary = target + "." + randomUUID() + ".tmp";
      try {
        await fs.writeFile(temporary, raw, {flag:"wx"});
        if (original) {
          if ((await read(slug)).revision !== original.revision) {
            throw new EditorError(409, "저장 중 글이 변경되었습니다. 작성 내용을 복사한 뒤 글을 다시 여세요.");
          }
          await fs.rename(temporary,target);
        } else {
          const {COPYFILE_EXCL} = fs.constants;
          await fs.copyFile(temporary,target,COPYFILE_EXCL);
        }
      } finally {
        await fs.rm(temporary,{force:true});
      }

      let built = true;
      try {
        await rebuild();
      } catch (error) {
        built = false;
        console.error("Editor build failed:", error.message);
      }
      return {post:{...postFields(data), body, revision:revisionFor(raw)}, built};
    });
    pendingSave = operation.catch(() => {});
    return operation;
  }

  return {list,get,preview,save};
}
