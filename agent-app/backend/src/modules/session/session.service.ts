import { db } from "../../database/index.ts";
import { find } from "./session.repository.ts";
export function create(title = "新对话") {
  const id = crypto.randomUUID();
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(id, title, Date.now());
  return find(id);
}
export function requireSession(id: string) {
  const row = find(id);
  if (!row) throw Object.assign(Error("会话不存在"), { statusCode: 404 });
  return row;
}
