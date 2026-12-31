import { resolve, relative, sep } from "node:path";
import { existsSync, lstatSync } from "node:fs";
import { root } from "../config/env.ts";
export function allowed(name: string) {
  return (
    !/^(\.|node_modules$|dist$|data$|.*\.(pem|key|db|log)$)/i.test(name) &&
    !/[<>:"|?*]|[. ]$/.test(name)
  );
}
export function safe(path: string) {
  const dest = resolve(root, path);
  let dir = root;
  for (const name of relative(root, dest).split(sep)) {
    if (!allowed(name)) throw Error("该路径不在允许范围内");
    dir = resolve(dir, name);
    if (existsSync(dir) && lstatSync(dir).isSymbolicLink())
      throw Error("不支持链接");
  }
  return dest;
}
