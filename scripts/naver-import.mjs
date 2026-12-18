import crypto from "node:crypto";
import {naverQuoteBar, numberedHeadingLevel, stripLeadingNaverTitle} from "../src/naver-headings.mjs";
import {cleanTags, naverSourceMarkdownLink, topicTutorials} from "../src/site.mjs";

const voidElements=new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
const ignoredElements=new Set(["button","canvas","form","iframe","input","noscript","script","select","style","svg","template","textarea"]);
const namedEntities={
  amp:"&",apos:"'",gt:">",lt:"<",nbsp:" ",quot:'"',
  copy:"©",hellip:"…",ldquo:"“",lsquo:"‘",mdash:"—",middot:"·",ndash:"–",rdquo:"”",rsquo:"’",
};

function decodeEntities(value=""){
  return value.replace(/&(#(?:x[0-9a-f]+|\d+)|[a-z][a-z0-9]+);/gi,(match,entity)=>{
    if(entity[0]==="#"){
      const hex=entity[1]?.toLowerCase()==="x";
      const point=Number.parseInt(entity.slice(hex?2:1),hex?16:10);
      return Number.isInteger(point)&&point>0&&point<=0x10ffff?String.fromCodePoint(point):match;
    }
    return namedEntities[entity.toLowerCase()]??match;
  });
}

function parseAttributes(source=""){
  const attributes={};
  for(const match of source.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)){
    const name=match[1].toLowerCase();
    attributes[name]=decodeEntities(match[2]??match[3]??match[4]??"");
  }
  return attributes;
}

export function parseHtml(html){
  const root={type:"root",tag:"root",attrs:{},children:[],parent:null};
  const stack=[root];
  const tokens=String(html).replace(/\r\n?/g,"\n").match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>|[^<]+|</g)||[];
  for(const token of tokens){
    if(token.startsWith("<!--")||/^<!/i.test(token))continue;
    const closing=/^<\/\s*([\w:-]+)/.exec(token);
    if(closing){
      const tag=closing[1].toLowerCase();
      for(let index=stack.length-1;index>0;index--){
        if(stack[index].tag===tag){stack.length=index;break;}
      }
      continue;
    }
    const opening=/^<\s*([\w:-]+)([\s\S]*?)\/?\s*>$/.exec(token);
    if(opening){
      const tag=opening[1].toLowerCase();
      const node={type:"element",tag,attrs:parseAttributes(opening[2]),children:[],parent:stack.at(-1)};
      stack.at(-1).children.push(node);
      if(!voidElements.has(tag)&&!token.endsWith("/>"))stack.push(node);
      continue;
    }
    const value=decodeEntities(token);
    if(value)stack.at(-1).children.push({type:"text",value,parent:stack.at(-1)});
  }
  return root;
}

function walk(node,visitor){
  if(visitor(node)===false)return;
  if(node.type==="element"&&ignoredElements.has(node.tag))return;
  for(const child of node.children||[])walk(child,visitor);
}

function findFirst(node,predicate){
  let result=null;
  walk(node,current=>{if(predicate(current)){result=current;return false;}return result?false:undefined;});
  return result;
}

function classNames(node){return String(node?.attrs?.class||"").toLowerCase().split(/\s+/).filter(Boolean);}
function hasClass(node,name){return classNames(node).includes(name.toLowerCase());}
function classMatches(node,pattern){return pattern.test(classNames(node).join(" "));}

function textContent(node){
  if(!node)return "";
  if(node.type==="text")return node.value;
  if(node.tag==="br")return "\n";
  return (node.children||[]).map(textContent).join("");
}

function compactText(value){return String(value||"").replace(/[\u00a0\t ]+/g," ").replace(/\s*\n\s*/g," ").trim();}

function metaContent(root,...keys){
  const wanted=new Set(keys.map(key=>key.toLowerCase()));let value="";
  walk(root,node=>{
    if(value||node.tag!=="meta")return;
    const key=String(node.attrs.property||node.attrs.name||node.attrs.itemprop||"").toLowerCase();
    if(wanted.has(key))value=node.attrs.content||"";
  });
  return compactText(value);
}

