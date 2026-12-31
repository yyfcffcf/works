import {
  readdirSync,
  statSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { root } from "../../config/env.ts";
import { safe, allowed } from "../../utils/path.ts";
export function files(dir = "", list: string[] = []): string[] {
  for (const f of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (list.length >= 800) break;
    if (!allowed(f.name) || f.isSymbolicLink()) continue;
    const name = dir + f.name;
    if (f.isDirectory()) files(name + "/", list);
    if (f.isFile()) list.push(name);
  }
  return list;
}
export function read(path: string) {
  const p = safe(path);
  if (!statSync(p).isFile() || statSync(p).size > 256000)
    throw Error("仅支持 250 KB 以内的文本");
  return readFileSync(p, "utf8");
}
export function write(path: string, text: string) {
  const p = safe(path);
  if (existsSync(p) && statSync(p).nlink > 1) throw Error("不支持硬链接");
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text, "utf8");
  return "写入成功 " + path;
}
