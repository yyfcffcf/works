import type { FastifyInstance } from "fastify";
import { db } from "../../database/index.ts";
import { start, running } from "./agent.service.ts";
import { after } from "./agent.events.ts";
import { stop } from "./agent.runtime.ts";
export function agentRoutes(app: FastifyInstance) {
  type P = { Params: { id: string } };
  app.post<{ Body: { session: string; text: string; model?: string } }>(
    "/runs",
    {
      schema: {
        body: {
          type: "object",
          required: ["session", "text"],
          properties: {
            session: { type: "string" },
            model: { type: "string" },
            text: { type: "string", maxLength: 100000 },
          },
        },
      },
    },
    async (r) => start(r.body.session, r.body.text, r.body.model),
  );
  app.get<P>("/sessions/:id/active", async (r) => running(r.params.id) || {});
  app.post<P>("/runs/:id/stop", async (r) => {
    stop(r.params.id);
    return { ok: true };
  });
  app.get<P>("/runs/:id/events", (r, p) => {
    const id = r.params.id;
    let seq = Number(r.headers["last-event-id"]) || 0;
    p.hijack();
    const out = p.raw;
    out.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
    });
    const timer = setInterval(() => {
      const rows = after(id, seq);
      for (const row of rows) {
        seq = Number(row.seq);
        out.write("id: " + seq + "\ndata: " + row.payload + "\n\n");
      }
      if (
        rows.length < 300 &&
        db.prepare("SELECT status FROM runs WHERE id=?").get(id)?.status !==
          "running"
      ) {
        out.end('data: {"type":"closed"}\n\n');
        clearInterval(timer);
      }
    }, 80);
    out.once("close", () => clearInterval(timer));
  });
}