function safeUrl(value,baseUrl){
  const raw=decodeEntities(String(value||"").trim());
  if(!raw||/^(?:javascript|data|vbscript|file):/i.test(raw))return "";
  try{
    const resolved=baseUrl?new URL(raw,baseUrl):new URL(raw);
    if(!["http:","https:","mailto:"].includes(resolved.protocol))return "";
    return resolved.href;
  }catch{
    if(/^(?:\/|#)/.test(raw))return raw;
    return "";
  }
}

function markdownUrl(value){return String(value).replace(/\\/g,"%5C").replace(/\(/g,"%28").replace(/\)/g,"%29").replace(/\s/g,match=>encodeURIComponent(match));}
function escapeInline(value){return String(value).replace(/\\/g,"\\\\").replace(/([\[\]*_])/g,"\\$1");}
function escapeTable(value){return String(value).replace(/\|/g,"\\|").replace(/\n+/g," ");}
function inlineCode(value){
  const content=String(value).replace(/\r\n?/g,"\n").replace(/\n+/g," ");
  const longest=Math.max(0,...[...content.matchAll(/`+/g)].map(match=>match[0].length));
  const fence="`".repeat(Math.max(1,longest+1));
  const pad=/^ | $/.test(content)||content.startsWith("`")||content.endsWith("`")?" ":"";
  return `${fence}${pad}${content}${pad}${fence}`;
}

function safeTextMarkdown(value){
  return String(value).replace(/[\u00a0\t ]+/g," ").split(/(<\/?[A-Za-z][^>\n]*>)/g)
    .map(part=>/^<\/?[A-Za-z][^>\n]*>$/.test(part)?inlineCode(part):escapeInline(part)).join("");
}

function inlineChildren(node,context){return (node.children||[]).map(child=>inlineNode(child,context)).join("");}

function inlineEmphasis(node,context,marker){
  const value=inlineChildren(node,context);
  const text=value.trim();
  if(!text)return value;
  const start=value.indexOf(text);
  return value.slice(0,start)+marker+text+marker+value.slice(start+text.length);
}

function inlineNode(node,context){
  if(node.type==="text")return safeTextMarkdown(node.value);
  if(ignoredElements.has(node.tag))return "";
  if(node.tag==="br")return "\n";
  if(node.tag==="code")return inlineCode(textContent(node));
  if(node.tag==="strong"||node.tag==="b")return inlineEmphasis(node,context,"**");
  if(node.tag==="em"||node.tag==="i")return inlineEmphasis(node,context,"*");
  if(node.tag==="del"||node.tag==="s"||node.tag==="strike")return inlineEmphasis(node,context,"~~");
  if(node.tag==="a"){
    const label=inlineChildren(node,context).trim()||escapeInline(node.attrs.title||node.attrs.href||"");
    const href=safeUrl(node.attrs.href,context.baseUrl);
    return href?`[${label}](${markdownUrl(href)})`:label;
  }
  if(node.tag==="img")return imageMarkdown(node,context);
  return inlineChildren(node,context);
}

function imageMarkdown(node,context){
  const candidate=node.attrs["data-lazy-src"]||node.attrs["data-original"]||node.attrs["data-src"]||node.attrs.src;
  const src=safeUrl(candidate,context.baseUrl);
  if(!src)return "";
  const alt=escapeInline(compactText(node.attrs.alt||node.attrs.title||"이미지"));
  const title=compactText(node.attrs.title||"");
  return `![${alt}](${markdownUrl(src)}${title?` "${title.replace(/"/g,"\\\"")}"`:""})`;
}

function inferLanguage(node,source=""){
  let language="";
  walk(node,current=>{
    if(language||current.type!=="element")return;
    const explicit=current.attrs["data-language"]||current.attrs["data-lang"]||current.attrs.lang;
    if(explicit)language=String(explicit).trim().split(/\s+/)[0];
    if(language)return;
    const match=/(?:^|\s)(?:language|lang)[-_:\s]+([a-z0-9_+.#-]+)/i.exec(current.attrs.class||"");
    if(match)language=match[1];
  });
  if(!language){
    const code=String(source||"");
    if(/\b(?:public|protected|private)\s+(?:(?:abstract|final)\s+)*(?:class|interface|enum|record)\s+[A-Z]/.test(code))language="java";
    else if(/(?:^|\n)\s*(?:const|let|var|function|import|export)\b/.test(code))language="javascript";
    else if(/(?:^|\n)\s*(?:def|from|import)\s+[A-Za-z_]/.test(code))language="python";
    else if(/\bSELECT\b[\s\S]+\bFROM\b/i.test(code))language="sql";
    else if(/^\s*(?:#!.*\b(?:ba|z|k)?sh\b|(?:echo|export)\s+)/m.test(code))language="bash";
    else if(/^\s*</.test(code)&&/<\/?[A-Za-z][^>]*>/.test(code))language="html";
  }
  const aliases={csharp:"csharp",cs:"csharp",js:"javascript",jsx:"javascript",ts:"typescript",tsx:"typescript",sh:"bash",shell:"bash",zsh:"bash",html:"html",xml:"html",plain:"text",plaintext:"text",txt:"text"};
  const raw=(language||"text").toLowerCase();
  return /^[a-z0-9_+.#-]{1,40}$/.test(raw)?aliases[raw]||raw:"text";
}

function naverCodeTableSource(node){
  if(node.tag!=="table"||!hasClass(node,"se-table-content"))return "";
  const rows=[];
  walk(node,current=>{
    if(current!==node&&current.tag==="table")return false;
    if(current.tag!=="tr")return;
    const cells=(current.children||[]).filter(child=>child.tag==="th"||child.tag==="td");
    if(cells.length)rows.push(cells);
    return false;
  });
  if(rows.length!==1||rows[0].length!==1)return "";
  const cell=rows[0][0],style=String(cell.attrs.style||"");
  if(!/background(?:-color)?\s*:\s*(?:#0{3}(?:0{3})?|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))/i.test(style))return "";
  const lines=[];
  walk(cell,current=>{
    if(current.tag!=="p"||!hasClass(current,"se-text-paragraph"))return;
    lines.push(textContent(current).replace(/\u00a0/g," ").replace(/[\u200b-\u200d\ufeff]/g,"").replace(/[ \t]+$/g,""));
    return false;
  });
  while(lines.length&&!lines[0].trim())lines.shift();
  while(lines.length&&!lines[lines.length-1].trim())lines.pop();
  const source=lines.join("\n");
  if(lines.length<2||inferLanguage(node,source)==="text")return "";
  return source;
}

function isCodeContainer(node){
  if(node.tag==="pre")return true;
  if(naverCodeTableSource(node))return true;
  return classMatches(node,/(?:^|\s)(?:se-(?:component-)?code|se-code-source|code-block|source-code)(?:\s|$)/);
}

function codeMarkdown(node){
  const sourceNode=node.tag==="pre"?node:findFirst(node,current=>current!==node&&(current.tag==="pre"||hasClass(current,"se-code-source")))||node;
  let code=(naverCodeTableSource(node)||textContent(sourceNode)).replace(/\r\n?/g,"\n").replace(/^\n|\n$/g,"");
  const longest=Math.max(0,...[...code.matchAll(/`+/g)].map(match=>match[0].length));
  const fence="`".repeat(Math.max(3,longest+1));
  return `${fence}${inferLanguage(node,code)}\n${code}\n${fence}`;
}

function normalizeBlock(value){
  return String(value||"").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}

function tableMarkdown(node,context){
  const rows=[];
  walk(node,current=>{
    if(current!==node&&current.tag==="table")return false;
    if(current.tag!=="tr")return;
    const cells=(current.children||[]).filter(child=>child.tag==="th"||child.tag==="td").map(cell=>escapeTable(normalizeBlock(inlineChildren(cell,context))));
    if(cells.length)rows.push(cells);
  });
  if(!rows.length)return "";
  const width=Math.max(...rows.map(row=>row.length));
  const normalized=rows.map(row=>[...row,...Array(Math.max(0,width-row.length)).fill("")]);
  const header=normalized[0];
  return [`| ${header.join(" | ")} |`,`| ${header.map(()=>"---").join(" | ")} |`,...normalized.slice(1).map(row=>`| ${row.join(" | ")} |`)].join("\n");
}

function listMarkdown(node,context,indent=""){
  const ordered=node.tag==="ol";
  let number=1;
  const lines=[];
  for(const item of (node.children||[]).filter(child=>child.tag==="li")){
    const direct=item.children||[];
    const nested=direct.filter(child=>child.tag==="ul"||child.tag==="ol");
    const label=normalizeBlock(direct.filter(child=>!nested.includes(child)).map(child=>inlineNode(child,context)).join("")).replace(/\n+/g," ");
    if(!label&&!nested.length)continue;
    if(!label&&!ordered&&nested.every(child=>child.tag==="ul")){
      for(const list of nested)lines.push(listMarkdown(list,context,indent));
      continue;
    }
    const marker=ordered?String(number++)+".":"-";
    lines.push((indent+marker+" "+label).trimEnd());
    for(const list of nested)lines.push(listMarkdown(list,context,indent+" ".repeat(marker.length+1)));
  }
  return lines.join("\n");
}

function headingMarkdown(value, fallback=0){
  const level=numberedHeadingLevel(value,{explicitHeading:fallback>0})||fallback;
  if(!level)return value;
  // Consecutive bold spans and empty trailing spans are common in SmartEditor.
  const clean=value.replace(/[\u200b\ufeff]/g,"").trim();
  const title=/^(?:\*\*[^*]*\*\*\s*)+$/.test(clean)?clean.replaceAll("**",""):clean;
  return "#".repeat(level)+" "+title.replace(naverQuoteBar,"").trim();
}

function blockNode(node,context){
  if(node.type==="text")return compactText(node.value)?headingMarkdown(escapeInline(compactText(node.value))):"";
  if(ignoredElements.has(node.tag))return "";
  if(isCodeContainer(node))return codeMarkdown(node);
  if(node.tag==="img")return imageMarkdown(node,context);
  if(node.tag==="table")return tableMarkdown(node,context);
  if(node.tag==="ul"||node.tag==="ol")return listMarkdown(node,context);
  if(node.tag==="blockquote"){
    const paragraphs=normalizeBlock(blockChildren(node,context)).split("\n\n");
    const first=paragraphs[0];
    const title=first.replace(/^#{1,6}[ \t]+/,"").replace(/\n+/g," ").trim();
    const orderedList=/^\d+\.\s/.test(first)&&findFirst(node,child=>child.tag==="ol");
    if(title.replace(/\u200b/g,"").trim()&&!orderedList&&!/^(?:[-+*]\s|\d+\)\s|[~]{3}|\||!\[)/.test(first)&&!first.startsWith(String.fromCharCode(96).repeat(3))){
      return [headingMarkdown(title,2),...paragraphs.slice(1)].join("\n\n");
    }
    return paragraphs.join("\n\n").split("\n").map(line=>"> "+line).join("\n");
  }
  if(/^h[1-6]$/.test(node.tag)){
    const original=Number(node.tag[1]);
    const level=Math.min(6,Math.max(2,original));
    const value=normalizeBlock(inlineChildren(node,context)).replace(/\n+/g," ");
    return value?headingMarkdown(value,level):"";
  }
  if(node.tag==="hr")return "---";
  if(node.tag==="p")return headingMarkdown(normalizeBlock(inlineChildren(node,context)));
  if(node.tag==="figcaption")return normalizeBlock(inlineChildren(node,context));
  if(node.tag==="figure")return blockChildren(node,context);
  if(node.tag==="a"||node.tag==="strong"||node.tag==="b"||node.tag==="em"||node.tag==="i"||node.tag==="code"||node.tag==="span")return headingMarkdown(normalizeBlock(inlineNode(node,context)));
  return blockChildren(node,context);
}

function blockChildren(node,context){
  return (node.children||[]).map(child=>blockNode(child,context)).filter(Boolean).join("\n\n");
}

function findArticleRoot(root,requireArticleRoot){
  const preferred=["se-main-container","postviewarea","post-view","_postview","se_component_wrap","post-view-area"];
  for(const name of preferred){
    const match=findFirst(root,node=>node.type==="element"&&(hasClass(node,name)||String(node.attrs.id||"").toLowerCase()===name));
    if(match)return match;
  }
  if(requireArticleRoot)throw new Error("네이버 글 본문 영역을 찾지 못했습니다.");
  return findFirst(root,node=>node.tag==="article")||findFirst(root,node=>node.tag==="body")||root;
}

export function htmlToMarkdown(html,{baseUrl="",requireArticleRoot=false}={}){
  const root=parseHtml(html),article=findArticleRoot(root,requireArticleRoot);
  return normalizeBlock(blockChildren(article,{baseUrl}));
}

function selectTitle(root){
  const patterns=["se-title-text","pcol1","htitle","post-title","se-title"];
  for(const pattern of patterns){
    const node=findFirst(root,current=>current.type==="element"&&(hasClass(current,pattern)||String(current.attrs.id||"").toLowerCase()===pattern));
    const title=compactText(textContent(node));if(title)return title;
  }
  return metaContent(root,"og:title","twitter:title")||compactText(textContent(findFirst(root,node=>node.tag==="title"))).replace(/\s*:\s*네이버 블로그\s*$/i,"");
}

function toIsoKst(value){
  const raw=compactText(value);
  if(!raw)return "";
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(raw)){
    const [year,month,day]=raw.slice(0,10).split("-").map(Number);
    return month>=1&&month<=12&&day>=1&&day<=new Date(Date.UTC(year,month,0)).getUTCDate()&&!Number.isNaN(new Date(raw).getTime())?raw:"";
  }
  const match=/(\d{4})[.\/-]\s*(\d{1,2})[.\/-]\s*(\d{1,2})\.?\s*(?:(\d{1,2}):([0-5]\d)(?::([0-5]\d))?)?/.exec(raw);
  if(!match)return "";
  const [,year,month,day,hour="00",minute="00",second="00"]=match;
  const numericMonth=Number(month),numericDay=Number(day),numericHour=Number(hour);
  if(numericMonth<1||numericMonth>12||numericDay<1||numericDay>new Date(Date.UTC(Number(year),numericMonth,0)).getUTCDate()||numericHour>23)return "";
  return `${year}-${month.padStart(2,"0")}-${day.padStart(2,"0")}T${hour.padStart(2,"0")}:${minute}:${second}+09:00`;
}

function findDate(root,kind){
  const meta=kind==="updated"
    ?metaContent(root,"article:modified_time","og:updated_time","dateModified")
    :metaContent(root,"article:published_time","date","datePublished");
  if(meta)return toIsoKst(meta);
  const node=findFirst(root,current=>current.type==="element"&&classMatches(current,/(?:^|\s)(?:se_publishdate|blog2_container|date|post-date)(?:\s|$)/i));
  return toIsoKst(textContent(node));
}

function postIdFromUrl(sourceUrl){
  try{
    const url=new URL(sourceUrl),query=url.searchParams.get("logNo");
    if(query&&/^\d+$/.test(query))return query;
    const match=/\/(\d+)(?:\/)?$/.exec(url.pathname);return match?.[1]||"";
  }catch{return "";}
}

function createSlug(title,sourceUrl,body){
  const ascii=String(title).normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70).replace(/-$/g,"");
  const postId=postIdFromUrl(sourceUrl);
  if(ascii)return postId?`${ascii.slice(0,55).replace(/-$/g,"")}-${postId}`:ascii;
  const id=postId||crypto.createHash("sha256").update(`${title}\n${body}`).digest("hex").slice(0,12);
  return `naver-${id}`;
}

function createDescription(body){
  const plain=body
    .replace(/^#{2,6}\s+/gm,"").replace(/```[\s\S]*?```/g," ").replace(/!\[[^\]]*\]\([^)]*\)/g," ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[`*_~>|#-]/g," ").replace(/\s+/g," ").trim();
  if(plain.length<=160)return plain;
  const shortened=plain.slice(0,157).replace(/\s+\S*$/u,"").trim();
  return `${shortened||plain.slice(0,157)}…`;
}

function uniqueDescription(title,value){
  const base=compactText(value),combined=base.startsWith(title)?base:`${title} — ${base}`;
  if(combined.length<=160)return combined;
  const shortened=combined.slice(0,157).replace(/\s+\S*$/u,"").trim();
  return `${shortened||combined.slice(0,157)}…`;
}

function normalizeTags(value){
  const values=Array.isArray(value)?value:String(value||"").split(",");
  return [...new Set(values.map(tag=>compactText(tag).replace(/^#/u,"")).filter(Boolean))];
}

function normalizeBodyHeadings(body){
  const lines=body.split("\n");let fence="";
  return lines.map(line=>{
    const marker=/^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if(marker){
      if(!fence)fence=marker[1];
      else if(marker[1][0]===fence[0]&&marker[1].length>=fence.length)fence="";
      return line;
    }
    return !fence&&/^#\s+/.test(line)?`#${line}`:line;
  }).join("\n");
}

function naverTags(html,body){
  // The mobile page stores tagNames inside a JSON-encoded script string.
  const encoded=html.match(/\\"tagNames\\":\\"(.*?)\\"/i)?.[1];
  if(encoded){
    try{
      const value=JSON.parse('"'+encoded+'"');
      if(value.trim())return value.split(",");
    }catch{}
  }
  const first=body.split("\n",1)[0].replace(/\\/g,"").trim();
  return first.startsWith("#")?first.split(/\s+/).filter(tag=>/^#[^#\s]/.test(tag)):[];
}

function naverCover(root){
  const raw=metaContent(root,"og:image");
  if(!raw)return "";
  try{
    const url=new URL(raw);
    if(url.protocol==="https:" && url.hostname.endsWith(".pstatic.net") &&
      !url.port && !url.username && !url.password && !url.pathname.startsWith("/static/blog/"))return url.href;
  }catch{}
  return "";
}

export function extractNaverPost(html,options={}){
  const sourceUrl=String(options.sourceUrl||"").trim();
  let parsedSourceUrl;
  try{parsedSourceUrl=new URL(sourceUrl);}catch{throw new Error("유효한 네이버 원문 sourceUrl이 필요합니다.");}
  if(!["blog.naver.com","m.blog.naver.com"].includes(parsedSourceUrl.hostname.toLowerCase()))throw new Error("sourceUrl은 네이버 블로그 URL이어야 합니다.");
  const root=parseHtml(html);
  const title=compactText(options.title||selectTitle(root));
  if(!title)throw new Error("네이버 글 제목을 찾지 못했습니다. --title을 지정하세요.");
  let body=htmlToMarkdown(html,{baseUrl:sourceUrl,requireArticleRoot:options.requireArticleRoot});
  body=normalizeBodyHeadings(normalizeBlock(stripLeadingNaverTitle(body,title)));
  if(!body)throw new Error(`'${title}'의 본문을 찾지 못했습니다.`);
  const topic=String(options.topic||"").trim();
  if(!Object.hasOwn(topicTutorials,topic))throw new Error(`topic은 ${Object.keys(topicTutorials).join(", ")} 중 하나여야 합니다.`);
  const tutorial=String(options.tutorial||topicTutorials[topic]).trim();
  if(tutorial!==topicTutorials[topic])throw new Error(`topic '${topic}'의 tutorial은 '${topicTutorials[topic]}'이어야 합니다.`);
  const publishedAt=toIsoKst(options.publishedAt)||findDate(root,"published");
  if(!publishedAt)throw new Error(`'${title}'의 발행일을 찾지 못했습니다. --published-at을 지정하세요.`);
  const updatedAt=toIsoKst(options.updatedAt)||findDate(root,"updated")||publishedAt;
  if(new Date(updatedAt)<new Date(publishedAt))throw new Error(`'${title}'의 수정일이 발행일보다 빠릅니다.`);
  const description=uniqueDescription(title,options.description||metaContent(root,"og:description","description")||createDescription(body));
  if(!description)throw new Error(`'${title}'의 description을 생성하지 못했습니다.`);
  const slug=String(options.slug||createSlug(title,sourceUrl,body)).trim();
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new Error(`slug '${slug}'는 소문자 kebab-case여야 합니다.`);
  const tags=cleanTags(normalizeTags(options.tags??naverTags(html,body))),order=options.order===undefined?9000:Number(options.order);
  if(!Number.isInteger(order)||order<0)throw new Error("order는 0 이상의 정수여야 합니다.");
  const sourceCategoryNo=options.sourceCategoryNo===undefined?undefined:Number(options.sourceCategoryNo);
  if(sourceCategoryNo!==undefined&&(!Number.isInteger(sourceCategoryNo)||sourceCategoryNo<0))throw new Error("sourceCategoryNo는 0 이상의 정수여야 합니다.");
  const draft=options.draft===undefined?true:parseBoolean(options.draft);
  return {
    title,description,slug,topic,tutorial,
    section:topic==="devops"?"":compactText(options.section||"네이버 블로그 이전 글"),
    order,
    tags,coverImage:naverCover(root),
    author:compactText(options.author||"Dev Wiki"),
    publishedAt,updatedAt,
    draft,
    sourceUrl,
    sourceId:compactText(options.sourceId||postIdFromUrl(sourceUrl)),
    sourceCategoryNo,
    sourceCategory:compactText(options.sourceCategory||options.section||""),
    sourceCategoryPath:Array.isArray(options.sourceCategoryPath)?options.sourceCategoryPath.map(compactText).filter(Boolean):[],
    sourcePlatform:compactText(options.sourcePlatform||"naver-blog"),
    sourceVisibility:compactText(options.sourceVisibility||"public"),
    reviewFlags:normalizeTags(options.reviewFlags),
    body,
  };
}

function yamlString(value){return JSON.stringify(String(value));}

export function serializePost(post){
  const sourceUrl=post.sourceUrl?new URL(post.sourceUrl).href:"";
  const fields=[
    `title: ${yamlString(post.title)}`,
    `description: ${yamlString(post.description)}`,
    `slug: ${yamlString(post.slug)}`,
    `topic: ${yamlString(post.topic)}`,
    `tutorial: ${yamlString(post.tutorial)}`,
    ...(post.section ? [`section: ${yamlString(post.section)}`] : []),
    `order: ${post.order}`,
    `tags: ${JSON.stringify(post.tags)}`,
    ...(post.coverImage?[`coverImage: ${yamlString(post.coverImage)}`]:[]),
    `author: ${yamlString(post.author)}`,
    `publishedAt: ${yamlString(post.publishedAt)}`,
    `updatedAt: ${yamlString(post.updatedAt)}`,
    `draft: ${post.draft?"true":"false"}`,
  ];
  if(sourceUrl)fields.push(`sourceUrl: ${yamlString(sourceUrl)}`);
  if(post.sourceId)fields.push(`sourceId: ${yamlString(post.sourceId)}`);
  if(Number.isInteger(post.sourceCategoryNo))fields.push(`sourceCategoryNo: ${post.sourceCategoryNo}`);
  if(post.sourceCategory)fields.push(`sourceCategory: ${yamlString(post.sourceCategory)}`);
  if(post.sourceCategoryPath?.length)fields.push(`sourceCategoryPath: ${JSON.stringify(post.sourceCategoryPath)}`);
  if(post.sourcePlatform)fields.push(`sourcePlatform: ${yamlString(post.sourcePlatform)}`);
  if(post.sourceVisibility)fields.push(`sourceVisibility: ${yamlString(post.sourceVisibility)}`);
  if(post.reviewFlags?.length)fields.push(`reviewFlags: ${JSON.stringify(post.reviewFlags)}`);
  const sourceLink=sourceUrl?"\n\n"+naverSourceMarkdownLink(sourceUrl):"";
  return `---\n${fields.join("\n")}\n---\n\n${post.body.trim()}${sourceLink}\n`;
}

export async function fetchNaverPostHtml(url,{fetchImpl=fetch}={}){
  const canonical=new URL(url);
  if(!["blog.naver.com","m.blog.naver.com"].includes(canonical.hostname.toLowerCase()))throw new Error("네이버 블로그 URL만 가져올 수 있습니다.");
  const load=async target=>{
    const response=await fetchImpl(target,{redirect:"follow",headers:{"user-agent":"Mozilla/5.0 (compatible; DevWikiNaverImporter/1.0)",accept:"text/html,application/xhtml+xml"},signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error(`네이버 글 요청 실패: HTTP ${response.status}`);
    const length=Number(response.headers.get("content-length")||0);if(length>10*1024*1024)throw new Error("네이버 글 HTML이 10MB를 초과합니다.");
    const buffer=await response.arrayBuffer();if(buffer.byteLength>10*1024*1024)throw new Error("네이버 글 HTML이 10MB를 초과합니다.");
    return new TextDecoder("utf-8").decode(buffer);
  };
  const wrapper=await load(canonical.href),tree=parseHtml(wrapper);
  const frame=findFirst(tree,node=>node.tag==="iframe"&&(node.attrs.id==="mainFrame"||node.attrs.name==="mainFrame"));
  if(!frame?.attrs?.src)return wrapper;
  const frameUrl=new URL(frame.attrs.src,canonical);
  if(!["blog.naver.com","m.blog.naver.com"].includes(frameUrl.hostname.toLowerCase()))throw new Error("네이버 외부 iframe은 가져오지 않습니다.");
  return load(frameUrl.href);
}

function parseBoolean(value){
  if(value===true||value==="true")return true;
  if(value===false||value==="false")return false;
  throw new Error(`boolean 값은 true 또는 false여야 합니다: ${value}`);
}
