export const site = {
  name: "TOD",
  url: "https://keyveloper.github.io",
  repository: "https://github.com/keyveloper/keyveloper.github.io",
};
export const topics = [
  { id: "ai-agent", label: "AI Agent" },
  { id: "devops", label: "DevOps" },
  { id: "cloud", label: "Cloud" },
  { id: "security", label: "Security" },
  { id: "backend", label: "Backend" },
  { id: "frontend", label: "Frontend" },
  { id: "cs", label: "Computer Science" },
];
export const topicHref = (id) => `/topics/${id}/`;
export const postHref = (post) => post.permalink || `/docs/${post.topic}/${post.slug}/`;
export const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const sectionId = (name) => "section-" + String(name).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
export function sectionsFor(posts, topic) {
  const groups = new Map();
  for (const post of posts.filter(p => p.topic === topic)) {
    const section = post.section || topics.find(t => t.id === topic)?.label || topic;
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(post);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, "ko"));
}
