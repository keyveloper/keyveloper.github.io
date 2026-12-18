export const site = {
  name: "TOD",
  url: "https://keyveloper.github.io",
  repository: "https://github.com/keyveloper/keyveloper.github.io",
};
export const codeThemes = [
  {id:"github-dark",label:"GitHub Dark",stylesheet:"github-dark.css"},
  {id:"dracula",label:"Dracula",stylesheet:"base16/dracula.css"},
  {id:"solarized-light",label:"Solarized Light",stylesheet:"base16/solarized-light.css"},
];
export const topics = [
  { id: "ai-agent", label: "AI Agent" },
  { id: "devops", label: "DevOps" },
  { id: "cloud", label: "Cloud" },
  { id: "security", label: "Security" },
  { id: "backend", label: "Backend" },
  { id: "frontend", label: "Frontend" },
  { id: "certification", label: "Certification" },
  { id: "cs", label: "Computer Science" },
];
export const topicTutorials={
  frontend:"frontend-foundations",
  backend:"backend-engineering",
  cs:"computer-science-foundations",
  devops:"devops-foundations",
  cloud:"cloud-foundations",
  security:"computer-science-foundations",
  "ai-agent":"personal-agi",
  certification:"certification",
};

const certificationNames = [
  {section:"AWS DVA-C02", pattern:/\bDVA[- ]?C02\b/i},
  {section:"AWS MLA-C01", pattern:/\bMLA[- ]?C01\b/i},
  {section:"AWS SAA-C03", pattern:/\bSAA[- ]?C03\b/i},
  {section:"Azure AZ-900", pattern:/\bAZ[- ]?900\b/i},
  {section:"Kubernetes CKA", pattern:/\bCKA\b/i},
  {section:"SQLD", pattern:/\bSQLD\b/i},
  {section:"정보처리기사", pattern:/정보\s*처리\s*기사/u},
];

export function certificationSection(...labels) {
  for (const label of labels) {
    const match = certificationNames.find(({pattern}) => pattern.test(label));
    if (match) return match.section;
  }
}

export const topicHref = (id) => `/topics/${id}/`;
export const postHref = (post) => post.permalink || `/docs/${post.topic}/${post.slug}/`;
export const naverSourceLinkLabel = "네이버 원문 보기";
export const naverSourceMarkdownLink = url => "[" + naverSourceLinkLabel + "](<" + url + ">)";
export const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const sectionId = (name) => "section-" + String(name).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
export function newestPostsFirst(a, b) {
  return Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.title.localeCompare(b.title, "ko") || a.slug.localeCompare(b.slug);
}

export function sectionsFor(posts, topic) {
  const groups = new Map();
  for (const post of posts.filter(p => p.topic === topic).sort(newestPostsFirst)) {
    const section = post.section || "";
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(post);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, "ko"));
}

// Tags are case-insensitive, but retain the spelling from the first post.
export function cleanTags(values = []) {
  const tags = new Map();
  for (const value of values) {
    const tag = String(value).normalize("NFC").trim().replace(/^#+/,"").trim();
    const key = tag.toLowerCase();
    if (tag && key !== "naver blog" && !tags.has(key)) tags.set(key,tag);
  }
  return [...tags.values()];
}

export const tagHref = (tag, path = "/") => path + "?tag=" + encodeURIComponent(tag);
export const tagLinks = (tags, path = "/") => cleanTags(tags).map(tag =>
  '<a class="post-tag" href="' + escapeHtml(tagHref(tag,path)) + '">#' + escapeHtml(tag) + '</a>'
).join("");
