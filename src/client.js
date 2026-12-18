const field=document.querySelector("[data-site-search]");
const query=(new URLSearchParams(location.search).get("q")||"").trim().slice(0,200);
if(field && location.pathname==="/search/")field.value=query;

document.addEventListener("keydown",event=>{
  if (field && (event.metaKey || event.ctrlKey) && event.key.toLowerCase()==="k") {
    event.preventDefault();
    field.focus();
    field.select();
  }
});

const tagSearch=document.querySelector("[data-tag-search]");
if(tagSearch){
  const links=[...document.querySelectorAll("[data-tag]")];
  const count=document.querySelector(".tag-index [role=status]");
  tagSearch.addEventListener("input",()=>{
    const term=tagSearch.value.trim().replace(/^#/,"").normalize("NFC").toLowerCase();
    let total=0;
    for(const link of links){
      link.hidden=!link.dataset.tag.toLowerCase().includes(term);
      if(!link.hidden)total++;
    }
    count.textContent=total?"태그 "+total+"개":"일치하는 태그가 없습니다.";
  });
}

async function fetchData(path,html=false) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("Cannot load " + path);
  return html ? response.text() : response.json();
}

function markup(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}

// Only one batch may be in flight. A failed request leaves the cursor in
// place and requires a manual retry, even if the sentinel is still visible.
function progressiveList(list, readNext, initial=false) {
  const link = document.querySelector("[data-more]");
  if (!initial && link.hidden) return;
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries=>{
    if (entries.some(entry=>entry.isIntersecting)) load();
  },{rootMargin:"0px 0px 500px 0px"}) : null;
  let loading = false, done = false;
  const back = performance.getEntriesByType("navigation")[0]?.type==="back_forward";
  let restore = back && history.state?.feed;
  window.addEventListener("pagehide",()=>{
    const index = [...list.children].findIndex(row=>row.getBoundingClientRect().bottom>0);
    const offset = list.children[index]?.getBoundingClientRect().top;
    history.replaceState({...history.state,feed:{count:list.childElementCount,y:scrollY,index,offset}},"");
  });

  function restorePosition() {
    if (!restore) return;
    const row = list.children[restore.index];
    scrollTo(0,restore.y);
    if (row) scrollBy(0,row.getBoundingClientRect().top - restore.offset);
    restore = null;
  }

  async function load(manual=false) {
    if (loading || done) return;
    loading = true;
    observer?.disconnect();
    link.hidden = false;
    link.textContent = "불러오는 중…";
    link.setAttribute("aria-disabled","true");
    list.setAttribute("aria-busy","true");
    const previous = list.lastElementChild;
    try {
      do {
        const {fragment,more} = await readNext();
        list.append(fragment);
        done = !more;
      } while (!done && restore && list.childElementCount<restore.count);
      restorePosition();
      if (manual) {
        const added = previous ? previous.nextElementSibling : list.firstElementChild;
        added?.querySelector("h2 a, :scope > a")?.focus({preventScroll:true});
      }
      link.hidden = done;
      link.textContent = "더 보기";
      if (!done) observer?.observe(link);
    } catch {
      link.textContent = "불러오지 못했습니다. 다시 시도";
      const status = document.getElementById("search-status");
      if (status && !list.childElementCount) status.textContent = "검색을 불러오지 못했습니다.";
    } finally {
      list.removeAttribute("aria-busy");
      link.removeAttribute("aria-disabled");
      loading = false;
    }
  }
  link.addEventListener("click",event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    load(true);
  });
  if (initial || (restore && restore.count>list.childElementCount)) {
    load();
  } else {
    restorePosition();
    observer?.observe(link);
  }
}

function startFeed(feed) {
  const list = feed.querySelector(".post-list");
  const link = feed.querySelector("[data-more]");
  const tag = new URLSearchParams(location.search).get("tag")?.normalize("NFC").trim();
  if (tag) {
    const selection = feed.querySelector(".tag-selection");
    const status = selection.querySelector("span");
    selection.hidden = false;
    status.textContent = "#"+tag;
    document.title = "#"+tag+" · "+document.title;
    list.replaceChildren();
    feed.querySelector(".previous-page")?.remove();
    feed.querySelector(".empty-state")?.remove();
    link.href = "#";
    let info, index = 0;
    progressiveList(list,async()=>{
      if (!info) {
        const directory = await fetchData(feed.dataset.base+"tag-pages.json");
        const key = tag.toLowerCase();
        info = Object.hasOwn(directory,key) ? directory[key] : {count:0,chunks:[]};
        status.textContent = "#"+tag+" · "+(info.count?info.count+"개":"게시글이 없습니다.");
      }
      if (!info.count) return {fragment:new DocumentFragment(),more:false};
      const fragment = markup(await fetchData("/batches/tags/"+info.chunks[index]+".json"));
      index++;
      return {fragment,more:index<info.chunks.length};
    },true);
    return;
  }

  const followSection = ()=>{
    const target = [...feed.querySelectorAll(".section-target")].find(link=>link.hash===location.hash);
    if (target) location.replace(target.href);
  };
  followSection();
  window.addEventListener("hashchange",followSection);
  progressiveList(list,async()=>{
    const doc = markup(await fetchData(link.href,true));
    const rows = doc.querySelector(".post-list");
    const next = doc.querySelector("[data-more]");
    if (!rows?.childElementCount || !next) throw new Error("Invalid feed page");
    const fragment = new DocumentFragment();
    for (const row of [...rows.children]) {
      if (row.id) document.getElementById(row.id)?.closest(".section-target")?.remove();
      fragment.append(row);
    }
    link.href = next.getAttribute("href");
    return {fragment,more:!next.hidden};
  });
}

