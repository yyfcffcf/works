import { models } from "../../config/models.ts";
import { config } from "../../config/env.ts";
import { db } from "../../database/index.ts";
import { requireSession } from "../session/session.service.ts";
import { append } from "../session/session.repository.ts";
import { execute } from "./agent.runtime.ts";
export function running(id: string) {
  return db
    .prepare("SELECT id FROM runs WHERE session=? AND status='running'")
    .get(id);
}
export function start(id: string, text: string, model = config.model) {
  if (!models.includes(model))
    throw Object.assign(Error("不支持该模型"), { statusCode: 400 });
  const row = requireSession(id);
  if (!config.key || !text?.trim() || running(id))
    throw Object.assign(
      Error(!config.key ? "请先在设置中填写密钥" : "任务进行中或输入为空"),
      { statusCode: 400 },
    );
  const run = crypto.randomUUID();
  db.prepare("INSERT INTO runs VALUES(?,?,?,'running')").run(run, id, model);
  if (row.title === "新对话")
    db.prepare("UPDATE sessions SET title=? WHERE id=?").run(
      text.slice(0, 28),
      id,
    );
  append(id, "user", text);
  void execute(id, run, text, model);
  return { id: run };
}
