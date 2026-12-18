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

const selection=document.querySelector(".tag-selection");
const tag=new URLSearchParams(location.search).get("tag")?.normalize("NFC").trim();
if(selection && tag){
  const key=tag.toLowerCase();
  let count=0;
  for(const row of document.querySelectorAll(".post-row")){
    row.hidden=!JSON.parse(row.dataset.tags).some(value=>value.toLowerCase()===key);
    if(!row.hidden)count++;
  }
  selection.hidden=false;
  selection.querySelector("span").textContent="#"+tag+" · "+(count?count+"개":"게시글이 없습니다.");
  document.title="#"+tag+" · "+document.title;
}

for(const img of document.querySelectorAll(".post-thumbnail img")){
  const hide=()=>{ img.parentElement.hidden=true; };
  if(img.complete && !img.naturalWidth)hide();
  else img.addEventListener("error",hide,{once:true});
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

const results=document.getElementById("search-results");
const status=document.getElementById("search-status");
const normalize=value=>String(value).normalize("NFKC").toLocaleLowerCase();
async function search(){
  if(!query)return;
  status.textContent="검색 중…";
  try{
    const response=await fetch("/search-index.json");
    if(!response.ok)throw new Error("Search index unavailable");
    const index=await response.json(),terms=normalize(query).split(/\s+/).filter(Boolean);
    const matches=index.map(post=>{
      const title=normalize(post.title),tags=normalize(post.tags.join(" ")),body=normalize(post.text);
      const haystack=title+" "+tags+" "+body+" "+normalize([post.topic,post.section].join(" "));
      if(!terms.every(term=>haystack.includes(term)))return null;
      const score=terms.reduce((sum,term)=>sum+(title.includes(term)?30:0)+(tags.includes(term)?10:0)+(body.includes(term)?1:0),0);
      return {post,score};
    }).filter(Boolean).sort((a,b)=>Date.parse(b.post.date)-Date.parse(a.post.date)||b.score-a.score||a.post.title.localeCompare(b.post.title,"ko"));
    status.textContent=matches.length ? query+" · "+matches.length+"개" : "검색 결과가 없습니다.";
    const fragment=document.createDocumentFragment();
    for(const {post} of matches){
      const item=document.createElement("li"),link=document.createElement("a"),title=document.createElement("strong"),excerpt=document.createElement("p"),context=document.createElement("span");
      link.href=post.href;title.textContent=post.title;
      const offset=Math.max(0,normalize(post.text).indexOf(terms[0])-50);
      excerpt.textContent=(offset?"…":"")+post.text.slice(offset,offset+170)+(post.text.length>offset+170?"…":"");
      context.className="result-context";context.textContent=post.section ? post.topic+" / "+post.section : post.topic;
      link.append(title,excerpt,context);item.append(link);fragment.append(item);
    }
    results.replaceChildren(fragment);
  }catch{
    status.textContent="검색을 불러오지 못했습니다. 다시 시도해 주세요.";
  }
}
if(results)search();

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
