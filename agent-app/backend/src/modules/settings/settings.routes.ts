import { models } from "../../config/models.ts";
import type { FastifyInstance } from "fastify";
import { readFileSync, writeFileSync } from "node:fs";
import { config, envFile } from "../../config/env.ts";
export function settingsRoutes(app: FastifyInstance) {
  app.get("/settings", async () => ({
    models,
    model: config.model,
    url: config.url,
    ready: Boolean(config.key),
  }));
  app.post<{ Body: { key: string } }>("/settings", async (r, p) => {
    const key = r.body.key.trim();
    if (!/^[a-zA-Z0-9_.=-]{8,512}$/.test(key))
      return p.code(400).send({ message: "密钥格式有误" });
    writeFileSync(
      envFile,
      readFileSync(envFile, "utf8").replace(/^API_KEY=.*$/m, "API_KEY=" + key),
    );
    config.key = key;
    return { ok: true };
  });
}