const feed = document.querySelector(".feed");
if (feed) {
  feed.addEventListener("error",event=>{
    if (event.target.matches(".post-thumbnail img")) event.target.parentElement.hidden = true;
  },true);
  for (const img of feed.querySelectorAll(".post-thumbnail img")) {
    if (img.complete && !img.naturalWidth) img.parentElement.hidden = true;
  }
  startFeed(feed);
}

const codeThemeButtons = [...document.querySelectorAll("[data-code-theme-option]")];
const codeThemeStyle = document.querySelector("[data-code-theme-style]");
const codeThemeKey = "tod-code-theme";

if (codeThemeButtons.length && codeThemeStyle) {
  const availableThemes = new Set(codeThemeButtons.map(button => button.dataset.codeThemeOption));
  const setTheme = theme => {
    if (!availableThemes.has(theme)) return;
    document.documentElement.dataset.codeTheme = theme;
    const href = "/assets/code-themes/" + theme + ".css";
    if (codeThemeStyle.getAttribute("href") !== href) codeThemeStyle.setAttribute("href", href);
    for (const button of codeThemeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.codeThemeOption === theme));
    }
  };
  try { setTheme(localStorage.getItem(codeThemeKey)); } catch {}
  for (const group of document.querySelectorAll("[data-code-theme-buttons]")) group.hidden = false;
  for (const button of codeThemeButtons) {
    button.addEventListener("click", () => {
      const theme = button.dataset.codeThemeOption;
      setTheme(theme);
      try { localStorage.setItem(codeThemeKey, theme); } catch {}
    });
  }
}

for (const button of document.querySelectorAll("[data-code-copy]")) {
  const block = button.closest(".code-block");
  const code = block.querySelector("pre code");
  const feedback = block.querySelector("[data-code-copy-status]");
  let reset;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.dataset.copyState = "copied";
      feedback.textContent = "복사됨";
    } catch {
      delete button.dataset.copyState;
      feedback.textContent = "복사 실패";
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      delete button.dataset.copyState;
      feedback.textContent = "";
    }, 2000);
  });
}

if (location.hostname === "127.0.0.1") {
  const header = document.querySelector(".header-inner");
  if (header) {
    const editor = document.createElement("a");
    editor.className = "editor-link";
    editor.href = "/editor/";
    editor.textContent = "편집기";
    header.querySelector(".github-link")?.before(editor);
  }
}

const results = document.getElementById("search-results");
if (results && query) {
  const status = document.getElementById("search-status");
  const base = "/batches/search/"+results.dataset.version+"/";
  const limit = Number(results.dataset.limit);
  let ids, cursor = 0;
  status.textContent = "검색 중…";
  progressiveList(results,async()=>{
    const {normalize,candidates,searchBatch} = await import("./search.js");
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    ids ??= await candidates(terms,n=>fetchData(base+"keys-"+n+".json"));
    const batch = await searchBatch(ids,cursor,limit,terms,id=>fetchData(base+id+".json"));
    const fragment = new DocumentFragment();
    for (const post of batch.posts) {
      const item=document.createElement("li"),link=document.createElement("a"),title=document.createElement("strong"),excerpt=document.createElement("p"),context=document.createElement("span");
      link.href=post.href;title.textContent=post.title;
      const offset=Math.max(0,normalize(post.text).indexOf(terms[0])-50);
      excerpt.textContent=(offset?"…":"")+post.text.slice(offset,offset+170)+(post.text.length>offset+170?"…":"");
      context.className="result-context";context.textContent=post.section ? post.topic+" / "+post.section : post.topic;
      link.append(title,excerpt,context);item.append(link);fragment.append(item);
    }
    cursor = batch.cursor;
    const count = results.childElementCount + batch.posts.length;
    const more = cursor < ids.length;
    status.textContent = count ? query+" · "+count+(more?"개 표시 중":"개") : "검색 결과가 없습니다.";
    return {fragment,more};
  },true);
}

const tocLinks=[...document.querySelectorAll(".on-this-page a[href^='#']")];
const observed=tocLinks.map(link=>({link,heading:document.getElementById(decodeURIComponent(link.hash.slice(1)))})).filter(x=>x.heading);
if(observed.length && "IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
    const active=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];
    if(!active)return;
    for(const item of observed){
      if(item.heading===active.target)item.link.setAttribute("aria-current","location");else item.link.removeAttribute("aria-current");
    }
  },{rootMargin:"-80px 0px -65% 0px"});
  for(const item of observed)observer.observe(item.heading);
}
