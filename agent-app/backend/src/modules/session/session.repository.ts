import { db } from "../../database/index.ts";
export const sessions = () =>
  db.prepare("SELECT * FROM sessions ORDER BY updated DESC,rowid DESC").all();
export const find = (id: string) =>
  db.prepare("SELECT * FROM sessions WHERE id=?").get(id);
export const messages = (id: string) =>
  db
    .prepare("SELECT role,content FROM messages WHERE session=? ORDER BY id")
    .all(id);
export function append(id: string, role: string, content: string) {
  db.prepare("INSERT INTO messages(session,role,content) VALUES(?,?,?)").run(
    id,
    role,
    content,
  );
  db.prepare("UPDATE sessions SET updated=? WHERE id=?").run(Date.now(), id);
}
