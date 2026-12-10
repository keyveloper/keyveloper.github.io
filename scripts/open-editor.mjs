import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readEditorOwnerKey} from "./editor-auth.mjs";

try {
  const port = Number(process.env.PORT || 9990);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("유효한 포트를 지정하세요.");
  const origin = "http://127.0.0.1:" + port;
  const key = await readEditorOwnerKey();
  const response = await fetch(origin + "/editor/api/ticket", {
    method:"POST", headers:{Authorization:"Bearer " + key}, redirect:"error",
    signal:AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("편집기 서버가 일회용 링크 발급을 거부했습니다.");
  const {ticket} = await response.json();
  if (!/^[a-f0-9]{64}$/.test(ticket)) throw new Error("편집기 서버 응답을 읽을 수 없습니다.");
  const url = origin + "/editor/#" + ticket;
  if (process.argv.includes("--print-link")) {
    console.log(url);
  } else {
    try {
      await promisify(execFile)("rundll32.exe", ["url.dll,FileProtocolHandler", url], {windowsHide:true});
    } catch {
      throw new Error("기본 브라우저를 열지 못했습니다. --print-link 옵션으로 접속 링크를 발급할 수 있습니다.");
    }
  }
} catch (error) {
  console.error(error.code === "ENOENT" || error.cause?.code === "ECONNREFUSED"
    ? "로컬 블로그를 먼저 실행하세요 (npm run preview)." : error.message);
  process.exitCode = 1;
}
