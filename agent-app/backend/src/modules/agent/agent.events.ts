import { db } from "../../database/index.ts";
export function save(run: string, e: object) {
  db.prepare("INSERT INTO run_events(run,payload) VALUES(?,?)").run(
    run,
    JSON.stringify(e),
  );
}
export function after(run: string, seq: number) {
  return db
    .prepare(
      "SELECT seq,payload FROM run_events WHERE run=? AND seq>? ORDER BY seq LIMIT 300",
    )
    .all(run, seq);
}
