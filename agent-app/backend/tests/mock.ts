import { createServer } from "node:http";
import { config } from "../src/config/env.ts";
import { create } from "../src/modules/session/session.service.ts";
import { start, running } from "../src/modules/agent/agent.service.ts";
import { after } from "../src/modules/agent/agent.events.ts";
import { settle } from "../src/modules/permission/permission.service.ts";
import { db } from "../src/database/index.ts";
import { data } from "../src/config/database.ts";
import { rmSync } from "node:fs";
import assert from "node:assert/strict";
const id = String(create("本机模拟验证")!.id);
const received: string[] = [];
let n = 0;
const server = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const input = JSON.parse(body);
  received.push(input.model);
  assert.equal(req.headers.authorization, "Bearer local-test-key");
  console.log(
    input.model,
    input.tools?.map((t: any) => t.function.name),
  );
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const call = n++ === 0;
  const send = (delta: object, finish_reason: string | null = null) =>
    res.write(
      "data: " +
        JSON.stringify({
          id: "chatcmpl-1",
          object: "chat.completion.chunk",
          model: config.model,
          created: 1,
          choices: [{ index: 0, delta, finish_reason }],
        }) +
        "\n\n",
    );
  send(
    call
      ? {
          role: "assistant",
          tool_calls: [
            {
              index: 0,
              id: "call_a",
              type: "function",
              function: {
                name: "project_shell",
                arguments: JSON.stringify({ command: "Write-Output test" }),
              },
            },
          ],
        }
      : { role: "assistant", content: "OK" },
  );
  send({}, call ? "tool_calls" : "stop");
  res.end("data: [DONE]\n\n");
});
server.listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
config.url = "http://127.0.0.1:" + (server.address() as any).port + "/v1";
config.key = "local-test-key";
try {
  const run = start(id, "test").id;
  let seq = 0,
    denied = false,
    done = false;
  for (let i = 0; i < 200 && !done; i++) {
    await new Promise((r) => setTimeout(r, 60));
    for (const row of after(run, seq)) {
      seq = Number(row.seq);
      const e = JSON.parse(String(row.payload));
      console.log(e);
      if (e.type === "approval") settle(e.id, false);
      if (e.type === "toolEnd" && e.error) denied = true;
      if (e.type === "done") done = e.answer === "OK";
    }
    if (!running(id)) break;
  }
  assert(denied && done);
  const other =
    config.model === "gpt-6.3-astra" ? "gpt-6-sol" : "gpt-6.3-astra";
  const next = start(id, "switch", other);
  for (let i = 0; i < 180 && running(id); i++)
    await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(received, [config.model, config.model, other]);
  assert.equal(
    db.prepare("SELECT model FROM runs WHERE id=?").get(next.id)?.model,
    other,
  );
  assert.throws(() => start(id, "bad", "unknown-model"));
  console.log("Model switch verified");
} finally {
  server.close();
  db.prepare("DELETE FROM sessions WHERE id=?").run(id);
  db.close();
  if (process.env.WORKS_TEST === "1")
    rmSync(data, { recursive: true, force: true });
}
