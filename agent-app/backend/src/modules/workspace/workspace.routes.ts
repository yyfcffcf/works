import type { FastifyInstance } from "fastify";
import { basename } from "node:path";
import { root } from "../../config/env.ts";
import { files, read } from "../../core/tools/filesystem.ts";
export function workspaceRoutes(app: FastifyInstance) {
  app.get("/workspace", async () => ({ name: basename(root), files: files() }));
  app.get<{ Querystring: { path: string } }>("/workspace/file", async (r) => ({
    text: read(r.query.path),
  }));
}
