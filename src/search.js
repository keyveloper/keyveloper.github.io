// Shared by the static builder and the browser. A match must contain every
// adjacent pair, but only checking the source text can confirm a longer term.
export const bucketCount = 128;
export const normalize = value => String(value).normalize("NFKC").toLowerCase();

export function searchText(post) {
  return [post.title,post.tags.join(" "),post.text,post.topic,post.section || ""].map(normalize).join(" ");
}

export function grams(text) {
  const result = new Set();
  let previous = "";
  for (const char of text) {
    if (/\s/u.test(char)) { previous = ""; continue; }
    result.add(char);
    if (previous) result.add(previous+char);
    previous = char;
  }
  return result;
}

export function bucket(key) {
  let value = 0;
  for (const char of key) value = (value*31 + char.codePointAt(0)) % bucketCount;
  return value;
}

export function searchBuckets(documents) {
  const buckets = new Map();
  documents.forEach((post,id)=>{
    for (const key of grams(searchText(post))) {
      const number = bucket(key);
      if (!buckets.has(number)) buckets.set(number,new Map());
      const entries = buckets.get(number);
      if (!entries.has(key)) entries.set(key,[]);
      entries.get(key).push(id);
    }
  });
  return buckets;
}

export async function candidates(terms, read) {
  const keys = new Set();
  for (const term of terms) {
    const chars = [...term];
    if (chars.length===1) keys.add(term);
    else for (let i=1; i<chars.length; i++) keys.add(chars[i-1]+chars[i]);
  }
  // Bound the number of requests even for a long pasted query.
  const needed = [...keys].slice(0,8);
  const numbers = [...new Set(needed.map(bucket))];
  const tables = new Map(await Promise.all(numbers.map(async n=>[n,await read(n)])));
  const lists = needed.map(key=>tables.get(bucket(key))[key] || []).sort((a,b)=>a.length-b.length);
  if (!lists.length || !lists[0].length) return [];
  const rest = lists.slice(1).map(list=>new Set(list));
  return lists[0].filter(id=>rest.every(list=>list.has(id)));
}

export async function searchBatch(ids, start, limit, terms, read) {
  let cursor = start;
  const posts = [];
  while (cursor < ids.length && posts.length < limit) {
    const batch = ids.slice(cursor, cursor + Math.min(8,limit-posts.length));
    const docs = await Promise.all(batch.map(read));
    for (const post of docs) {
      const text = searchText(post);
      if (terms.every(term=>text.includes(term))) posts.push(post);
    }
    cursor += docs.length;
  }
  return {posts,cursor};
}
