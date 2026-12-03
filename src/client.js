const field=document.querySelector("[data-site-search]");
const query=(new URLSearchParams(location.search).get("q")||"").trim().slice(0,200);
if(field && location.pathname==="/search/")field.value=query;

const layout = document.querySelector(".docs-layout");
const menu = document.querySelector(".navigation-toggle");
const compact = window.matchMedia("(max-width: 760px)");

function setNavigationOpen(open) {
  layout.classList.toggle("navigation-collapsed", !open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "사이드바 접기" : "사이드바 펼치기");
}

if (layout && menu) {
  setNavigationOpen(!compact.matches);
  layout.classList.add("navigation-enabled");
  menu.hidden = false;
  menu.addEventListener("click", () => setNavigationOpen(menu.getAttribute("aria-expanded") !== "true"));
  compact.addEventListener("change", () => setNavigationOpen(!compact.matches));

  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      if (!field) return;
      event.preventDefault();
      setNavigationOpen(true);
      field.focus();
      field.select();
    } else if (event.key === "Escape" && compact.matches && menu.getAttribute("aria-expanded") === "true") {
      setNavigationOpen(false);
      menu.focus();
    }
  });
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
      const haystack=title+" "+tags+" "+body+" "+normalize(post.topic+" "+post.section);
      if(!terms.every(term=>haystack.includes(term)))return null;
      const score=terms.reduce((sum,term)=>sum+(title.includes(term)?30:0)+(tags.includes(term)?10:0)+(body.includes(term)?1:0),0);
      return {post,score};
    }).filter(Boolean).sort((a,b)=>b.score-a.score||b.post.date.localeCompare(a.post.date));
    status.textContent=matches.length ? query+" · "+matches.length+"개" : "검색 결과가 없습니다.";
    const fragment=document.createDocumentFragment();
    for(const {post} of matches){
      const item=document.createElement("li"),link=document.createElement("a"),title=document.createElement("strong"),excerpt=document.createElement("p"),context=document.createElement("span");
      link.href=post.href;title.textContent=post.title;
      const offset=Math.max(0,normalize(post.text).indexOf(terms[0])-50);
      excerpt.textContent=(offset?"…":"")+post.text.slice(offset,offset+170)+(post.text.length>offset+170?"…":"");
      context.className="result-context";context.textContent=post.topic+" / "+post.section;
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
