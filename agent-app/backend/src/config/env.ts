import { fileURLToPath } from "node:url";
import { existsSync, copyFileSync, readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
export const base = fileURLToPath(new URL("../../", import.meta.url));
export const envFile = base + ".env";
if (!existsSync(envFile)) copyFileSync(envFile + ".example", envFile);
const env = parseEnv(readFileSync(envFile, "utf8"));
export const root = realpathSync(resolve(base, env.WORKSPACE || ".."));
export const config = {
  url: env.API_BASE_URL || "https://mp.xlinks.site/v1",
  model: env.MODEL || "gpt-6-luna",
  key: env.API_KEY || "",
};
