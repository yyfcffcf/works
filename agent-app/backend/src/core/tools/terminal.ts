import { execFile } from "node:child_process";
import { root } from "../../config/env.ts";
import { request } from "../../modules/permission/permission.service.ts";
export async function terminal(
  run: string,
  command: string,
  signal: AbortSignal,
  emit: (e: object) => void,
) {
  if (!(await request(run, command, signal, emit)))
    throw Error("命令被拒绝或审批已过期");
  return new Promise<string>((resolve, reject) => {
    execFile(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        "[Console]::OutputEncoding=[Text.Encoding]::UTF8\n" + command,
      ],
      {
        cwd: root,
        windowsHide: true,
        timeout: 60000,
        signal,
        maxBuffer: 500000,
      },
      (err, out, stderr) => {
        if (err) reject(Error(stderr || err.message));
        else resolve((out + stderr).slice(0, 18000) || "执行完成");
      },
    );
  });
}
