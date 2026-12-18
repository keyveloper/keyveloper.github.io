const byId = id => document.getElementById(id);
const status = byId("editor-status");
const locked = byId("locked");
const workspace = byId("workspace");
const logout = byId("logout");
const list = byId("post-list");
const search = byId("post-search");
const newPost = byId("new-post");
const form = byId("post-form");
const fields = byId("fields");
const title = byId("post-title");
const tags = byId("post-tags");
const topic = byId("topic");
const section = byId("section");
const markdown = byId("markdown");
const draft = byId("draft");
const preview = byId("preview");
const previewButton = byId("preview-button");
const openPost = byId("open-post");

const sessionKey = "tod-editor-session";
let posts = [], topics = [], current, dirty = false, busy = false;

function report(message, error = false) {
  status.textContent = message;
  status.toggleAttribute("data-error",error);
}

async function api(path, payload) {
  const headers = new Headers();
  const session = sessionStorage.getItem(sessionKey);
  if (session) headers.set("Authorization","Bearer " + session);
  if (payload !== undefined) headers.set("Content-Type","application/json");
  const options = payload === undefined ? {headers} : {method:"POST", headers, body:JSON.stringify(payload)};
  const response = await fetch("/editor/api/" + path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function setLocked(value) {
  locked.hidden = !value;
  workspace.hidden = value;
  logout.hidden = value;
}

function setBusy(value) {
  busy = value;
  fields.disabled = value;
  newPost.disabled = value;
  logout.disabled = value;
  list.querySelectorAll("button").forEach(button => { button.disabled = value; });
}

function renderList() {
  const term = search.value.trim().toLocaleLowerCase();
  const fragment = document.createDocumentFragment();
  for (const post of posts) {
    const name = topics.find(item => item.id === post.topic)?.label || post.topic;
    if (![post.title, name, post.section, ...post.tags].join(" ").toLocaleLowerCase().includes(term)) continue;
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = busy;
    if (current?.slug === post.slug) button.setAttribute("aria-current","true");
    button.textContent = post.title;
    const detail = document.createElement("small");
    detail.textContent = [name, post.section, post.draft ? "초안" : post.publishedAt?.slice(0,10)].filter(Boolean).join(" · ");
    button.append(detail);
    button.addEventListener("click", () => loadPost(post.slug));
    row.append(button);
    fragment.append(row);
  }
  if (!fragment.childNodes.length) {
    const empty = document.createElement("li");
    empty.textContent = "표시할 글이 없습니다.";
    fragment.append(empty);
  }
  list.replaceChildren(fragment);
}

function renderSections(selected = "") {
  const choices = topics.find(item => item.id === topic.value)?.sections || [];
  section.replaceChildren(new Option("없음",""),...choices.map(name => new Option(name,name)));
  section.value = selected;
  section.disabled = choices.length === 0;
}

async function refreshList() {
  ({posts,topics} = await api("posts"));
  renderList();
}

function fill(post) {
  current = post;
  title.value = post?.title || "";
  tags.value = (post?.tags || []).join(", ");
  topic.replaceChildren(...topics.map(item => new Option(item.label,item.id)));
  topic.value = post?.topic || "devops";
  renderSections(post?.section);
  markdown.value = post?.body || "";
  draft.checked = post?.draft ?? true;
  openPost.hidden = !post || post.draft;
  if (post && !post.draft) openPost.href = post.href;
  preview.replaceChildren();
  dirty = false;
  renderList();
}

function canLeave() {
  return !dirty || confirm("저장하지 않은 변경을 버릴까요?");
}

async function loadPost(slug) {
  if (busy || current?.slug === slug || !canLeave()) return;
  setBusy(true);
  try {
    fill(await api("posts/" + slug));
    report("");
  } catch (error) {
    report(error.message,true);
  } finally {
    setBusy(false);
  }
}

function values() {
  return {
    title:title.value, tags:tags.value.split(","), topic:topic.value, section:section.value, body:markdown.value, draft:draft.checked,
    slug:current?.slug, revision:current?.revision,
  };
}

search.addEventListener("input",renderList);
newPost.addEventListener("click",() => {
  if (busy || !canLeave()) return;
  fill();
  title.focus();
  report("");
});
topic.addEventListener("change",() => renderSections());
form.addEventListener("input",() => { dirty = true; });
form.addEventListener("change",() => { dirty = true; });
window.addEventListener("beforeunload",event => {
  if (dirty) event.preventDefault();
});

previewButton.addEventListener("click",async () => {
  if (busy) return;
  setBusy(true);
  try {
    const input = values();
    const {html} = await api("preview",{...input, title:input.title.trim() || "제목 없음", draft:true});
    preview.innerHTML = html;
    report("");
  } catch (error) {
    report(error.message,true);
  } finally {
    setBusy(false);
  }
});

form.addEventListener("submit",async event => {
  event.preventDefault();
  if (busy) return;
  const input = values();
  setBusy(true);
  report("Markdown을 저장하고 로컬 블로그를 갱신하는 중입니다.");
  try {
    const endpoint = current ? "posts/" + current.slug : "posts";
    const {post,built} = await api(endpoint,input);
    current = post;
    dirty = false;
    preview.replaceChildren();
    openPost.hidden = post.draft || !built;
    if (!openPost.hidden) openPost.href = post.href;
    try {
      await refreshList();
    } catch (error) {
      report("Markdown은 저장되었습니다. 글 목록을 갱신하지 못했습니다. " + error.message,true);
      return;
    }
    report(built ? (post.draft ? "초안을 저장했습니다." : "저장하고 로컬 블로그를 갱신했습니다.")
      : "Markdown은 저장되었습니다. 로컬 빌드를 다시 실행해야 합니다.", !built);
  } catch (error) {
    report(error.message,true);
  } finally {
    setBusy(false);
  }
});

logout.addEventListener("click",async () => {
  if (busy || !canLeave()) return;
  setBusy(true);
  try {
    await api("logout",{});
    sessionStorage.removeItem(sessionKey);
    posts = [];
    topics = [];
    fill();
    setLocked(true);
    report("편집기를 잠갔습니다.");
  } catch (error) {
    report(error.message,true);
  } finally {
    setBusy(false);
  }
});

try {
  const ticket = location.hash.slice(1);
  if (ticket) {
    history.replaceState(null,"",location.pathname);
    const {session} = await api("session",{ticket});
    sessionStorage.setItem(sessionKey,session);
  }
  await refreshList();
  fill();
  setLocked(false);
} catch (error) {
  setLocked(true);
  if (!location.hash) report(error.message,true);
}
