import Fastify from "fastify";
import serve from "@fastify/static";
import { resolve } from "node:path";
import { base } from "./config/env.ts";
import { sessionRoutes } from "./modules/session/session.routes.ts";
import { agentRoutes } from "./modules/agent/agent.routes.ts";
import { workspaceRoutes } from "./modules/workspace/workspace.routes.ts";
import { permissionRoutes } from "./modules/permission/permission.routes.ts";
import { settingsRoutes } from "./modules/settings/settings.routes.ts";
export function build() {
  const app = Fastify();
  app.addHook("onRequest", async (r, p) => {
    const host = r.headers.host;
    if (
      !["127.0.0.1:4000", "localhost:4000"].includes(host || "") ||
      (r.headers.origin && r.headers.origin !== "http://" + host) ||
      r.headers["sec-fetch-site"] === "cross-site"
    )
      return p.code(403).send();
  });
  app.register(serve, { root: resolve(base, "../frontend/dist") });
  app.register(
    async (a) => {
      for (const f of [
        sessionRoutes,
        agentRoutes,
        permissionRoutes,
        workspaceRoutes,
        settingsRoutes,
      ])
        f(a);
    },
    { prefix: "/api/v1" },
  );
  return app;
}
