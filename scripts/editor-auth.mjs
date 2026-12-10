import {execFile} from "node:child_process";
import {randomBytes, timingSafeEqual} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const secret = () => randomBytes(32).toString("hex");
const ticketLifetime = 90_000;
const sessionLifetime = 4 * 60 * 60 * 1000;

function matches(actual, expected) {
  return typeof actual === "string" && actual.length === expected.length &&
    timingSafeEqual(Buffer.from(actual, "utf16le"), Buffer.from(expected, "utf16le"));
}

function transformWindowsKey(value, decrypt) {
  const command = [
    "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security;",
    "$todEditorValue = [Console]::In.ReadToEnd();",
    "$todEditorScope = [System.Security.Cryptography.DataProtectionScope]::CurrentUser;",
    decrypt
      ? "$todEditorBytes = [System.Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($todEditorValue), $null, $todEditorScope); [Console]::Write([Text.Encoding]::UTF8.GetString($todEditorBytes));"
      : "$todEditorBytes = [System.Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($todEditorValue), $null, $todEditorScope); [Console]::Write([Convert]::ToBase64String($todEditorBytes));",
  ].join(" ");
  return new Promise((resolve,reject) => {
    const child = execFile("powershell.exe", ["-NoProfile","-NonInteractive","-Command",command],
      {windowsHide:true, timeout:10000, maxBuffer:4096}, (error,output) => {
        if (error) reject(new Error("현재 Windows 사용자 계정에서 편집기 인증 키를 처리하지 못했습니다."));
        else resolve(output.trim());
      });
    child.stdin.on("error",() => {});
    child.stdin.end(value);
  });
}

export async function readEditorOwnerKey({create = false} = {}) {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) {
    throw new Error("편집기 인증에는 Windows 사용자 프로필이 필요합니다.");
  }
  const directory = path.join(process.env.LOCALAPPDATA, "TOD Docs");
  const file = path.join(directory, "editor.dpapi");
  let protectedKey;
  try {
    protectedKey = await fs.readFile(file, "utf8");
  } catch (error) {
    if (!create || error.code !== "ENOENT") throw error;
    await fs.mkdir(directory, {recursive:true});
    const newKey = await transformWindowsKey(secret(),false);
    try {
      await fs.writeFile(file,newKey,{flag:"wx",mode:0o600});
    } catch (writeError) {
      if (writeError.code !== "EEXIST") throw writeError;
    }
    protectedKey = await fs.readFile(file, "utf8");
  }
  const key = await transformWindowsKey(protectedKey,true);
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("편집기 인증 키를 읽을 수 없습니다.");
  return key;
}

export function createEditorAuth(ownerKey) {
  let ticket, session;

  return {
    issue(authorization) {
      if (!matches(authorization, "Bearer " + ownerKey)) return null;
      ticket = {value:secret(), expires:Date.now() + ticketLifetime};
      return ticket.value;
    },
    accept(value) {
      if (!ticket || ticket.expires <= Date.now() || !matches(value, ticket.value)) return null;
      ticket = undefined;
      session = {value:secret(), expires:Date.now() + sessionLifetime};
      return session.value;
    },
    authenticated(request) {
      return Boolean(session && session.expires > Date.now() && matches(request.headers.authorization, "Bearer " + session.value));
    },
    clear() {
      session = undefined;
    },
  };
}
