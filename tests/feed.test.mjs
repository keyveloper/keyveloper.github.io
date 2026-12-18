import test from "node:test";
import assert from "node:assert/strict";
import {buildFeeds} from "../scripts/build.mjs";
import {pageSize} from "../src/templates.mjs";
import {candidates,normalize,searchBatch,searchBuckets,searchText} from "../src/search.js";

const posts = Array.from({length:2*pageSize+1},(_,i)=>({
  slug:"post-"+i, title:"제목 "+i, topic:i===2?"cs":"security",
  publishedAt:new Date(Date.UTC(2026,10,1)-i*3600000).toISOString(),
  section:i>=pageSize+1?"옛 글":"최근",
  tags:[i%2?"Cloud":"cloud",...(i===2*pageSize?["C++","본문 밖"]:[])],
}));
const rows = html=>[...html.matchAll(/<h2><a href="[^"]+">제목 (\d+)<\/a>/g)].map(m=>Number(m[1]));

test("static feeds split newest-first without gaps and keep legacy section targets", async()=>{
  const files = new Map();
  await buildFeeds([...posts].reverse(),(path,content)=>files.set(path,content));
  const home = files.get("index.html");
  assert.equal(rows(home).length,pageSize);
  assert.match(home,/data-more href="\/page\/2\/"/);
  const second = files.get("page/2/index.html");
  const last = files.get("page/3/index.html");
  assert.deepEqual([home,second,last].flatMap(rows),posts.map((_,i)=>i));
  assert.match(last,/data-more href="#" hidden/);
  assert.equal(files.has("page/4/index.html"),false);
  const topic = files.get("topics/security/index.html");
  assert.match(topic,/id="section-옛-글" href="\/topics\/security\/page\/2\/#section-옛-글"/);
  const end = files.get("topics/security/page/2/index.html");
  assert.match(end,/class="post-row" id="section-옛-글"/);
  assert.deepEqual([...rows(topic),...rows(end)],posts.map((_,i)=>i).filter(i=>i!==2));
  assert.equal(files.has("topics/security/page/3/index.html"),false);
  assert.match(files.get("topics/cloud/index.html"),/아직 게시한 글이 없습니다/);
});

test("tag slices cover older posts, normalize case, scope links and share identical results", async()=>{
  const files = new Map();
  await buildFeeds(posts,(path,content)=>files.set(path,content));
  const json = key=>JSON.parse(files.get(key+".json"));
  const directory = json("tag-pages"), security = json("topics/security/tag-pages");
  const slice = id=>json("batches/tags/"+id);
  assert.equal(directory.cloud.count,posts.length);
  assert.equal(directory.cloud.chunks.length,3);
  assert.deepEqual(directory.cloud.chunks.flatMap(id=>rows(slice(id))),posts.map((_,i)=>i));
  assert.deepEqual(directory["c++"],directory["본문 밖"]);
  assert.deepEqual(rows(slice(directory["c++"].chunks[0])),[posts.length-1]);
  assert.equal(security.cloud.count,posts.length-1);
  assert.match(slice(security["c++"].chunks[0]),/href="\/topics\/security\/\?tag=Cloud"/i);
  assert.deepEqual(json("topics/cloud/tag-pages"),{});
});

test("search only loads a batch of candidates and verifies full substrings before showing results", async()=>{
  const docs = posts.map((post,i)=>({...post,text:i===0?"가나 와 나다":"가나다 본문"}));
  const buckets = searchBuckets(docs);
  const read = async number=>Object.fromEntries(buckets.get(number)||[]);
  for (const q of ["가나다", "cloud", "Ｃ＋＋", "본문 밖", "제목 3", "옛 글", "security", "나", "없는낱말"]) {
    const terms = normalize(q).split(" ");
    const ids = await candidates(terms,read);
    const expected = docs.filter(post=>terms.every(term=>searchText(post).includes(term)));
    const fetched = [];
    const fetchDoc = async id=>{ fetched.push(id); return docs[id]; };
    const found = [];
    let cursor = 0;
    do {
      const batch = await searchBatch(ids,cursor,pageSize,terms,fetchDoc);
      assert.ok(batch.posts.length<=pageSize);
      if (q==="cloud" && !cursor) assert.equal(fetched.length,pageSize);
      if (q==="가나다" && !cursor) assert.equal(batch.posts[0].slug,"post-1");
      cursor = batch.cursor;
      found.push(...batch.posts);
    } while (cursor<ids.length);
    assert.deepEqual(found,expected);
    assert.deepEqual(fetched,ids);
  }
});
