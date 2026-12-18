import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import matter from "gray-matter";
import {createEditorHandler} from "../scripts/editor.mjs";

test("owner sign-in is required to create, edit and move Markdown posts", async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(),"tod-editor-test-"));
  t.after(async () => {
    for (const file of await fs.readdir(directory)) await fs.unlink(path.join(directory,file));
    await fs.rmdir(directory);
  });
  const original = {
    slug:"original", title:"원본 글", topic:"cloud", tutorial:"cloud-foundations", section:"AWS 실습",
    publishedAt:"2026-08-31T09:00:00+09:00", sourceUrl:"https://blog.naver.com/jword_/123",
    sourceCategoryPath:["AWS","실습"], draft:false,
  };
  const originalBody = "원본 **Markdown**\n";
  await fs.writeFile(path.join(directory,"original.md"),matter.stringify(originalBody,original),"utf8");
  let builds = 0;
  const ownerKey = randomBytes(32).toString("hex");
  const handle = createEditorHandler({directory, ownerKey, rebuild:async () => { builds++; }});
  const server = http.createServer((request,response) => handle(request,response,new URL(request.url,"http://localhost").pathname));
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = "http://127.0.0.1:" + server.address().port;
  const api = (name, options) => fetch(origin + "/editor/api/" + name,options);
  const post = (name, body, headers = {}) => api(name,{
    method:"POST", headers:{"Content-Type":"application/json", Origin:origin, ...headers}, body:JSON.stringify(body),
  });

  assert.equal((await api("posts")).status,401);
  assert.equal((await post("posts",{},{"Origin":"https://example.com"})).status,403);
  assert.equal((await post("posts",{})).status,401);
  assert.equal((await api("ticket",{method:"POST"})).status,401);
  const ticketReply = await api("ticket",{method:"POST",headers:{Authorization:"Bearer " + ownerKey}});
  assert.equal(ticketReply.status,200);
  const {ticket} = await ticketReply.json();
  const accepted = await post("session",{ticket});
  assert.equal(accepted.status,200);
  const {session} = await accepted.json();
  assert.match(session,/^[a-f0-9]{64}$/);
  const Authorization = "Bearer " + session;
  assert.equal((await post("session",{ticket})).status,401);

  const response = await api("posts/original",{headers:{Authorization}});
  assert.equal(response.status,200);
  const initial = await response.json();
  assert.equal(initial.body,originalBody);
  const moved = {...initial, topic:"devops", section:"", tags:["#Cloud","cloud"," 한글 "], body:"변경된 **본문**\n"};
  assert.equal((await post("posts/original",moved,{Authorization,Origin:"https://example.com"})).status,403);
  const preview = await post("preview",moved,{Authorization});
  assert.equal(preview.status,200);
  assert.match((await preview.json()).html,/<strong>본문<\/strong>/);
  const movedReply = await post("posts/original",moved,{Authorization});
  assert.equal(movedReply.status,200);
  assert.equal((await movedReply.json()).built,true);
  const result = matter(await fs.readFile(path.join(directory,"original.md"),"utf8"));
  assert.equal(result.content,moved.body);
  assert.equal(result.data.permalink,"/docs/cloud/original/");
  assert.equal(result.data.topic,"devops");
  assert.deepEqual(result.data.tags,["Cloud","한글"]);
  const saved = await api("posts/original",{headers:{Authorization}});
  assert.deepEqual((await saved.json()).tags,result.data.tags);
  assert.equal(result.data.section,undefined);
  assert.equal(result.data.sourceUrl,original.sourceUrl);
  assert.deepEqual(result.data.sourceCategoryPath,original.sourceCategoryPath);
  assert.equal((await post("posts/original",moved,{Authorization})).status,409);

  const newPost = {title:"새로운 글", body:"# 작성한 글\n", topic:"frontend", section:"UI 프로젝트", draft:true};
  const created = await post("posts",newPost,{Authorization});
  assert.equal(created.status,201);
  const {post:newDraft} = await created.json();
  const published = await post("posts/" + newDraft.slug,{...newDraft,draft:false},{Authorization});
  assert.equal(published.status,200);
  const {posts} = await (await api("posts",{headers:{Authorization}})).json();
  assert.equal(posts.length,2);
  assert.equal(posts.find(post => post.slug === newDraft.slug)?.draft,false);
  assert.equal(builds,3);
  assert.equal((await post("logout",{},{Authorization})).status,200);
  assert.equal((await api("posts",{headers:{Authorization}})).status,401);
});
