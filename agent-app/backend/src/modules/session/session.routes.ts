import { rmSync } from "node:fs";
import { data } from "../../config/database.ts";
import type { FastifyInstance } from "fastify";
import { db } from "../../database/index.ts";
import { create, requireSession } from "./session.service.ts";
import { sessions, messages } from "./session.repository.ts";
export function sessionRoutes(app: FastifyInstance) {
  type P = { Params: { id: string } };
  app.get("/sessions", async () => sessions());
  app.post<{ Body: { title?: string } }>("/sessions", async (r) =>
    create(r.body?.title?.slice(0, 60)),
  );
  app.get<P>("/sessions/:id", async (r) => requireSession(r.params.id));
  app.get<P>("/sessions/:id/messages", async (r) => messages(r.params.id));
  app.patch<P & { Body: { title: string } }>("/sessions/:id", async (r) => {
    const title = r.body?.title?.trim();
    if (!title) throw Object.assign(Error("请输入标题"), { statusCode: 400 });
    db.prepare("UPDATE sessions SET title=? WHERE id=?").run(
      title.slice(0, 60),
      r.params.id,
    );
    return requireSession(r.params.id);
  });
  app.delete<P>("/sessions/:id", async (r, p) => {
    if (
      db
        .prepare("SELECT id FROM runs WHERE session=? AND status='running'")
        .get(r.params.id)
    )
      return p.code(409).send({ message: "请先停止任务" });
    requireSession(r.params.id);
    if (/^[a-f0-9-]{36}$/.test(r.params.id))
      rmSync(data + "sessions/" + r.params.id, {
        recursive: true,
        force: true,
      });
    db.prepare("DELETE FROM sessions WHERE id=?").run(r.params.id);
    return { ok: true };
  });
}
