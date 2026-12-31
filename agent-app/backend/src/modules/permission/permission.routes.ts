import type { FastifyInstance } from "fastify";
import { settle } from "./permission.service.ts";
export function permissionRoutes(app: FastifyInstance) {
  app.post<{ Params: { id: string }; Body: { allow: boolean } }>(
    "/approvals/:id",
    async (r) => {
      settle(r.params.id, r.body?.allow === true);
      return { ok: true };
    },
  );
}
