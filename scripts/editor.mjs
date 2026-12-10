import fs from "node:fs/promises";
import {createEditorAuth} from "./editor-auth.mjs";
import {createPostEditor, EditorError} from "./editor-posts.mjs";

const files = new Map([
  ["/editor/",["index.html","text/html"]],
  ["/editor/editor.css",["editor.css","text/css"]],
  ["/editor/editor.js",["editor.js","text/javascript"]],
]);
const maxPayload = 2 * 1024 * 1024;

function json(response, status, value) {
  response.writeHead(status, {"Content-Type":"application/json; charset=utf-8"});
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw new EditorError(415, "JSON 요청만 사용할 수 있습니다.");
  }
  if (Number(request.headers["content-length"]) > maxPayload) throw new EditorError(413, "글의 크기가 2MB를 넘습니다.");
  let size = 0;
  const chunks = [];
  for await (const chunk of request.iterator({destroyOnReturn:false})) {
    size += chunk.length;
    if (size > maxPayload) throw new EditorError(413, "글의 크기가 2MB를 넘습니다.");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new EditorError(400, "저장 요청을 읽을 수 없습니다.");
  }
}

export function createEditorHandler({directory, rebuild, ownerKey}) {
  const auth = createEditorAuth(ownerKey);
  const posts = createPostEditor(directory, rebuild);

  return async function editor(request, response, pathname) {
    const host = "127.0.0.1:" + request.socket.localPort;
    const origin = "http://" + host;
    response.setHeader("Cache-Control","no-store");
    response.setHeader("X-Content-Type-Options","nosniff");
    response.setHeader("Referrer-Policy","no-referrer");
    response.setHeader("X-Frame-Options","DENY");
    response.setHeader("Content-Security-Policy",
      "default-src 'self'; img-src 'self' https: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");

    if (request.socket.remoteAddress !== "127.0.0.1" || request.headers.host !== host ||
        (request.headers.origin && request.headers.origin !== origin)) {
      return json(response,403,{error:"이 PC의 로컬 주소에서만 사용할 수 있습니다."});
    }
    const method = request.method;
    if (pathname === "/editor" && method === "GET") {
      response.writeHead(302,{Location:"/editor/"});
      return response.end();
    }
    if (files.has(pathname) && (method === "GET" || method === "HEAD")) {
      const [name,type] = files.get(pathname);
      const source = method === "HEAD" ? undefined : await fs.readFile(new URL("../src/editor/" + name,import.meta.url));
      response.writeHead(200,{"Content-Type":type + "; charset=utf-8"});
      return response.end(source);
    }

    try {
      if (pathname === "/editor/api/ticket" && method === "POST" && !request.headers.origin) {
        const ticket = auth.issue(request.headers.authorization);
        return ticket ? json(response,200,{ticket}) : json(response,401,{error:"Windows 사용자 인증이 필요합니다."});
      }
      if (method === "POST" && request.headers.origin !== origin) {
        return json(response,403,{error:"편집기에서 요청을 다시 보내세요."});
      }
      if (pathname === "/editor/api/session" && method === "POST") {
        const input = await readJson(request);
        const session = auth.accept(input?.ticket);
        if (!session) return json(response,401,{error:"일회용 링크가 만료되었거나 이미 사용되었습니다."});
        return json(response,200,{session});
      }
      if (!auth.authenticated(request)) return json(response,401,{error:"Windows 사용자 인증이 필요합니다."});
      if (pathname === "/editor/api/logout" && method === "POST") {
        auth.clear();
        return json(response,200,{ok:true});
      }
      if (pathname === "/editor/api/posts") {
        if (method === "GET") return json(response,200,await posts.list());
        if (method === "POST") return json(response,201,await posts.save(await readJson(request)));
      }
      if (pathname === "/editor/api/preview" && method === "POST") {
        return json(response,200,await posts.preview(await readJson(request)));
      }
      const post = /^\/editor\/api\/posts\/([a-z0-9-]+)$/.exec(pathname);
      if (post && method === "GET") return json(response,200,await posts.get(post[1]));
      if (post && method === "POST") return json(response,200,await posts.save(await readJson(request),post[1]));
      return json(response,404,{error:"편집기 주소를 찾을 수 없습니다."});
    } catch (error) {
      if (error instanceof EditorError) return json(response,error.status,{error:error.message});
      console.error("Editor request failed:",error.message);
      return json(response,500,{error:"편집 요청을 처리하지 못했습니다. 로컬 서버 상태를 확인하세요."});
    }
  };
}
